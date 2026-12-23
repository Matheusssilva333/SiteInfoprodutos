import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="footer">
      <div class="container footer-inner">
        <div>
          <strong class="brand-text">Info Power Nexus</strong>
          <p class="muted small">
            Plataforma oficial de Ebooks e Videoaulas.<br />
            Vendedor responsável: <strong>Matheus de Souza</strong>
          </p>
        </div>

        <div class="footer-links">
          <a routerLink="/">Início</a>
          <a routerLink="/biblioteca">Biblioteca</a>
          <a routerLink="/checkout">Planos & Preços</a>
          <a routerLink="/acesso">Acessar Conta</a>
        </div>

        <div class="footer-badge">
          <span class="mp-dot"></span>
          Pagamentos processados com segurança pela <strong>API do Mercado Pago</strong>
        </div>
      </div>
      <div class="container footer-bottom">
        <span>© {{ year }} Info Power Nexus — Matheus de Souza. Todos os direitos reservados.</span>
        <span>30 dias grátis para novos usuários · Cancele quando quiser</span>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      border-top: 1px solid var(--border);
      background: rgba(7, 11, 20, 0.9);
      padding: 2.8rem 0 1.6rem;
      margin-top: 4rem;
    }
    .footer-inner {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 2rem;
      align-items: flex-start;
    }
    .small { font-size: 0.88rem; margin: 0.45rem 0 0; }
    .footer-links {
      display: flex;
      gap: 1.3rem;
      flex-wrap: wrap;
      color: var(--text-soft);
      font-size: 0.9rem;
    }
    .footer-links a:hover { color: var(--cyan); }
    .footer-badge {
      background: rgba(0, 158, 227, 0.12);
      border: 1px solid rgba(0, 158, 227, 0.35);
      color: #7dd3fc;
      padding: 0.65rem 1rem;
      border-radius: 12px;
      font-size: 0.84rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .mp-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #009ee3;
      box-shadow: 0 0 12px #009ee3;
    }
    .footer-bottom {
      margin-top: 2rem;
      padding-top: 1.2rem;
      border-top: 1px solid rgba(148, 163, 184, 0.1);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.8rem;
      font-size: 0.8rem;
      color: var(--text-muted);
    }
  `],
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
}
