# Info Power Nexus

Plataforma de **Ebooks e Videoaulas** com **30 dias grátis** e cobrança via **API do Mercado Pago** após o término do período de avaliação.

- **Nome do Site:** Info Power Nexus
- **Vendedor:** Matheus de Souza
- **Frontend:** Angular CLI 22 (Standalone Components, Signals, Route Guards, HTTP Interceptors)
- **Backend:** Python Flask 3 + SQLAlchemy + JWT + ReportLab (geração de PDFs reais) + API REST Mercado Pago
- **Testes:** Unitários/Integração (`pytest`), Unitários Frontend (`ng test`), End-to-End (`Playwright`)

---

## Como Executar

### 1. Backend (Flask API)

```powershell
cd backend
.\.venv\Scripts\python.exe run.py
```

A API sobe em `http://localhost:5000` (health check: `GET /api/health`).

#### Configurar Credenciais Reais do Mercado Pago
Edite `backend/.env`:
```env
MP_ACCESS_TOKEN=APP_USR-seu-token-aqui
MP_PUBLIC_KEY=APP_USR-sua-public-key-aqui
MP_WEBHOOK_SECRET=seu-webhook-secret-aqui
MP_SANDBOX_MODE=false
FRONTEND_URL=https://seu-dominio.com
BACKEND_URL=https://api.seu-dominio.com
```
Enquanto `MP_ACCESS_TOKEN` estiver vazio, o backend opera em **Modo Sandbox Simulação**, permitindo testar todo o fluxo de checkout e aprovação sem cobrança real.

### 2. Frontend (Angular CLI)

```powershell
cd frontend
npm start
```

O site abre em `http://localhost:4200`.

---

## Como Executar os Testes

### Testes Unitários e de Integração do Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\pytest.exe
```

### Testes Unitários do Frontend (`Angular CLI`)
```powershell
cd frontend
npm test -- --watch=false
```

### Testes End-to-End (`Playwright`)
Com backend (`localhost:5000`) e frontend (`localhost:4200`) rodando:
```powershell
cd e2e
npm test
```

O teste E2E valida:
1. Landing page exibindo **Info Power Nexus**, **Matheus de Souza** e oferta de **30 dias grátis**.
2. Cadastro de usuário com início imediato do trial de 30 dias.
3. Acesso a **Ebook** (botão de download PDF) e **Videoaula** (player interativo).
4. Expiração do período gratuito de 30 dias diretamente no banco real (sem backdoor na API).
5. Bloqueio **HTTP 402 Payment Required** no servidor e overlay de paywall no frontend.
6. Criação da preferência **Mercado Pago** e aprovação do pagamento.
7. Liberação imediata do conteúdo e registro no histórico da conta.
