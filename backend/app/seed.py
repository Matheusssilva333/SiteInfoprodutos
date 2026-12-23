import json
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
from .models import ContentItem, db

CATALOG = [
    {
        "slug": "arquitetura-python-flask-producao",
        "title": "Arquitetura Python Flask para Produção",
        "subtitle": "Do zero ao deploy escalável com APIs RESTful, JWT e gateways de pagamento",
        "description": (
            "Domine a construção de backends profissionais em Python Flask. "
            "Aprenda Blueprints, SQLAlchemy, autenticação JWT, webhooks seguros do Mercado Pago, "
            "testes automatizados com pytest e boas práticas industriais."
        ),
        "content_type": "ebook",
        "category": "Backend & APIs",
        "level": "Intermediário",
        "author": "Matheus de Souza",
        "cover_gradient": "linear-gradient(135deg, #06b6d4 0%, #1d4ed8 55%, #0f172a 100%)",
        "duration_or_pages": "148 páginas · PDF",
        "video_url": None,
        "ebook_filename": "arquitetura-python-flask-producao.pdf",
        "is_featured": True,
        "chapters": [
            {"title": "1. Fundamentos de APIs Industriais", "summary": "Application factory, separação de camadas e configuração por ambiente (.env)."},
            {"title": "2. Modelagem Relacional com SQLAlchemy", "summary": "Relacionamentos, índices estratégicos e integridade transacional."},
            {"title": "3. Segurança: Hash, JWT e Paywall no Servidor", "summary": "Por que regras de cobrança e trial de 30 dias nunca devem depender apenas do frontend."},
            {"title": "4. Integração Mercado Pago Checkout Pro", "summary": "Preferências, idempotência, webhooks HMAC e ativação automática de assinaturas."},
            {"title": "5. Testes Unitários e de Integração com Pytest", "summary": "Cobertura de bordas temporais, códigos HTTP 401/402 e simulação de pagamentos."},
        ],
    },
    {
        "slug": "angular-cli-interfaces-alta-conversao",
        "title": "Angular CLI na Prática: Interfaces de Alta Conversão",
        "subtitle": "Standalone Components, Signals, Guards e UX de produtos SaaS",
        "description": (
            "Construa aplicações web modernas com Angular CLI 22. "
            "Este guia cobre Signals, interceptores HTTP, proteção de rotas, "
            "design systems escuros de alto contraste e fluxos de checkout sem atrito."
        ),
        "content_type": "ebook",
        "category": "Frontend & Angular",
        "level": "Intermediário",
        "author": "Matheus de Souza",
        "cover_gradient": "linear-gradient(135deg, #f59e0b 0%, #dc2626 55%, #111827 100%)",
        "duration_or_pages": "132 páginas · PDF",
        "video_url": None,
        "ebook_filename": "angular-cli-interfaces-alta-conversao.pdf",
        "is_featured": True,
        "chapters": [
            {"title": "1. Arquitetura Standalone Moderna", "summary": "Organização por domínio, lazy loading e zero complexidade desnecessária."},
            {"title": "2. Estado Reativo com Signals", "summary": "Sincronizando sessão, contador regressivo de 30 dias e status de assinatura."},
            {"title": "3. Interceptors e Auth Guards", "summary": "Injeção automática de JWT e redirecionamento inteligente para checkout em HTTP 402."},
            {"title": "4. Design System Nexus", "summary": "Hierarquia tipográfica, micro-interações e responsividade mobile-first."},
        ],
    },
    {
        "slug": "engenharia-de-testes-e2e-e-unitarios",
        "title": "Manual de Engenharia de Testes: Unitários & E2E",
        "subtitle": "Elimine bugs em produção com pirâmide de testes real",
        "description": (
            "Sem prova, não há entrega. Aprenda a estruturar testes unitários rápidos, "
            "testes de integração de APIs e automação End-to-End com Playwright cobrindo "
            "jornadas críticas de cadastro, trial e pagamento."
        ),
        "content_type": "ebook",
        "category": "Qualidade & QA",
        "level": "Avançado",
        "author": "Matheus de Souza",
        "cover_gradient": "linear-gradient(135deg, #10b981 0%, #0f766e 55%, #090d16 100%)",
        "duration_or_pages": "116 páginas · PDF",
        "video_url": None,
        "ebook_filename": "engenharia-de-testes-e2e-e-unitarios.pdf",
        "is_featured": False,
        "chapters": [
            {"title": "1. A Pirâmide de Testes na Vida Real", "summary": "Como equilibrar velocidade unitária com confiabilidade E2E."},
            {"title": "2. Testando Regras de Tempo e Expiração", "summary": "Validando dia 0, dia 29, dia 30 e bloqueio imediato no dia 31."},
            {"title": "3. Automação Playwright de Ponta a Ponta", "summary": "Simulando usuários reais do primeiro clique até a liberação pós-pagamento."},
        ],
    },
    {
        "slug": "curso-video-api-mercado-pago",
        "title": "Masterclass: Checkout & Webhooks Mercado Pago",
        "subtitle": "Implemente pagamentos recorrentes e liberação instantânea em Python + Angular",
        "description": (
            "Videoaula prática passo a passo mostrando como integrar a API oficial do Mercado Pago, "
            "configurar back_urls, validar assinatura HMAC do webhook e liberar acesso automaticamente "
            "após confirmação de pagamento."
        ),
        "content_type": "videoaula",
        "category": "Pagamentos & SaaS",
        "level": "Intermediário",
        "author": "Matheus de Souza",
        "cover_gradient": "linear-gradient(135deg, #009ee3 0%, #004e92 55%, #020617 100%)",
        "duration_or_pages": "48 min · 5 aulas HD",
        "video_url": "lesson://mercado-pago-masterclass",
        "ebook_filename": None,
        "is_featured": True,
        "chapters": [
            {"title": "Aula 1 — Credenciais e Arquitetura de Pagamentos", "duration": "08:15", "summary": "Diferença entre TEST e APP_USR, variáveis de ambiente e segurança de chaves."},
            {"title": "Aula 2 — Criando a Preference no Flask", "duration": "11:40", "summary": "Payload oficial Checkout Pro, external_reference e statement_descriptor."},
            {"title": "Aula 3 — Fluxo no Angular e Redirect Seguro", "duration": "09:20", "summary": "Tratando retorno success, pending e failure com UX transparente."},
            {"title": "Aula 4 — Webhook e Assinatura HMAC-SHA256", "duration": "12:05", "summary": "Garantindo que apenas notificações legítimas do Mercado Pago ativem planos."},
            {"title": "Aula 5 — Testes Automatizados do Fluxo Financeiro", "duration": "06:40", "summary": "Mocking seguro e validação em modo sandbox sem risco financeiro."},
        ],
    },
    {
        "slug": "curso-video-seguranca-apis-modernas",
        "title": "Soberania Digital: Segurança em APIs Modernas",
        "subtitle": "OWASP API Top 10, proteção de rotas pagas e auditoria de logs",
        "description": (
            "Aprenda a blindar seu infoproduto contra bypass de paywall, falsificação de tokens, "
            "ataques de força bruta e vazamento de conteúdo premium."
        ),
        "content_type": "videoaula",
        "category": "Cibersegurança",
        "level": "Avançado",
        "author": "Matheus de Souza",
        "cover_gradient": "linear-gradient(135deg, #8b5cf6 0%, #4338ca 55%, #0b0f19 100%)",
        "duration_or_pages": "62 min · 4 aulas HD",
        "video_url": "lesson://seguranca-apis",
        "ebook_filename": None,
        "is_featured": True,
        "chapters": [
            {"title": "Aula 1 — Anatomia de um Bypass de Paywall", "duration": "14:10", "summary": "Por que validar expiração apenas no navegador é uma falha crítica."},
            {"title": "Aula 2 — JWT Seguro e Controle de Sessão", "duration": "16:30", "summary": "Assinatura HS256, expiração curta e proteção de endpoints de download."},
            {"title": "Aula 3 — Hardening de Downloads de Ebooks", "duration": "15:20", "summary": "Servindo PDFs atrás de decorator Flask com retorno HTTP 402."},
            {"title": "Aula 4 — Monitoramento e Trilha de Auditoria", "duration": "16:00", "summary": "Registrando eventos de pagamento, renovação e tentativas negadas."},
        ],
    },
    {
        "slug": "curso-video-produtividade-engenheiro",
        "title": "Disciplina de Execução para Devs & Criadores",
        "subtitle": "Transforme conhecimento técnico em infoprodutos de alto valor",
        "description": (
            "Série de videoaulas estratégicas ministradas por Matheus de Souza sobre foco profundo, "
            "planejamento de produto digital, precificação e lançamento sustentável."
        ),
        "content_type": "videoaula",
        "category": "Carreira & Negócios",
        "level": "Iniciante",
        "author": "Matheus de Souza",
        "cover_gradient": "linear-gradient(135deg, #f43f5e 0%, #be123c 55%, #111827 100%)",
        "duration_or_pages": "39 min · 3 aulas HD",
        "video_url": "lesson://disciplina-execucao",
        "ebook_filename": None,
        "is_featured": False,
        "chapters": [
            {"title": "Aula 1 — Do Código ao Ativo Digital", "duration": "13:00", "summary": "Como estruturar ebooks e cursos que resolvem dores reais do mercado."},
            {"title": "Aula 2 — Estratégia dos 30 Dias Grátis", "duration": "12:45", "summary": "Por que o trial com alto valor gera conversão natural e retenção elevada."},
            {"title": "Aula 3 — Métricas que Realmente Importam", "duration": "13:15", "summary": "Taxa de ativação, conversão trial->pago e LTV de assinantes."},
        ],
    },
]


