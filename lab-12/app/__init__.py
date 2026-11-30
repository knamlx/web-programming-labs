from pathlib import Path
from flask import Flask,jsonify
from dotenv import load_dotenv
from werkzeug.exceptions import HTTPException
import psycopg
from .services import ApiError
from .routes import api
def create_app():
    root=Path(__file__).resolve().parents[1]
    load_dotenv(root/'.env')
    app=Flask(__name__,static_folder=str(root/'public'),static_url_path='/static')
    app.config['MAX_CONTENT_LENGTH']=32768
    app.json.ensure_ascii=False
    app.register_blueprint(api)
    @app.get('/')
    def index(): return app.send_static_file('index.html')
    @app.errorhandler(ApiError)
    def api_error(error): return jsonify(error=str(error)),error.status
    @app.errorhandler(psycopg.IntegrityError)
    def integrity(error): return jsonify(error='Нарушены ограничения данных.'),400
    @app.errorhandler(HTTPException)
    def http_error(error):
        messages={400:'Некорректный JSON или запрос.',404:'Маршрут не найден.',405:'Метод не поддерживается.',413:'Слишком большой запрос.',415:'Требуется Content-Type: application/json.'}
        return jsonify(error=messages.get(error.code,'Ошибка HTTP-запроса.')),error.code
    @app.errorhandler(Exception)
    def internal(error):
        app.logger.error('Ошибка обработки запроса: %s',type(error).__name__)
        return jsonify(error='Не удалось обработать запрос. Проверьте подключение к базе данных.'),500
    return app
