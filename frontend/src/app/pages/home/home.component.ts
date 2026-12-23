import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentItem, Plan } from '../../models/api.models';
import { AuthService } from '../../services/auth.service';
import { ContentService } from '../../services/content.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="pill pill-cyan">⚡ 30 dias grátis · Sem cartão no cadastro</span>
          <h1>
            Domine tecnologia com
            <span class="text-gradient">Info Power Nexus</span>
          </h1>
          <p class="hero-lead">
            Ebooks completos em PDF e Videoaulas HD desenvolvidos por
            <strong>Matheus de Souza</strong>. Acesse tudo gratuitamente por
            <strong>30 dias</strong>. Após o período de avaliação, continue evoluindo
            com pagamento seguro via <strong>Mercado Pago</strong>.
          </p>

          <div class="hero-cta">
            <a
              [routerLink]="auth.isAuthenticated() ? '/biblioteca' : '/acesso'"
              [queryParams]="auth.isAuthenticated() ? null : { tab: 'register' }"
              class="btn btn-primary btn-lg"
              data-testid="hero-cta-btn"
            >
              {{ auth.isAuthenticated() ? 'Abrir Minha Biblioteca' : 'Começar 30 dias grátis agora' }}
            </a>
            <a routerLink="/checkout" class="btn btn-outline btn-lg">
              Ver planos pós-trial
            </a>
          </div>

          <div class="hero-metrics">
            <div>
              <strong>30 dias</strong>
              <span>Acesso 100% grátis</span>
            </div>
            <div>
              <strong>PDF + HD</strong>
              <span>Ebooks e Videoaulas</span>
            </div>
            <div>
              <strong>Mercado Pago</strong>
              <span>Checkout blindado</span>
            </div>
          </div>
        </div>

        <div class="hero-panel glass-card">
          <div class="panel-header">
            <span class="pill pill-emerald">● Acesso liberado no dia 1</span>
            <span class="seller-chip">Vendedor: Matheus de Souza</span>
          </div>
          <h3>Como funciona a jornada</h3>
          <div class="timeline">
            <div class="timeline-step">
              <span class="step-num">01</span>
              <div>
                <strong>Cadastro instantâneo</strong>
                <p>Crie sua conta em segundos e libere toda a biblioteca imediatamente.</p>
              </div>
            </div>
            <div class="timeline-step">
              <span class="step-num">02</span>
              <div>
                <strong>30 dias grátis sem restrição</strong>
                <p>Baixe ebooks em PDF e assista a todas as videoaulas HD com contador transparente.</p>
              </div>
            </div>
            <div class="timeline-step">
              <span class="step-num">03</span>
              <div>
                <strong>Continuidade via Mercado Pago</strong>
                <p>Ao fim dos 30 dias, o paywall protege o acervo e você escolhe o plano ideal.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="pill pill-amber">Catálogo Oficial</span>
            <h2>Ebooks & Videoaulas em destaque</h2>
          </div>
          <a routerLink="/biblioteca" class="btn btn-outline btn-sm">Ir para Biblioteca →</a>
        </div>

        <div class="grid-3">
          @for (item of items(); track item.id) {
            <article class="content-card glass-card" data-testid="catalog-card">
              <div class="card-cover" [style.background]="item.cover_gradient">
                <span class="type-badge">
                  {{ item.content_type === 'ebook' ? '📘 Ebook PDF' : '🎬 Videoaula HD' }}
                </span>
                <span class="level-badge">{{ item.level }}</span>
              </div>
              <div class="card-body">
                <span class="card-cat">{{ item.category }}</span>
                <h3>{{ item.title }}</h3>
                <p class="muted">{{ item.subtitle }}</p>
                <div class="card-meta">
                  <span>{{ item.duration_or_pages }}</span>
                  <span>{{ item.author }}</span>
                </div>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head center">
          <span class="pill pill-cyan">Após os 30 dias grátis</span>
          <h2>Planos transparentes via Mercado Pago</h2>
          <p class="muted">
            O pagamento só é exigido depois de 30 dias. Vendedor verificado: <strong>Matheus de Souza</strong>.
          </p>
        </div>

        <div class="grid-3">
          @for (plan of plans(); track plan.code) {
            <div class="plan-card glass-card" [class.featured]="plan.code === 'trimestral'">
              <div class="plan-top">
                <span class="pill" [ngClass]="plan.code === 'trimestral' ? 'pill-cyan' : 'pill-amber'">
                  {{ plan.badge }}
                </span>
                @if (plan.savings) {
                  <span class="savings">{{ plan.savings }}</span>
                }
              </div>
              <h3>{{ plan.name }}</h3>
              <div class="price-row">
                <span class="currency">R$</span>
                <span class="price">{{ plan.price.toFixed(2).replace('.', ',') }}</span>
                <span class="muted">/{{ plan.billing_label }}</span>
              </div>
              <ul class="plan-features">
                @for (feat of plan.features; track feat) {
                  <li>✓ {{ feat }}</li>
                }
              </ul>
              <a routerLink="/checkout" [queryParams]="{ plan: plan.code }" class="btn" [ngClass]="plan.code === 'trimestral' ? 'btn-mp' : 'btn-outline'">
                Escolher {{ plan.name.split(' ')[1] }}
              </a>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    .hero {
      padding: 4.5rem 0 3.5rem;
    }
    .hero-grid {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 2.5rem;
      align-items: center;
    }
    h1 {
      font-size: clamp(2.35rem, 4.6vw, 3.6rem);
      line-height: 1.08;
      margin: 1rem 0 1.2rem;
    }
    .hero-lead {
      font-size: 1.08rem;
      color: var(--text-soft);
      max-width: 580px;
      margin-bottom: 1.8rem;
    }
    .hero-cta {
      display: flex;
      gap: 0.9rem;
      flex-wrap: wrap;
      margin-bottom: 2.2rem;
    }
    .hero-metrics {
      display: flex;
      gap: 2.2rem;
      flex-wrap: wrap;
      padding-top: 1.5rem;
      border-top: 1px solid var(--border);
    }
    .hero-metrics div {
      display: flex;
      flex-direction: column;
    }
    .hero-metrics strong {
      font-family: var(--font-display);
      font-size: 1.25rem;
      color: var(--cyan);
    }
    .hero-metrics span {
      font-size: 0.82rem;
      color: var(--text-muted);
    }
    .hero-panel {
      padding: 1.7rem;
    }
    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }
    .seller-chip {
      font-size: 0.78rem;
      color: var(--text-muted);
    }
    .timeline {
      display: flex;
      flex-direction: column;
      gap: 1.1rem;
      margin-top: 1rem;
    }
    .timeline-step {
      display: flex;
      gap: 0.95rem;
      align-items: flex-start;
    }
    .step-num {
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 0.9rem;
      color: var(--cyan);
      background: rgba(34, 211, 238, 0.12);
      border: 1px solid rgba(34, 211, 238, 0.3);
      border-radius: 10px;
      padding: 0.35rem 0.6rem;
    }
    .timeline-step p {
      margin: 0.2rem 0 0;
      font-size: 0.88rem;
      color: var(--text-muted);
    }
    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 2rem;
    }
    .section-head.center {
      flex-direction: column;
      align-items: center;
      text-align: center;
    }
    .section-head h2 {
      font-size: clamp(1.7rem, 3vw, 2.3rem);
      margin: 0.6rem 0 0.2rem;
    }
    .content-card {
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform 0.2s ease, border-color 0.2s ease;
    }
    .content-card:hover {
      transform: translateY(-4px);
      border-color: var(--border-strong);
    }
    .card-cover {
      height: 155px;
      padding: 1rem;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      position: relative;
    }
    .type-badge, .level-badge {
      font-size: 0.75rem;
      font-weight: 600;
      padding: 0.28rem 0.68rem;
      border-radius: 999px;
      background: rgba(7, 11, 20, 0.65);
      backdrop-filter: blur(8px);
      color: #fff;
    }
    .card-body {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .card-cat {
      font-size: 0.78rem;
      color: var(--cyan);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .card-body h3 {
      font-size: 1.12rem;
      margin: 0.4rem 0 0.5rem;
    }
    .card-body p {
      font-size: 0.88rem;
      margin: 0 0 1rem;
      flex: 1;
    }
    .card-meta {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: var(--text-soft);
      padding-top: 0.8rem;
      border-top: 1px solid rgba(148, 163, 184, 0.12);
    }
    .plan-card {
      padding: 1.7rem;
      display: flex;
      flex-direction: column;
    }
    .plan-card.featured {
      border-color: rgba(0, 158, 227, 0.65);
      box-shadow: 0 24px 60px rgba(0, 158, 227, 0.18);
    }
    .plan-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .savings {
      font-size: 0.78rem;
      color: #34d399;
      font-weight: 600;
    }
    .price-row {
      display: flex;
      align-items: baseline;
      gap: 0.25rem;
      margin: 0.5rem 0 1.25rem;
    }
    .currency { font-size: 1.1rem; color: var(--text-soft); }
    .price { font-family: var(--font-display); font-size: 2.3rem; font-weight: 700; }
    .plan-features {
      list-style: none;
      padding: 0;
      margin: 0 0 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      color: var(--text-soft);
      font-size: 0.9rem;
      flex: 1;
    }
    @media (max-width: 920px) {
      .hero-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class HomeComponent implements OnInit {
  private readonly contentService = inject(ContentService);
  readonly auth = inject(AuthService);

  readonly items = signal<ContentItem[]>([]);
  readonly plans = signal<Plan[]>([]);

  ngOnInit(): void {
    this.contentService.getCatalog().subscribe({
      next: (res) => this.items.set(res.items),
    });
    this.contentService.getMeta().subscribe({
      next: (meta) => this.plans.set(meta.plans),
    });
  }
}
