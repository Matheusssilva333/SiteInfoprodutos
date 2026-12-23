import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const BACKEND_DIR = path.resolve(__dirname, '..', '..', 'backend');
const PYTHON_EXE = path.join(BACKEND_DIR, '.venv', 'Scripts', 'python.exe');

function expireUserTrialInDatabase(email: string): void {
  const script = [
    'from datetime import timedelta',
    'from app import create_app',
    'from app.models import db, User, utcnow',
    'app = create_app({"AUTO_SEED": False})',
    'with app.app_context():',
    `    u = User.query.filter_by(email=${JSON.stringify(email)}).first()`,
    '    assert u is not None, "Usuario E2E nao encontrado no banco"',
    '    u.trial_ends_at = utcnow() - timedelta(days=1)',
    '    u.subscription_ends_at = None',
    '    u.subscription_status = "expired"',
    '    db.session.commit()',
  ].join('\n');

  execFileSync(PYTHON_EXE, ['-c', script], {
    cwd: BACKEND_DIR,
    stdio: 'pipe',
  });
}

test.describe('Info Power Nexus - Fluxo End-to-End Completo', () => {
  test('Cadastro -> 30 dias grátis (Ebook + Videoaula) -> Expiração (Paywall 402) -> Checkout Mercado Pago -> Liberação', async ({
    page,
  }) => {
    const uniqueEmail = `e2e.${Date.now()}@infopowernexus.com`;
    const userName = 'Lucas Andrade E2E';
    const userPass = 'SenhaForte123';

    // 1. Página inicial: marca, vendedor e oferta de 30 dias grátis
    await page.goto('/');
    await expect(page.getByRole('banner')).toContainText('Info Power Nexus');
    await expect(page.locator('body')).toContainText('Matheus de Souza');
    await expect(page.locator('body')).toContainText('30 dias grátis');
    await expect(page.locator('[data-testid="catalog-card"]')).toHaveCount(6);

    // 2. Cadastro de novo usuário (inicia imediatamente o trial de 30 dias)
    await page.getByTestId('nav-cta-register').click();
    await expect(page).toHaveURL(/\/acesso/);
    await page.getByTestId('tab-register').click();
    await page.getByTestId('register-name').fill(userName);
    await page.getByTestId('register-email').fill(uniqueEmail);
    await page.getByTestId('register-password').fill(userPass);
    await page.getByTestId('register-submit').click();

    await expect(page).toHaveURL(/\/biblioteca/);
    await expect(page.getByTestId('access-banner')).toContainText('Período gratuito ativo');
    await expect(page.getByTestId('access-banner')).toContainText('30 dia');

    // 3. Acessar Ebook durante os 30 dias grátis
    await page.getByTestId('filter-ebook').click();
    await expect(page.getByTestId('library-card')).toHaveCount(3);
    await page.getByTestId('library-card').first().getByRole('link', { name: /acessar/i }).click();

    await expect(page).toHaveURL(/\/conteudo\/\d+/);
    await expect(page.getByTestId('ebook-download-btn')).toBeVisible();
    await expect(page.locator('body')).toContainText('Matheus de Souza');

    // 4. Acessar Videoaula durante os 30 dias grátis
    await page.goto('/biblioteca');
    await page.getByTestId('filter-videoaula').click();
    await expect(page.getByTestId('library-card')).toHaveCount(3);
    await page.getByTestId('library-card').first().getByRole('link', { name: /acessar/i }).click();

    await expect(page).toHaveURL(/\/conteudo\/\d+/);
    await expect(page.getByTestId('video-player-stage')).toBeVisible();
    await page.getByTestId('video-play-btn').click();
    await expect(page.getByTestId('video-play-btn')).toContainText(/pausar/i);

    // 5. Simular passagem de 31 dias diretamente no banco real (sem backdoor na API)
    expireUserTrialInDatabase(uniqueEmail);

    // Recarregar biblioteca -> banner deve exigir pagamento
    await page.goto('/biblioteca');
    await expect(page.getByTestId('access-banner')).toContainText('encerrado');
    await expect(page.getByTestId('paywall-badge').first()).toBeVisible();

    // Tentar abrir conteúdo expirado -> paywall 402 bloqueia acesso
    await page.getByTestId('library-card').first().getByRole('link').click();
    await expect(page.getByTestId('paywall-locked-card')).toBeVisible();
    await expect(page.getByTestId('paywall-locked-card')).toContainText('Mercado Pago');
    await expect(page.getByTestId('ebook-download-btn')).toHaveCount(0);

    // 6. Ir para o checkout e criar preferência no Mercado Pago
    await page.getByTestId('paywall-subscribe-btn').click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.locator('body')).toContainText('Matheus de Souza');
    await page.getByTestId('plan-card-trimestral').click();
    await page.getByTestId('mp-checkout-btn').click();

    // 7. Tela de retorno sandbox do Mercado Pago -> aprovar pagamento
    await expect(page).toHaveURL(/\/pagamento\/retorno/);
    await expect(page.getByTestId('sandbox-approve-btn')).toBeVisible();
    await page.getByTestId('sandbox-approve-btn').click();

    await expect(page.getByTestId('payment-approved-banner')).toBeVisible();
    await expect(page.getByTestId('payment-approved-banner')).toContainText('Assinatura ativa');

    // 8. Retornar à biblioteca e comprovar que Ebook e download estão desbloqueados
    await page.getByTestId('go-library-after-payment').click();
    await expect(page).toHaveURL(/\/biblioteca/);
    await expect(page.getByTestId('access-banner')).toContainText('Assinatura ativa');

    await page.getByTestId('filter-ebook').click();
    await page.getByTestId('library-card').first().getByRole('link', { name: /acessar/i }).click();
    await expect(page.getByTestId('ebook-download-btn')).toBeVisible();

    // 9. Verificar histórico de pagamento na página Minha Conta
    await page.goto('/conta');
    await expect(page.getByTestId('payment-history-table')).toContainText('Plano Trimestral Power');
    await expect(page.getByTestId('payment-history-table')).toContainText('Matheus de Souza');
    await expect(page.getByTestId('payment-history-table')).toContainText('Aprovado');
  });

  test('Usuário não autenticado é redirecionado ao tentar acessar biblioteca ou checkout', async ({ page }) => {
    await page.goto('/biblioteca');
    await expect(page).toHaveURL(/\/acesso/);

    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/acesso/);
  });
});
