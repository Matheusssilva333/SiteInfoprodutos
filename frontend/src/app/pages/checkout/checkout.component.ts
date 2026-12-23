import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Plan } from '../../models/api.models';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="section">
      <div class="container">
        <div class="head">
          <span class="pill pill-cyan">API Oficial do Mercado Pago</span>
          <h1>Escolha seu plano no <span class="text-gradient">Info Power Nexus</span></h1>
          <p class="muted">
            Vendedor oficial: <strong>Matheus de Souza</strong> · Acesso liberado automaticamente após confirmação do pagamento.
          </p>
        </div>

        @if (error()) {
          <div class="alert alert-error">{{ error() }}</div>
        }

        <div class="grid-3 plans-grid">
          @for (plan of plans(); track plan.code) {
            <button
              type="button"
              class="plan-option glass-card"
              [class.selected]="selectedCode() === plan.code"
              (click)="selectPlan(plan.code)"
              [attr.data-testid]="'plan-card-' + plan.code"
            >
              <div class="plan-top">
                <span class="pill" [ngClass]="plan.code === 'trimestral' ? 'pill-cyan' : 'pill-amber'">
                  {{ plan.badge }}
                </span>
                @if (plan.savings) {
                  <span class="savings">{{ plan.savings }}</span>
                }
              </div>
              <h2>{{ plan.name }}</h2>
              <div class="price-row">
                <span class="currency">R$</span>
                <span class="price">{{ plan.price.toFixed(2).replace('.', ',') }}</span>
                <span class="muted">/{{ plan.billing_label }}</span>
              </div>
              <ul class="features">
                @for (feat of plan.features; track feat) {
                  <li>✓ {{ feat }}</li>
                }
              </ul>
              <span class="selected-mark">
                {{ selectedCode() === plan.code ? '● Plano selecionado' : 'Selecionar plano' }}
              </span>
            </button>
          }
        </div>

        @if (selectedPlan(); as plan) {
          <div class="summary glass-card">
            <div class="summary-details">
              <h3>Resumo do Pedido</h3>
              <div class="row"><span>Produto</span><strong>{{ plan.name }}</strong></div>
              <div class="row"><span>Site</span><strong>Info Power Nexus</strong></div>
              <div class="row"><span>Vendedor</span><strong>Matheus de Souza</strong></div>
              <div class="row"><span>Gateway</span><strong>Mercado Pago Checkout Pro</strong></div>
              <div class="row total">
                <span>Total</span>
                <strong>R$ {{ plan.price.toFixed(2).replace('.', ',') }}</strong>
              </div>
            </div>

            <div class="summary-action">
              <p class="muted small">
                Ao clicar abaixo, criamos uma preferência de pagamento segura no servidor Flask via API do Mercado Pago.
              </p>
              <button
                type="button"
                class="btn btn-mp btn-lg full"
                [disabled]="submitting()"
                (click)="startCheckout()"
                data-testid="mp-checkout-btn"
              >
                {{ submitting() ? 'Gerando checkout Mercado Pago...' : 'Pagar com Mercado Pago' }}
              </button>
            </div>
          </div>
        }
      </div>
    </section>
  `,
  styles: [`
    .head {
      text-align: center;
      max-width: 720px;
      margin: 0 auto 2.5rem;
    }
    .head h1 { font-size: clamp(1.9rem, 3.6vw, 2.7rem); margin: 0.9rem 0 0.5rem; }
    .plans-grid { margin-bottom: 2rem; }
    .plan-option {
      text-align: left;
      padding: 1.65rem;
      color: var(--text);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
    }
    .plan-option:hover { transform: translateY(-3px); border-color: var(--border-strong); }
    .plan-option.selected {
      border-color: #009ee3;
      box-shadow: 0 0 0 2px rgba(0, 158, 227, 0.35), 0 20px 50px rgba(0, 158, 227, 0.2);
    }
    .plan-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.9rem;
    }
    .savings { color: #34d399; font-size: 0.8rem; font-weight: 600; }
    .plan-option h2 { font-size: 1.3rem; margin: 0 0 0.4rem; }
    .price-row { display: flex; align-items: baseline; gap: 0.25rem; margin-bottom: 1.2rem; }
    .price { font-family: var(--font-display); font-size: 2.2rem; font-weight: 700; }
    .features {
      list-style: none;
      padding: 0;
      margin: 0 0 1.4rem;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      font-size: 0.88rem;
      color: var(--text-soft);
      flex: 1;
    }
    .selected-mark {
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--cyan);
    }
    .summary {
      padding: 1.8rem;
      display: grid;
      grid-template-columns: 1.2fr 0.8fr;
      gap: 2rem;
      align-items: center;
    }
    .summary h3 { margin-bottom: 1rem; }
    .row {
      display: flex;
      justify-content: space-between;
      padding: 0.5rem 0;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      font-size: 0.93rem;
    }
    .row.total {
      border-bottom: none;
      padding-top: 0.85rem;
      font-size: 1.15rem;
      color: var(--cyan);
    }
    .small { font-size: 0.85rem; }
    .full { width: 100%; }
    @media (max-width: 820px) {
      .summary { grid-template-columns: 1fr; }
    }
  `],
})
export class CheckoutComponent implements OnInit {
  private readonly paymentService = inject(PaymentService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly plans = signal<Plan[]>([]);
  readonly selectedCode = signal<string>('trimestral');
  readonly submitting = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    const queryPlan = this.route.snapshot.queryParamMap.get('plan');
    if (queryPlan) {
      this.selectedCode.set(queryPlan);
    }
    this.paymentService.getPlans().subscribe({
      next: (res) => this.plans.set(res.plans),
      error: () => this.error.set('Não foi possível carregar os planos.'),
    });
  }

  selectPlan(code: string): void {
    this.selectedCode.set(code);
  }

  selectedPlan(): Plan | undefined {
    return this.plans().find((p) => p.code === this.selectedCode());
  }

  startCheckout(): void {
    this.error.set('');
    this.submitting.set(true);
    this.paymentService.createPreference(this.selectedCode()).subscribe({
      next: (res) => {
        this.submitting.set(false);
        if (res.mode === 'sandbox_simulation') {
          this.router.navigate(['/pagamento/retorno'], {
            queryParams: {
              status: 'sandbox',
              ref: res.payment.external_reference,
              pref: res.preference_id,
            },
          });
        } else if (res.init_point) {
          window.location.href = res.init_point;
        }
      },
      error: (err) => {
        this.submitting.set(false);
        this.error.set(err?.error?.error || 'Erro ao iniciar pagamento no Mercado Pago.');
      },
    });
  }
}
