import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="section">
      <div class="container auth-wrap">
        <div class="auth-side">
          <span class="pill pill-cyan">Info Power Nexus · Matheus de Souza</span>
          <h1>Seu passaporte de <span class="text-gradient">30 dias grátis</span></h1>
          <p class="muted">
            Ao criar sua conta, você recebe acesso imediato a todos os ebooks em PDF e
            videoaulas HD. Somente após 30 dias será necessário assinar via Mercado Pago.
          </p>
          <ul class="perk-list">
            <li>✓ Ebooks em PDF prontos para download</li>
            <li>✓ Videoaulas HD com módulos e player interativo</li>
            <li>✓ Contador transparente de dias restantes</li>
            <li>✓ Pagamento seguro pela API do Mercado Pago</li>
          </ul>
        </div>

        <div class="auth-card glass-card">
          <div class="tabs">
            <button
              type="button"
              [class.active]="mode() === 'login'"
              (click)="switchMode('login')"
              data-testid="tab-login"
            >
              Entrar
            </button>
            <button
              type="button"
              [class.active]="mode() === 'register'"
              (click)="switchMode('register')"
              data-testid="tab-register"
            >
              Criar conta (30 dias grátis)
            </button>
          </div>

          @if (error()) {
            <div class="alert alert-error" data-testid="auth-error">{{ error() }}</div>
          }

          @if (mode() === 'login') {
            <form (ngSubmit)="submitLogin()">
              <div class="field">
                <label for="login-email">E-mail</label>
                <input
                  id="login-email"
                  name="loginEmail"
                  type="email"
                  [(ngModel)]="loginEmail"
                  required
                  placeholder="seu@email.com"
                  data-testid="login-email"
                />
              </div>
              <div class="field">
                <label for="login-password">Senha</label>
                <input
                  id="login-password"
                  name="loginPassword"
                  type="password"
                  [(ngModel)]="loginPassword"
                  required
                  placeholder="Sua senha"
                  data-testid="login-password"
                />
              </div>
              <button type="submit" class="btn btn-primary full" [disabled]="loading()" data-testid="login-submit">
                {{ loading() ? 'Entrando...' : 'Entrar no Info Power Nexus' }}
              </button>
            </form>
          } @else {
            <form (ngSubmit)="submitRegister()">
              <div class="field">
                <label for="reg-name">Nome completo</label>
                <input
                  id="reg-name"
                  name="regName"
                  type="text"
                  [(ngModel)]="regName"
                  required
                  placeholder="Ex.: Lucas Andrade"
                  data-testid="register-name"
                />
              </div>
              <div class="field">
                <label for="reg-email">E-mail</label>
                <input
                  id="reg-email"
                  name="regEmail"
                  type="email"
                  [(ngModel)]="regEmail"
                  required
                  placeholder="voce@exemplo.com"
                  data-testid="register-email"
                />
              </div>
              <div class="field">
                <label for="reg-password">Senha (mínimo 6 caracteres)</label>
                <input
                  id="reg-password"
                  name="regPassword"
                  type="password"
                  [(ngModel)]="regPassword"
                  required
                  minlength="6"
                  placeholder="Crie uma senha forte"
                  data-testid="register-password"
                />
              </div>
              <button type="submit" class="btn btn-primary full" [disabled]="loading()" data-testid="register-submit">
                {{ loading() ? 'Ativando seus 30 dias grátis...' : 'Começar meus 30 dias grátis' }}
              </button>
            </form>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    .auth-wrap {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 3rem;
      align-items: center;
      max-width: 1020px;
    }
    .auth-side h1 {
      font-size: clamp(2rem, 3.6vw, 2.8rem);
      margin: 0.9rem 0;
    }
    .perk-list {
      list-style: none;
      padding: 0;
      margin: 1.5rem 0 0;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      color: var(--text-soft);
    }
    .auth-card {
      padding: 2rem;
    }
    .tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      background: rgba(7, 11, 20, 0.75);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 0.3rem;
      margin-bottom: 1.5rem;
    }
    .tabs button {
      background: transparent;
      border: none;
      color: var(--text-muted);
      padding: 0.65rem 0.5rem;
      border-radius: 9px;
      font-weight: 600;
      font-size: 0.88rem;
      cursor: pointer;
    }
    .tabs button.active {
      background: rgba(34, 211, 238, 0.16);
      color: var(--cyan);
    }
    .full {
      width: 100%;
      margin-top: 0.5rem;
    }
    @media (max-width: 820px) {
      .auth-wrap { grid-template-columns: 1fr; gap: 2rem; }
    }
  `],
})
export class LoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly mode = signal<'login' | 'register'>('login');
  readonly loading = signal(false);
  readonly error = signal('');

  loginEmail = '';
  loginPassword = '';
  regName = '';
  regEmail = '';
  regPassword = '';
  private returnUrl = '/biblioteca';

  ngOnInit(): void {
    const tab = this.route.snapshot.queryParamMap.get('tab');
    if (tab === 'register') {
      this.mode.set('register');
    }
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/biblioteca';
  }

  switchMode(mode: 'login' | 'register'): void {
    this.mode.set(mode);
    this.error.set('');
  }

  submitLogin(): void {
    this.error.set('');
    this.loading.set(true);
    this.auth.login(this.loginEmail, this.loginPassword).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error || 'Não foi possível entrar. Verifique suas credenciais.');
      },
    });
  }

  submitRegister(): void {
    this.error.set('');
    this.loading.set(true);
    this.auth.register(this.regName, this.regEmail, this.regPassword).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error || 'Erro ao criar conta.');
      },
    });
  }
}
