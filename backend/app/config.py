import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()


class Config:
    SITE_NAME = "Info Power Nexus"
    SELLER_NAME = "Matheus de Souza"
    TRIAL_DAYS = int(os.getenv("TRIAL_DAYS", "30"))

    SECRET_KEY = os.getenv("SECRET_KEY", "ipn-dev-secret-change-in-production-matheus-de-souza")
    JWT_EXPIRATION_HOURS = int(os.getenv("JWT_EXPIRATION_HOURS", "24"))

    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{os.path.join(os.path.dirname(os.path.dirname(__file__)), 'info_power_nexus.db')}",
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:4200").rstrip("/")
    BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:5000").rstrip("/")

    # Mercado Pago configuration
    MP_ACCESS_TOKEN = os.getenv("MP_ACCESS_TOKEN", "").strip()
    MP_PUBLIC_KEY = os.getenv("MP_PUBLIC_KEY", "").strip()
    MP_WEBHOOK_SECRET = os.getenv("MP_WEBHOOK_SECRET", "").strip()
    # Explicit flag enabling sandbox simulation endpoint for local/E2E testing
    # Automatically active if no real MP_ACCESS_TOKEN is provided
    MP_SANDBOX_MODE = os.getenv(
        "MP_SANDBOX_MODE",
        "true" if not os.getenv("MP_ACCESS_TOKEN", "").strip() else "false",
    ).lower() in ("1", "true", "yes")

    CORS_ORIGINS = [
        o.strip()
        for o in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:4200,http://127.0.0.1:4200",
        ).split(",")
        if o.strip()
    ]

    EBOOKS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static_ebooks")

    JWT_LIFETIME = timedelta(hours=JWT_EXPIRATION_HOURS)


PLANS = {
    "mensal": {
        "code": "mensal",
        "name": "Plano Mensal Nexus",
        "price": 49.90,
        "duration_days": 30,
        "billing_label": "por mês",
        "badge": "Flexível",
        "features": [
            "Acesso total a todos os Ebooks em PDF",
            "Acesso completo às Videoaulas em HD",
            "Certificado de conclusão assinado por Matheus de Souza",
            "Atualizações mensais de conteúdo",
        ],
    },
    "trimestral": {
        "code": "trimestral",
        "name": "Plano Trimestral Power",
        "price": 119.90,
        "duration_days": 90,
        "billing_label": "a cada 3 meses",
        "badge": "Mais Popular",
        "savings": "Economize 20%",
        "features": [
            "Tudo do Plano Mensal Nexus",
            "Acesso prioritário a novas séries de videoaulas",
            "Templates e códigos-fonte para download",
            "Suporte direto da comunidade Info Power Nexus",
        ],
    },
    "anual": {
        "code": "anual",
        "name": "Plano Anual Soberano",
        "price": 399.90,
        "duration_days": 365,
        "billing_label": "por ano",
        "badge": "Melhor Valor",
        "savings": "Economize 33%",
        "features": [
            "Tudo do Plano Trimestral Power",
            "12 meses sem interrupção de acesso",
            "Bônus exclusivos de Matheus de Souza",
            "Garantia de preço travado por 1 ano",
        ],
    },
}
