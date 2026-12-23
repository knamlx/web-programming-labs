import os
import secrets
from datetime import date

import psycopg
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask.json.provider import DefaultJSONProvider
from werkzeug.exceptions import HTTPException

from .db import ROOT
from .services import ApiError
from .routes import api


class ISOJSON(DefaultJSONProvider):
    ensure_ascii = False

    @staticmethod
    def default(value):
        if isinstance(value, date):
            return value.isoformat()
        return DefaultJSONProvider.default(value)


def create_app():
    load_dotenv(ROOT / ".env")
    app = Flask(__name__, static_folder=str(ROOT / "public"), static_url_path="/static")
    app.json = ISOJSON(app)
    app.config.update(MAX_CONTENT_LENGTH=32768, SESSION_COOKIE_SAMESITE="Lax",
                      SECRET_KEY=os.getenv("SECRET_KEY") or secrets.token_hex(32),
                      DEMO_MODE=os.getenv("DEMO_MODE") == "1")
    app.register_blueprint(api)

    @app.get("/")
    def index():
        return app.send_static_file("index.html")

    @app.errorhandler(ApiError)
    def api_error(error):
        return jsonify(error=str(error)), error.status

    @app.errorhandler(psycopg.IntegrityError)
    def integrity(error):
        if isinstance(error, psycopg.errors.UniqueViolation):
            return jsonify(error="Такая запись уже существует."), 409
        if isinstance(error, psycopg.errors.ForeignKeyViolation):
            return jsonify(error="Запись связана с другими данными."), 409
        return jsonify(error="Нарушены ограничения данных."), 400

    @app.errorhandler(psycopg.OperationalError)
    def unavailable(error):
        return jsonify(error="База данных недоступна."), 503

    @app.errorhandler(HTTPException)
    def http_error(error):
        messages = {400: "Некорректный JSON.", 404: "Маршрут не найден.",
                    405: "Метод не поддерживается.", 413: "Слишком большой запрос.",
                    415: "Ожидается application/json."}
        return jsonify(error=messages.get(error.code, "Ошибка запроса.")), error.code

    @app.errorhandler(Exception)
    def internal(error):
        app.logger.error("Ошибка обработки запроса: %s", type(error).__name__)
        return jsonify(error="Внутренняя ошибка сервера."), 500

    return app
