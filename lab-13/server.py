"""Ритм. Сервер синхронизации и раздача PWA за обратным прокси."""
import json
import os
import re
import secrets
import sqlite3
import time
from threading import BoundedSemaphore, Event, Lock
from datetime import date
from pathlib import Path
from contextlib import closing

from flask import Flask, request, jsonify, abort
from werkzeug.exceptions import HTTPException
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__, static_folder="public", static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = 128 * 1024
app.json.ensure_ascii = False
DATA = Path(os.getenv("RITM_DATA", "instance"))
DATA.mkdir(exist_ok=True, parents=True)
COOKIE_PATH = os.getenv("RITM_PATH", "/")
COOKIE = "ritm_sid"
PAGES = "https://knamlx.github.io"
MONTH = 60 * 60 * 24 * 30
# Ожидание не должно занимать все потоки Gunicorn. При большой нагрузке
# клиент получает обычный ответ и проверяет обновления по таймеру.
wait_slots = BoundedSemaphore(10)
wait_lock = Lock()
watchers = {}


def session_token():
    if request.headers.get("Origin") == PAGES:
        return request.headers.get("X-Ritm-Session")
    return request.cookies.get(COOKIE)


def connect():
    db = sqlite3.connect(DATA / "ritm.sqlite3", timeout=6)
    db.execute("PRAGMA foreign_keys=ON")
    db.row_factory = sqlite3.Row
    return db


with closing(connect()) as db:
    db.executescript("""
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users(
      id TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions(
      token TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events(
      seq INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL REFERENCES users(id),
      event_id TEXT NOT NULL, payload TEXT NOT NULL, UNIQUE(owner, event_id)
    );
    CREATE INDEX IF NOT EXISTS by_owner ON events(owner, seq);
    """)


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.after_request
def headers(response):
    if request.path.startswith("/api/") and request.headers.get("Origin") == PAGES:
        response.headers["Access-Control-Allow-Origin"] = PAGES
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-Ritm-Session"
        response.headers["Access-Control-Max-Age"] = "3600"
        response.vary.add("Origin")
    response.headers["Cache-Control"] = "no-store" if request.path.startswith("/api/") else "no-cache"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
        "object-src 'none'; frame-ancestors 'none'; base-uri 'self'")
    return response


@app.errorhandler(HTTPException)
def errors(exc):
    return jsonify(error=exc.description), exc.code


@app.errorhandler(sqlite3.Error)
def database_error(exc):
    app.logger.error("SQLite: %s", type(exc).__name__)
    return jsonify(error="Хранилище временно недоступно"), 503


def body():
    obj = request.get_json(silent=True)
    if not isinstance(obj, dict):
        abort(400, "Нужен объект JSON")
    return obj


@app.get("/api/health")
def health():
    with closing(connect()) as db:
        db.execute("SELECT seq FROM events LIMIT 1")
    return {"status": "ok", "app": "ritm"}


@app.post("/api/<any(login,register):action>")
def auth(action):
    obj = body()
    login, password = obj.get("login"), obj.get("password")
    if not isinstance(login, str) or not re.fullmatch(r"[a-zA-Zа-яА-ЯёЁ0-9_.-]{3,36}", login):
        abort(400, "Логин от 3 до 36 символов без пробелов")
    if not isinstance(password, str) or not 8 <= len(password) <= 128 or not password.strip():
        abort(400, "Пароль от 8 до 128 символов")
    login = login.lower()
    with closing(connect()) as db, db:
        if action == "register":
            uid = secrets.token_hex(16)
            try:
                db.execute("INSERT INTO users VALUES(?,?,?)",
                           (uid, login, generate_password_hash(password)))
            except sqlite3.IntegrityError:
                abort(409, "Логин занят. Войдите или выберите другой.")
        else:
            row = db.execute("SELECT * FROM users WHERE login=?", (login,)).fetchone()
            if not row or not check_password_hash(row["password_hash"], password):
                abort(401, "Проверьте логин и пароль")
            uid = row["id"]
        token = secrets.token_urlsafe(32)
        db.execute("DELETE FROM sessions WHERE expires<=? OR token=?",
                   (time.time(), session_token()))
        db.execute("INSERT INTO sessions VALUES(?,?,?)", (token, uid, int(time.time()) + MONTH))
    if request.headers.get("Origin") == PAGES:
        return jsonify(id=uid, login=login, session=token)
    response = jsonify(id=uid, login=login)
    response.set_cookie(COOKIE, token, max_age=MONTH, httponly=True, samesite="Strict",
                        secure=os.getenv("RITM_HTTPS") == "1", path=COOKIE_PATH)
    return response


