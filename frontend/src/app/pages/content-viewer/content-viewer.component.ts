import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ContentItem } from '../../models/api.models';
import { AuthService } from '../../services/auth.service';
import { ContentService } from '../../services/content.service';

@Component({
  selector: 'app-content-viewer',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="section">
      <div class="container">
        <a routerLink="/biblioteca" class="back-link">← Voltar para Biblioteca</a>

        @if (loading()) {
          <div class="glass-card state-card">Carregando conteúdo protegido...</div>
        } @else if (paywallLocked()) {
          <div class="glass-card paywall-card" data-testid="paywall-locked-card">
            <span class="pill pill-rose">HTTP 402 · Pagamento Obrigatório</span>
            <h1>Seu período gratuito de 30 dias encerrou</h1>
            <p class="muted">{{ errorMessage() }}</p>
            <div class="paywall-box">
              <div>
                <strong>Info Power Nexus</strong>
                <span class="muted">Vendedor: Matheus de Souza</span>
              </div>
              <div>
                <strong>Planos a partir de R$ 49,90</strong>
                <span class="muted">Pagamento seguro via API do Mercado Pago</span>
              </div>
            </div>
            <div class="paywall-actions">
              <a routerLink="/checkout" class="btn btn-mp btn-lg" data-testid="paywall-subscribe-btn">
                Assinar agora com Mercado Pago
              </a>
              <a routerLink="/biblioteca" class="btn btn-outline">Voltar à biblioteca</a>
            </div>
          </div>
        } @else if (errorMessage()) {
          <div class="alert alert-error">{{ errorMessage() }}</div>
        } @else if (item(); as current) {
          <div class="viewer-header glass-card" [style.background]="current.cover_gradient">
            <div class="header-overlay">
              <span class="pill pill-cyan">
                {{ current.content_type === 'ebook' ? '📘 Ebook Oficial' : '🎬 Videoaula HD' }}
              </span>
              <h1>{{ current.title }}</h1>
              <p>{{ current.subtitle }}</p>
              <div class="meta-line">
                <span>Autor: <strong>{{ current.author }}</strong></span>
                <span>{{ current.category }}</span>
                <span>{{ current.level }}</span>
                <span>{{ current.duration_or_pages }}</span>
              </div>
            </div>
          </div>

          @if (current.content_type === 'ebook') {
            <div class="viewer-grid">
              <div class="glass-card panel">
                <h2>Download & Leitura do Ebook</h2>
                <p class="muted">{{ current.description }}</p>
                <a
                  [href]="downloadUrl()"
                  target="_blank"
                  rel="noopener"
                  class="btn btn-primary btn-lg"
                  data-testid="ebook-download-btn"
                >
                  ⬇ Baixar Ebook em PDF
                </a>

                <h3>Sumário Estruturado</h3>
                <div class="chapter-list">
                  @for (ch of current.chapters ?? []; track ch.title) {
                    <div class="chapter-item">
                      <strong>{{ ch.title }}</strong>
                      <p class="muted">{{ ch.summary }}</p>
                    </div>
                  }
                </div>
              </div>

              <aside class="glass-card panel side-info">
                <span class="pill pill-emerald">Licença Ativa</span>
                <h3>Info Power Nexus</h3>
                <p class="muted">
                  Este material em PDF é distribuído exclusivamente para alunos em período
                  gratuito de 30 dias ou assinantes ativos.
                </p>
                <div class="kv">
                  <span>Vendedor</span><strong>Matheus de Souza</strong>
                </div>
                <div class="kv">
                  <span>Formato</span><strong>PDF Digital</strong>
                </div>
              </aside>
            </div>
          } @else {
            <div class="viewer-grid">
              <div class="glass-card panel">
                <div class="video-stage" data-testid="video-player-stage">
                  <div class="video-screen">
                    <span class="pill pill-cyan">
                      {{ isPlaying() ? '● Reproduzindo' : '⏸ Pausado' }} · Aula {{ activeChapterIndex() + 1 }}
                    </span>
                    <h2>{{ activeChapter()?.title }}</h2>
                    <p>{{ activeChapter()?.summary }}</p>
                    <div class="wave-bar" [class.playing]="isPlaying()">
                      <span></span><span></span><span></span><span></span><span></span><span></span>
                    </div>
                  </div>
                  <div class="video-controls">
                    <button type="button" class="btn btn-primary btn-sm" (click)="togglePlay()" data-testid="video-play-btn">
                      {{ isPlaying() ? '⏸ Pausar' : '▶ Reproduzir aula' }}
                    </button>
                    <div class="progress-rail">
                      <div class="progress-value" [style.width.%]="playProgress()"></div>
                    </div>
                    <span class="timer">{{ formatTime(elapsedSeconds()) }}</span>
                  </div>
                </div>

                <h3>Descrição da série</h3>
                <p class="muted">{{ current.description }}</p>
              </div>

              <aside class="glass-card panel">
                <h3>Módulos & Aulas</h3>
                <div class="lesson-list">
                  @for (ch of current.chapters ?? []; track ch.title; let i = $index) {
                    <button
                      type="button"
                      class="lesson-btn"
                      [class.active]="i === activeChapterIndex()"
                      (click)="selectChapter(i)"
                    >
                      <span class="lesson-idx">{{ i + 1 }}</span>
                      <div class="lesson-copy">
                        <strong>{{ ch.title }}</strong>
                        <small>{{ ch.duration || 'HD' }}</small>
                      </div>
                    </button>
                  }
                </div>
              </aside>
            </div>
          }
        }
      </div>
    </section>
  `,
  styles: [`
    .back-link {
      display: inline-block;
      margin-bottom: 1.2rem;
      color: var(--cyan);
      font-weight: 500;
    }
    .state-card { padding: 3rem; text-align: center; }
    .paywall-card {
      max-width: 720px;
      margin: 2rem auto;
      padding: 2.6rem;
      text-align: center;
      border-color: rgba(244, 63, 94, 0.55);
    }
    .paywall-card h1 { margin: 1rem 0 0.6rem; }
    .paywall-box {
      display: flex;
      justify-content: center;
      gap: 2.5rem;
      flex-wrap: wrap;
      margin: 1.6rem 0;
      padding: 1.1rem;
      background: rgba(7, 11, 20, 0.7);
      border: 1px solid var(--border);
      border-radius: 12px;
    }
    .paywall-box div { display: flex; flex-direction: column; }
    .paywall-actions {
      display: flex;
      justify-content: center;
      gap: 0.9rem;
      flex-wrap: wrap;
    }
    .viewer-header {
      overflow: hidden;
      margin-bottom: 1.6rem;
    }
    .header-overlay {
      padding: 2.2rem;
      background: linear-gradient(90deg, rgba(7, 11, 20, 0.88) 0%, rgba(7, 11, 20, 0.58) 100%);
    }
    .header-overlay h1 { margin: 0.7rem 0 0.4rem; font-size: clamp(1.6rem, 3vw, 2.3rem); }
    .meta-line {
      display: flex;
      gap: 1.3rem;
      flex-wrap: wrap;
      font-size: 0.86rem;
      color: var(--text-soft);
      margin-top: 1rem;
    }
    .viewer-grid {
      display: grid;
      grid-template-columns: 1.65fr 0.85fr;
      gap: 1.4rem;
    }
    .panel { padding: 1.6rem; }
    .chapter-list { display: flex; flex-direction: column; gap: 0.9rem; margin-top: 1rem; }
    .chapter-item {
      padding: 0.95rem 1rem;
      border-radius: 12px;
      background: rgba(7, 11, 20, 0.65);
      border: 1px solid var(--border);
    }
    .chapter-item p { margin: 0.25rem 0 0; font-size: 0.9rem; }
    .side-info .kv {
      display: flex;
      justify-content: space-between;
      padding: 0.65rem 0;
      border-top: 1px solid var(--border);
      font-size: 0.9rem;
    }
    .video-stage {
      background: #03060c;
      border: 1px solid var(--border-strong);
      border-radius: 14px;
      overflow: hidden;
      margin-bottom: 1.4rem;
    }
    .video-screen {
      min-height: 290px;
      padding: 2.2rem;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      background: radial-gradient(circle at center, rgba(6, 182, 212, 0.22), transparent 65%);
    }
    .video-screen h2 { margin: 0.9rem 0 0.4rem; }
    .video-screen p { color: var(--text-soft); max-width: 560px; margin: 0; }
    .wave-bar {
      display: flex;
      gap: 6px;
      height: 26px;
      align-items: flex-end;
      margin-top: 1.3rem;
    }
    .wave-bar span {
      width: 6px;
      height: 8px;
      border-radius: 4px;
      background: var(--cyan);
      transition: height 0.25s ease;
    }
    .wave-bar.playing span { animation: pulse 0.9s infinite ease-in-out; }
    .wave-bar.playing span:nth-child(2) { animation-delay: 0.15s; }
    .wave-bar.playing span:nth-child(3) { animation-delay: 0.3s; }
    .wave-bar.playing span:nth-child(4) { animation-delay: 0.45s; }
    .wave-bar.playing span:nth-child(5) { animation-delay: 0.2s; }
    .wave-bar.playing span:nth-child(6) { animation-delay: 0.35s; }
    @keyframes pulse {
      0%, 100% { height: 7px; }
      50% { height: 26px; }
    }
    .video-controls {
      display: flex;
      align-items: center;
      gap: 0.9rem;
      padding: 0.85rem 1rem;
      background: rgba(15, 23, 42, 0.95);
      border-top: 1px solid var(--border);
    }
    .progress-rail {
      flex: 1;
      height: 6px;
      background: rgba(148, 163, 184, 0.25);
      border-radius: 999px;
      overflow: hidden;
    }
    .progress-value {
      height: 100%;
      background: var(--cyan);
    }
    .timer { font-size: 0.82rem; color: var(--text-soft); font-variant-numeric: tabular-nums; }
    .lesson-list { display: flex; flex-direction: column; gap: 0.6rem; }
    .lesson-btn {
      display: flex;
      gap: 0.75rem;
      align-items: flex-start;
      text-align: left;
      padding: 0.75rem;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: rgba(7, 11, 20, 0.6);
      color: var(--text);
      cursor: pointer;
    }
    .lesson-btn.active {
      border-color: var(--cyan);
      background: rgba(34, 211, 238, 0.12);
    }
    .lesson-idx {
      width: 24px;
      height: 24px;
      border-radius: 7px;
      display: grid;
      place-items: center;
      font-size: 0.78rem;
      font-weight: 700;
      background: rgba(34, 211, 238, 0.2);
      color: var(--cyan);
      flex-shrink: 0;
    }
    .lesson-copy { display: flex; flex-direction: column; }
    .lesson-copy small { color: var(--text-muted); margin-top: 0.15rem; }
    @media (max-width: 900px) {
      .viewer-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class ContentViewerComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly contentService = inject(ContentService);
  private readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly paywallLocked = signal(false);
  readonly errorMessage = signal('');
  readonly item = signal<ContentItem | null>(null);
  readonly activeChapterIndex = signal(0);
  readonly isPlaying = signal(false);
  readonly elapsedSeconds = signal(0);

  private timerId: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.contentService.getContentDetail(id).subscribe({
      next: (res) => {
        this.item.set(res.item);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 402) {
          this.paywallLocked.set(true);
          this.errorMessage.set(
            err?.error?.error || 'Seu período gratuito de 30 dias encerrou. Assine para continuar.'
          );
          this.auth.refreshProfile().subscribe();
        } else {
          this.errorMessage.set(err?.error?.error || 'Não foi possível carregar este conteúdo.');
        }
      },
    });
  }

  ngOnDestroy(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
    }
  }

  downloadUrl(): string {
    const current = this.item();
    return current ? this.contentService.getDownloadUrl(current.id) : '#';
  }

  activeChapter() {
    const chapters = this.item()?.chapters ?? [];
    return chapters[this.activeChapterIndex()] ?? null;
  }

  selectChapter(idx: number): void {
    this.activeChapterIndex.set(idx);
    this.elapsedSeconds.set(0);
  }

  togglePlay(): void {
    if (this.isPlaying()) {
      this.isPlaying.set(false);
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
      return;
    }
    this.isPlaying.set(true);
    this.timerId = setInterval(() => {
      this.elapsedSeconds.update((s) => (s < 300 ? s + 1 : 300));
    }, 1000);
  }

  playProgress(): number {
    return Math.min(100, Math.round((this.elapsedSeconds() / 300) * 100));
  }

  formatTime(totalSeconds: number): string {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }
}
