import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PaymentRecord } from '../../models/api.models';
import { AuthService } from '../../services/auth.service';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="section">
      <div class="container">
        <h1>Minha Conta & Assinatura</h1>
        <p class="muted">Gerencie seu acesso ao Info Power Nexus (vendedor: <strong>Matheus de Souza</strong>).</p>

        @if (auth.user(); as user) {
          <div class="grid-2 top-grid">
            <div class="glass-card card">
              <h3>Dados do Assinante</h3>
              <div class="kv"><span>Nome</span><strong>{{ user.name }}</strong></div>
              <div class="kv"><span>E-mail</span><strong>{{ user.email }}</strong></div>
              <div class="kv"><span>Vendedor</span><strong>Matheus de Souza</strong></div>
            </div>

            <div class="glass-card card">
              <h3>Status de Acesso</h3>
              <div class="kv">
                <span>Situação</span>
                <span class="pill" [ngClass]="statusClass(user.access.status)">
                  {{ statusLabel(user.access.status) }}
                </span>
              </div>
              <div class="kv">
                <span>Dias restantes</span>
                <strong>
                  @if (user.access.status === 'active') { {{ user.access.subscription_days_remaining }} dia(s) }
                  @else if (user.access.status === 'trial') { {{ user.access.trial_days_remaining }} dia(s) grátis }
                  @else { 0 dia (expirado) }
                </strong>
              </div>
              <div class="kv">
                <span>Plano atual</span>
                <strong>{{ user.current_plan || 'Período gratuito (30 dias)' }}</strong>
              </div>
              <a routerLink="/checkout" class="btn btn-mp btn-sm cta">
                {{ user.access.status === 'active' ? 'Renovar ou alterar plano' : 'Assinar via Mercado Pago' }}
              </a>
            </div>
          </div>
        }

        <div class="glass-card card history-card">
          <h3>Histórico de Pagamentos (Mercado Pago)</h3>
          @if (payments().length === 0) {
            <p class="muted">Nenhum pagamento registrado até o momento.</p>
          } @else {
            <div class="table-wrap">
              <table data-testid="payment-history-table">
                <thead>
                  <tr>
                    <th>Plano</th>
                    <th>Vendedor</th>
                    <th>Valor</th>
                    <th>Status</th>
                    <th>Referência</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of payments(); track p.id) {
                    <tr>
                      <td>{{ p.plan_name }}</td>
                      <td>{{ p.seller_name }}</td>
                      <td>R$ {{ p.amount.toFixed(2).replace('.', ',') }}</td>
                      <td>
                        <span class="pill" [ngClass]="p.status === 'approved' ? 'pill-emerald' : 'pill-amber'">
                          {{ p.status === 'approved' ? 'Aprovado' : p.status }}
                        </span>
                      </td>
                      <td class="mono">{{ p.external_reference }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    h1 { margin-bottom: 0.3rem; }
    .top-grid { margin: 1.8rem 0 1.4rem; }
    .card { padding: 1.6rem; }
    .kv {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.65rem 0;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      font-size: 0.93rem;
    }
    .cta { margin-top: 1.2rem; }
    .table-wrap { overflow-x: auto; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 0.8rem;
      font-size: 0.9rem;
    }
    th, td {
      text-align: left;
      padding: 0.78rem 0.6rem;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
    }
    th { color: var(--text-muted); font-weight: 600; font-size: 0.82rem; text-transform: uppercase; }
    .mono { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 0.82rem; color: var(--cyan); }
  `],
})
export class AccountComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly paymentService = inject(PaymentService);

  readonly payments = signal<PaymentRecord[]>([]);

  ngOnInit(): void {
    this.auth.refreshProfile().subscribe();
    this.paymentService.getHistory().subscribe({
      next: (res) => this.payments.set(res.payments),
    });
  }

  statusLabel(status: string): string {
    if (status === 'active') return 'Assinatura Ativa';
    if (status === 'trial') return '30 Dias Grátis';
    return 'Expirado';
  }

  statusClass(status: string): string {
    if (status === 'active') return 'pill-emerald';
    if (status === 'trial') return 'pill-cyan';
    return 'pill-rose';
  }
}
