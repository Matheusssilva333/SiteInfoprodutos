import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentItem } from '../../models/api.models';
import { AuthService } from '../../services/auth.service';
import { ContentService } from '../../services/content.service';

@Component({
  selector: 'app-library',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="section">
      <div class="container">
        <div class="banner glass-card" [ngClass]="bannerClass()" data-testid="access-banner">
          <div>
            <span class="pill" [ngClass]="pillClass()">
              @if (access()?.status === 'active') { Assinatura Ativa }
              @else if (access()?.status === 'trial') { Período Gratuito de 30 Dias }
              @else { Pagamento Necessário }
            </span>
            <h2>
              @if (access()?.status === 'active') {
                Acesso Premium liberado ({{ access()?.subscription_days_remaining }} dias restantes)
              } @else if (access()?.status === 'trial') {
                Período gratuito ativo · restam {{ access()?.trial_days_remaining }} dia(s)
              } @else {
                Seu período gratuito de 30 dias foi encerrado
              }
            </h2>
            <p class="muted">{{ access()?.message }}</p>

            @if (access()?.status === 'trial') {
              <div class="progress-track">
                <div class="progress-fill" [style.width.%]="trialProgressPercent()"></div>
              </div>
            }
          </div>

          <div class="banner-action">
            @if (access()?.status === 'expired') {
              <a routerLink="/checkout" class="btn btn-mp btn-lg" data-testid="banner-subscribe-btn">
                Desbloquear com Mercado Pago
              </a>
            } @else if (access()?.status === 'trial') {
              <a routerLink="/checkout" class="btn btn-outline">
                Garantir plano antecipado
              </a>
            } @else {
              <a routerLink="/conta" class="btn btn-outline">
                Ver assinatura
              </a>
            }
          </div>
        </div>

        <div class="toolbar">
          <div>
            <h1>Biblioteca Info Power Nexus</h1>
            <p class="muted">Conteúdo oficial desenvolvido por <strong>Matheus de Souza</strong></p>
          </div>
          <div class="filters">
            <button type="button" [class.active]="filter() === ''" (click)="setFilter('')" data-testid="filter-all">
              Todos ({{ allCount() }})
            </button>
            <button type="button" [class.active]="filter() === 'ebook'" (click)="setFilter('ebook')" data-testid="filter-ebook">
              Ebooks ({{ ebookCount() }})
            </button>
            <button type="button" [class.active]="filter() === 'videoaula'" (click)="setFilter('videoaula')" data-testid="filter-videoaula">
              Videoaulas ({{ videoCount() }})
            </button>
          </div>
        </div>

        <div class="grid-3">
          @for (item of filteredItems(); track item.id) {
            <article class="lib-card glass-card" [class.locked]="!hasAccess()" data-testid="library-card">
              <div class="cover" [style.background]="item.cover_gradient">
                <span class="badge">{{ item.content_type === 'ebook' ? '📘 Ebook PDF' : '🎬 Videoaula HD' }}</span>
                @if (!hasAccess()) {
                  <span class="lock-overlay" data-testid="paywall-badge">🔒 Bloqueado · Assine</span>
                }
              </div>
              <div class="body">
                <span class="cat">{{ item.category }} · {{ item.level }}</span>
                <h3>{{ item.title }}</h3>
                <p class="muted">{{ item.subtitle }}</p>
                <div class="meta-row">
                  <span>{{ item.duration_or_pages }}</span>
                  <span>{{ item.chapters_count }} capítulos/aulas</span>
                </div>
                <a
                  [routerLink]="['/conteudo', item.id]"
                  class="btn full"
                  [ngClass]="hasAccess() ? 'btn-primary' : 'btn-mp'"
                >
                  {{ hasAccess() ? 'Acessar conteúdo' : 'Desbloquear via Mercado Pago' }}
                </a>
              </div>
            </article>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    .banner {
      padding: 1.7rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1.5rem;
      flex-wrap: wrap;
      margin-bottom: 2.4rem;
    }
    .banner h2 {
      margin: 0.6rem 0 0.3rem;
      font-size: 1.45rem;
    }
    .banner p { margin: 0; max-width: 680px; }
    .banner-trial { border-color: rgba(34, 211, 238, 0.45); }
    .banner-active { border-color: rgba(16, 185, 129, 0.45); }
    .banner-expired {
      border-color: rgba(244, 63, 94, 0.55);
      background: rgba(127, 29, 29, 0.18);
    }
    .progress-track {
      margin-top: 0.9rem;
      width: 100%;
      max-width: 420px;
      height: 8px;
      background: rgba(148, 163, 184, 0.2);
      border-radius: 999px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--cyan), var(--blue));
      border-radius: 999px;
      transition: width 0.4s ease;
    }
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 1.8rem;
    }
    .toolbar h1 { font-size: 1.9rem; margin: 0 0 0.25rem; }
    .toolbar p { margin: 0; }
    .filters {
      display: flex;
      gap: 0.5rem;
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 0.28rem;
    }
    .filters button {
      border: none;
      background: transparent;
      color: var(--text-muted);
      padding: 0.55rem 0.95rem;
      border-radius: 9px;
      font-weight: 600;
      font-size: 0.85rem;
      cursor: pointer;
    }
    .filters button.active {
      background: rgba(34, 211, 238, 0.18);
      color: var(--cyan);
    }
    .lib-card {
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .lib-card.locked {
      border-color: rgba(244, 63, 94, 0.35);
    }
    .cover {
      height: 145px;
      padding: 0.95rem;
      position: relative;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .badge {
      background: rgba(7, 11, 20, 0.72);
      color: #fff;
      font-size: 0.74rem;
      font-weight: 600;
      padding: 0.28rem 0.65rem;
      border-radius: 999px;
    }
    .lock-overlay {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      background: rgba(7, 11, 20, 0.68);
      backdrop-filter: blur(4px);
      font-weight: 700;
      font-size: 0.95rem;
      color: #fecdd3;
    }
    .body {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .cat {
      font-size: 0.75rem;
      color: var(--cyan);
      font-weight: 600;
      text-transform: uppercase;
    }
    .body h3 { margin: 0.4rem 0; font-size: 1.1rem; }
    .body p { font-size: 0.88rem; flex: 1; margin: 0 0 0.9rem; }
    .meta-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: var(--text-soft);
      margin-bottom: 1rem;
    }
    .full { width: 100%; }
  `],
})
export class LibraryComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly contentService = inject(ContentService);

  readonly items = signal<ContentItem[]>([]);
  readonly filter = signal<'' | 'ebook' | 'videoaula'>('');
  readonly access = computed(() => this.auth.access());
  readonly hasAccess = computed(() => this.auth.hasActiveAccess());

  readonly filteredItems = computed(() => {
    const f = this.filter();
    if (!f) return this.items();
    return this.items().filter((i) => i.content_type === f);
  });

  readonly allCount = computed(() => this.items().length);
  readonly ebookCount = computed(() => this.items().filter((i) => i.content_type === 'ebook').length);
  readonly videoCount = computed(() => this.items().filter((i) => i.content_type === 'videoaula').length);

  readonly trialProgressPercent = computed(() => {
    const days = this.access()?.trial_days_remaining ?? 0;
    return Math.min(100, Math.max(4, Math.round((days / 30) * 100)));
  });

  readonly bannerClass = computed(() => {
    const s = this.access()?.status;
    if (s === 'active') return 'banner-active';
    if (s === 'trial') return 'banner-trial';
    return 'banner-expired';
  });

  readonly pillClass = computed(() => {
    const s = this.access()?.status;
    if (s === 'active') return 'pill-emerald';
    if (s === 'trial') return 'pill-cyan';
    return 'pill-rose';
  });

  ngOnInit(): void {
    this.auth.refreshProfile().subscribe();
    this.contentService.getCatalog().subscribe({
      next: (res) => this.items.set(res.items),
    });
  }

  setFilter(val: '' | 'ebook' | 'videoaula'): void {
    this.filter.set(val);
  }
}
