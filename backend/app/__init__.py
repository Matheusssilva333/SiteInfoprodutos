from flask import Flask, jsonify
from flask_cors import CORS
from .config import Config
from .models import db
from .routes.auth import auth_bp
from .routes.content import content_bp
from .routes.payments import payments_bp
from .seed import seed_database


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    db.init_app(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(content_bp)
    app.register_blueprint(payments_bp)

    @app.get("/api/health")
    def health():
        return jsonify(
            {
                "status": "ok",
                "site_name": app.config["SITE_NAME"],
                "seller_name": app.config["SELLER_NAME"],
                "trial_days": app.config["TRIAL_DAYS"],
                "mp_sandbox_mode": app.config["MP_SANDBOX_MODE"],
            }
        )

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Recurso não encontrado."}), 404

    @app.errorhandler(500)
    def server_error(_err):
        return jsonify({"error": "Erro interno no servidor."}), 500

    with app.app_context():
        db.create_all()
        if app.config.get("AUTO_SEED", True):
            seed_database(app.config["EBOOKS_DIR"])

    return app
