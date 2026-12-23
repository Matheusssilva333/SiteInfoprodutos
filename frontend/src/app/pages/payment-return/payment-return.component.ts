import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PaymentRecord } from '../../models/api.models';
import { AuthService } from '../../services/auth.service';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-payment-return',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="section">
      <div class="container">
        <div class="glass-card return-card">
          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }

          @if (status() === 'approved') {
            <div data-testid="payment-approved-banner">
              <span class="pill pill-emerald">✓ Pagamento Confirmado</span>
              <h1>Assinatura ativa no Info Power Nexus!</h1>
              <p class="muted">
                Obrigado por assinar com <strong>Matheus de Souza</strong>. Todos os ebooks em PDF e
                videoaulas HD estão desbloqueados novamente.
              </p>
              @if (payment(); as p) {
                <div class="receipt">
                  <div><span>Plano</span><strong>{{ p.plan_name }}</strong></div>
                  <div><span>Valor</span><strong>R$ {{ p.amount.toFixed(2).replace('.', ',') }}</strong></div>
                  <div><span>Referência</span><strong>{{ p.external_reference }}</strong></div>
                  <div><span>Status</span><strong>Aprovado</strong></div>
                </div>
              }
              <a routerLink="/biblioteca" class="btn btn-primary btn-lg" data-testid="go-library-after-payment">
                Acessar Biblioteca Liberada
              </a>
            </div>
          } @else if (status() === 'sandbox') {
            <span class="pill pill-amber">Modo Sandbox · Mercado Pago</span>
            <h1>Checkout Mercado Pago preparado</h1>
            <p class="muted">
              Como o servidor está sem <code>MP_ACCESS_TOKEN</code> real configurado no <code>.env</code>,
              você está no modo de simulação segura do Info Power Nexus (vendedor: <strong>Matheus de Souza</strong>).
            </p>
            @if (payment(); as p) {
              <div class="receipt">
                <div><span>Plano</span><strong>{{ p.plan_name }}</strong></div>
                <div><span>Valor</span><strong>R$ {{ p.amount.toFixed(2).replace('.', ',') }}</strong></div>
                <div><span>Preferência MP</span><strong>{{ p.mp_preference_id }}</strong></div>
                <div><span>Referência</span><strong>{{ p.external_reference }}</strong></div>
              </div>
            }
            <div class="actions">
              <button
                type="button"
                class="btn btn-mp btn-lg"
                [disabled]="approving()"
                (click)="approveSandbox()"
                data-testid="sandbox-approve-btn"
              >
                {{ approving() ? 'Aprovando e liberando acesso...' : 'Aprovar Pagamento (Simulação Mercado Pago)' }}
              </button>
              <a routerLink="/checkout" class="btn btn-outline">Trocar plano</a>
            </div>
          } @else if (status() === 'pending') {
            <span class="pill pill-amber">⏳ Pagamento Pendente</span>
            <h1>Aguardando confirmação do Mercado Pago</h1>
            <p class="muted">Assim que o pagamento for confirmado via webhook, seu acesso será liberado automaticamente.</p>
            <a routerLink="/conta" class="btn btn-outline">Ver status na minha conta</a>
          } @else {
            <span class="pill pill-rose">Pagamento não concluído</span>
            <h1>Não foi possível confirmar o pagamento</h1>
            <p class="muted">Nenhuma cobrança foi confirmada. Você pode tentar novamente quando quiser.</p>
            <a routerLink="/checkout" class="btn btn-mp">Tentar novamente</a>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    .return-card {
      max-width: 680px;
      margin: 2rem auto;
      padding: 2.5rem;
      text-align: center;
    }
    h1 { margin: 1rem 0 0.6rem; font-size: clamp(1.7rem, 3vw, 2.2rem); }
    .receipt {
      margin: 1.6rem 0;
      padding: 1.2rem;
      border-radius: 12px;
      background: rgba(7, 11, 20, 0.72);
      border: 1px solid var(--border);
      text-align: left;
    }
    .receipt div {
      display: flex;
      justify-content: space-between;
      padding: 0.45rem 0;
      border-bottom: 1px solid rgba(148, 163, 184, 0.1);
      font-size: 0.92rem;
    }
    .receipt div:last-child { border-bottom: none; }
    .actions {
      display: flex;
      justify-content: center;
      gap: 0.9rem;
      flex-wrap: wrap;
    }
  `],
})
export class PaymentReturnComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly paymentService = inject(PaymentService);
  private readonly auth = inject(AuthService);

  readonly status = signal('pending');
  readonly ref = signal('');
  readonly payment = signal<PaymentRecord | null>(null);
  readonly approving = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    const qStatus = this.route.snapshot.queryParamMap.get('status') || 'pending';
    const qRef = this.route.snapshot.queryParamMap.get('ref') || '';
    this.status.set(qStatus);
    this.ref.set(qRef);

    if (qRef) {
      this.paymentService.getStatus(qRef).subscribe({
        next: (res) => {
          this.payment.set(res.payment);
          if (res.payment.status === 'approved') {
            this.status.set('approved');
            this.auth.refreshProfile().subscribe();
          }
        },
        error: () => this.error.set('Não foi possível consultar os detalhes do pedido.'),
      });
    }
  }

  approveSandbox(): void {
    const externalRef = this.ref();
    if (!externalRef) return;
    this.approving.set(true);
    this.error.set('');

    this.paymentService.simulateApproval(externalRef).subscribe({
      next: (res) => {
        this.approving.set(false);
        this.payment.set(res.payment);
        this.status.set('approved');
        this.auth.refreshProfile().subscribe();
      },
      error: (err) => {
        this.approving.set(false);
        this.error.set(err?.error?.error || 'Falha ao aprovar pagamento sandbox.');
      },
    });
  }
}