@app.post("/api/logout")
def logout():
    body()
    with closing(connect()) as db, db:
        db.execute("DELETE FROM sessions WHERE token=?", (session_token(),))
    response = jsonify(ok=True)
    response.delete_cookie(COOKIE, path=COOKIE_PATH)
    return response


def validate(event):
    def require(ok):
        if not ok:
            abort(400, "Некорректная запись дневника")

    def integer(key, low, high):
        v = event.get(key)
        require(type(v) is int and low <= v <= high)

    def identifier(value):
        require(isinstance(value, str) and re.fullmatch("[0-9a-f-]{36}", value))

    require(isinstance(event, dict) and len(json.dumps(event)) <= 1500)
    identifier(event.get("id"))
    kind = event.get("type")
    if kind == "entry":
        try:
            require(date.fromisoformat(event["day"]).isoformat() == event["day"])
        except (TypeError, KeyError, ValueError):
            abort(400, "Некорректная дата")
        require(isinstance(event.get("name"), str) and 0 < len(event["name"].strip()) <= 80)
        integer("steps", 0, 200000)
        integer("minutes", 0, 1440)
        integer("kcal", 0, 50000)
        require(event["minutes"] + event["steps"] + event["kcal"] > 0)
    elif kind == "delete":
        identifier(event.get("target"))
    elif kind == "goal":
        integer("goal", 100, 100000)
    elif kind == "fav":
        integer("index", 0, 3)
        require(type(event.get("value")) is bool)
    else:
        abort(400, "Неизвестное действие")


def exchange(owner, cursor, pending):
    with closing(connect()) as db, db:
        user = db.execute("SELECT owner FROM sessions WHERE token=? AND expires>?",
                          (session_token(), time.time())).fetchone()
        if not user or user["owner"] != owner:
            abort(401, "Войдите в свой аккаунт")
        for event in pending:
            validate(event)
            db.execute("""INSERT INTO events(owner,event_id,payload) VALUES(?,?,?)
                          ON CONFLICT(owner,event_id) DO NOTHING""",
                       (owner, event["id"], json.dumps(event, ensure_ascii=False)))
        rows = db.execute("""SELECT seq,payload FROM events WHERE owner=? AND seq>?
                             ORDER BY seq LIMIT 500""", (owner, cursor)).fetchall()
    # Только после фиксации изменений в SQLite.
    if pending:
        with wait_lock:
            for listener in watchers.get(owner, ()):
                listener.set()
    return dict(cursor=rows[-1]["seq"] if rows else cursor, more=len(rows) == 500,
                events=[json.loads(row["payload"]) for row in rows])


@app.post("/api/sync")
def sync():
    obj = body()
    owner = obj.get("owner")
    cursor = obj.get("cursor", 0)
    pending = obj.get("events", [])
    if (type(cursor) is not int or not 0 <= cursor < 2**53
            or not isinstance(pending, list) or len(pending) > 100):
        abort(400, "Некорректный пакет")
    if not isinstance(owner, str):
        abort(401, "Войдите в свой аккаунт")
    if pending or obj.get("wait") is not True:
        return exchange(owner, cursor, pending)
    if not wait_slots.acquire(blocking=False):
        return dict(**exchange(owner, cursor, []), retry_ms=2000)

    # Подписываемся до чтения, чтобы не пропустить запись между SELECT и wait.
    listener = Event()
    with wait_lock:
        watchers.setdefault(owner, set()).add(listener)
    try:
        result = exchange(owner, cursor, [])
        if result["events"]:
            return result
        listener.wait(15)  # Соединение с SQLite уже закрыто.
        return exchange(owner, cursor, [])
    finally:
        with wait_lock:
            watchers[owner].remove(listener)
            if not watchers[owner]:
                del watchers[owner]
        wait_slots.release()


if __name__ == "__main__":
    app.run("127.0.0.1", int(os.getenv("PORT", "5013")))
