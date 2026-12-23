import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <header class="navbar" role="banner">
      <div class="container nav-inner">
        <a routerLink="/" class="brand">
          <span class="brand-mark" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z" fill="url(#bolt)" />
              <defs>
                <linearGradient id="bolt" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#67e8f9" />
                  <stop offset="1" stop-color="#3b82f6" />
                </linearGradient>
              </defs>
            </svg>
          </span>
          <div class="brand-copy">
            <span class="brand-text">Info Power Nexus</span>
            <span class="brand-sub">por Matheus de Souza</span>
          </div>
        </a>

        <nav class="nav-links" aria-label="Navegação principal">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Início</a>
          <a routerLink="/biblioteca" routerLinkActive="active">Biblioteca</a>
          <a routerLink="/checkout" routerLinkActive="active">Planos</a>
          @if (auth.isAuthenticated()) {
            <a routerLink="/conta" routerLinkActive="active">Minha Conta</a>
          }
        </nav>

        <div class="nav-actions">
          @if (auth.isAuthenticated()) {
            <span class="pill" [ngClass]="statusPillClass()" data-testid="nav-access-pill">
              {{ statusLabel() }}
            </span>
            <button type="button" class="btn btn-outline btn-sm" (click)="logout()" data-testid="nav-logout-btn">
              Sair
            </button>
          } @else {
            <a routerLink="/acesso" [queryParams]="{ tab: 'login' }" class="btn btn-ghost btn-sm" data-testid="nav-login-btn">
              Entrar
            </a>
            <a routerLink="/acesso" [queryParams]="{ tab: 'register' }" class="btn btn-primary btn-sm" data-testid="nav-cta-register">
              Testar 30 dias grátis
            </a>
          }
        </div>
      </div>
    </header>
  `,
  styles: [`
    .navbar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(7, 11, 20, 0.82);
      backdrop-filter: blur(18px);
      border-bottom: 1px solid var(--border);
    }
    .nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-height: 74px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.72rem;
    }
    .brand-mark {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      display: grid;
      place-items: center;
      background: rgba(34, 211, 238, 0.1);
      border: 1px solid rgba(34, 211, 238, 0.35);
      box-shadow: 0 0 24px rgba(34, 211, 238, 0.2);
    }
    .brand-copy {
      display: flex;
      flex-direction: column;
      line-height: 1.15;
    }
    .brand-text {
      font-weight: 700;
      font-size: 1.08rem;
      color: var(--text);
    }
    .brand-sub {
      font-size: 0.72rem;
      color: var(--cyan);
      font-weight: 500;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 1.4rem;
      font-size: 0.92rem;
      color: var(--text-muted);
    }
    .nav-links a:hover, .nav-links a.active {
      color: var(--text);
    }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 0.7rem;
    }
    @media (max-width: 820px) {
      .nav-links { display: none; }
    }
  `],
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly statusLabel = computed(() => {
    const access = this.auth.access();
    if (!access) return '';
    if (access.status === 'active') return `Ativo · ${access.subscription_days_remaining}d`;
    if (access.status === 'trial') return `Grátis · ${access.trial_days_remaining}d`;
    return 'Expirado';
  });

  readonly statusPillClass = computed(() => {
    const status = this.auth.access()?.status;
    if (status === 'active') return 'pill-emerald';
    if (status === 'trial') return 'pill-cyan';
    return 'pill-rose';
  });

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }
}