def _generate_ebook_pdf(filepath: str, item: dict) -> None:
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    doc = SimpleDocTemplate(
        filepath,
        pagesize=A4,
        rightMargin=50,
        leftMargin=50,
        topMargin=55,
        bottomMargin=50,
        title=item["title"],
        author="Matheus de Souza",
        subject="Info Power Nexus - Ebook Oficial",
    )
    styles = getSampleStyleSheet()
    brand_style = ParagraphStyle(
        "Brand",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#0891b2"),
        spaceAfter=10,
        leading=14,
    )
    title_style = ParagraphStyle(
        "TitleCustom",
        parent=styles["Title"],
        fontSize=24,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=8,
        leading=28,
    )
    subtitle_style = ParagraphStyle(
        "SubtitleCustom",
        parent=styles["Normal"],
        fontSize=12,
        textColor=colors.HexColor("#475569"),
        spaceAfter=16,
        leading=17,
    )
    h2_style = ParagraphStyle(
        "H2Custom",
        parent=styles["Heading2"],
        fontSize=14,
        textColor=colors.HexColor("#0e7490"),
        spaceBefore=14,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BodyCustom",
        parent=styles["Normal"],
        fontSize=11,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=10,
        leading=16,
    )
    footer_style = ParagraphStyle(
        "FooterCustom",
        parent=styles["Normal"],
        fontSize=9,
        textColor=colors.HexColor("#64748b"),
        spaceBefore=20,
    )

    story = [
        Paragraph("INFO POWER NEXUS  •  BIBLIOTECA OFICIAL", brand_style),
        Paragraph(item["title"], title_style),
        Paragraph(item["subtitle"], subtitle_style),
        HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#06b6d4"), spaceAfter=16),
        Paragraph(f"<b>Autor / Vendedor:</b> {item['author']}", body_style),
        Paragraph(f"<b>Categoria:</b> {item['category']}  |  <b>Nível:</b> {item['level']}", body_style),
        Paragraph(f"<b>Formato:</b> {item['duration_or_pages']}", body_style),
        Spacer(1, 10),
        Paragraph("Visão Geral", h2_style),
        Paragraph(item["description"], body_style),
        Paragraph("Sumário Estruturado e Conteúdo", h2_style),
    ]

    for ch in item["chapters"]:
        story.append(Paragraph(f"<b>{ch['title']}</b>", body_style))
        story.append(Paragraph(ch["summary"], body_style))
        story.append(Spacer(1, 4))

    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#cbd5e1"), spaceBefore=18))
    story.append(
        Paragraph(
            "Documento licenciado exclusivamente para assinantes e usuários em período de avaliação (30 dias grátis) "
            "do site Info Power Nexus. Vendedor responsável: Matheus de Souza. Todos os direitos reservados.",
            footer_style,
        )
    )
    doc.build(story)


def seed_database(ebooks_dir: str) -> None:
    os.makedirs(ebooks_dir, exist_ok=True)
    for raw in CATALOG:
        existing = ContentItem.query.filter_by(slug=raw["slug"]).first()
        if not existing:
            item = ContentItem(
                slug=raw["slug"],
                title=raw["title"],
                subtitle=raw["subtitle"],
                description=raw["description"],
                content_type=raw["content_type"],
                category=raw["category"],
                level=raw["level"],
                author=raw["author"],
                cover_gradient=raw["cover_gradient"],
                duration_or_pages=raw["duration_or_pages"],
                video_url=raw["video_url"],
                ebook_filename=raw["ebook_filename"],
                chapters_json=json.dumps(raw["chapters"], ensure_ascii=False),
                is_featured=raw["is_featured"],
            )
            db.session.add(item)

        if raw["content_type"] == "ebook" and raw["ebook_filename"]:
            pdf_path = os.path.join(ebooks_dir, raw["ebook_filename"])
            if not os.path.exists(pdf_path):
                _generate_ebook_pdf(pdf_path, raw)

    db.session.commit()
