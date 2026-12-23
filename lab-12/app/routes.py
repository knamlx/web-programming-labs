import re
from functools import wraps

from flask import Blueprint, current_app, g, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from .db import connect
from .services import ApiError, body, field, get_task, list_tasks, one, positive, task_fields

api = Blueprint("api", __name__, url_prefix="/api")
PROFILE = "id,full_name,email,role,is_active,created_at"


def protected(handler):
    @wraps(handler)
    def wrapped(*args, **kwargs):
        g.uid = session.get("uid")
        if not g.uid:
            raise ApiError("Войдите в систему.", 401)
        with connect() as g.db:
            g.user = g.db.execute(
                f"SELECT {PROFILE} FROM users WHERE id=%s AND is_active", (g.uid,)).fetchone()
            if not g.user:
                session.clear()
                raise ApiError("Войдите в систему.", 401)
            return handler(*args, **kwargs)
    return wrapped


@api.get("/health")
def health():
    with connect() as db:
        db.execute("SELECT 1 FROM tasks LIMIT 1")
    return dict(status="ok", backend="Flask", database="PostgreSQL",
                demo=current_app.config["DEMO_MODE"], signed_in="uid" in session)


@api.post("/auth/register")
@api.post("/auth/login")
@api.post("/auth/demo")
def authenticate():
    action = request.path.rsplit("/", 1)[1]
    with connect() as db:
        if action == "demo":
            if not current_app.config["DEMO_MODE"]:
                raise ApiError("Демонстрация отключена.", 403)
            user = db.execute(f"SELECT {PROFILE} FROM users WHERE email=%s AND is_active",
                              ("demo@example.test",)).fetchone()
        else:
            data = body()
            email = field(data, "email").lower()
            password = data.get("password")
            if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
                raise ApiError("Проверьте адрес электронной почты.")
            if not isinstance(password, str) or not 8 <= len(password) <= 128 or not password.strip():
                raise ApiError("Пароль должен содержать от 8 до 128 символов.")
            if action == "register":
                if email == "demo@example.test":
                    raise ApiError("Этот адрес зарезервирован.", 409)
                user = db.execute(f"""INSERT INTO users(full_name,email,password_hash)
                    VALUES (%s,%s,%s) RETURNING {PROFILE}""",
                    (field(data, "full_name"), email, generate_password_hash(password))).fetchone()
            else:
                user = db.execute(f"SELECT {PROFILE},password_hash FROM users WHERE email=%s AND is_active",
                                  (email,)).fetchone()
                if user and not check_password_hash(user.pop("password_hash"), password):
                    user = None
        if not user:
            raise ApiError("Проверьте почту и пароль.", 401)
    session.clear()
    session["uid"] = user["id"]
    return user, 201 if action == "register" else 200


@api.post("/auth/logout")
def logout():
    session.clear()
    return "", 204


@api.get("/users/me")
@protected
def me():
    return g.user


@api.get("/users")
@protected
def users():
    if g.user["role"] == "admin":
        return jsonify(g.db.execute(f"SELECT {PROFILE} FROM users ORDER BY id").fetchall())
    return jsonify([g.user])


@api.get("/stats")
@protected
def stats():
    return one("""SELECT count(*) AS total, count(*) FILTER(WHERE status='done') AS done,
        count(*) FILTER(WHERE status='new') AS new,
        count(*) FILTER(WHERE status='in_progress') AS in_progress,
        count(*) FILTER(WHERE due_date<current_date AND status<>'done') AS overdue
        FROM tasks WHERE user_id=%s""", (g.uid,))


@api.get("/tasks")
@protected
def tasks():
    return list_tasks(request.args)


@api.get("/tasks/<tid>")
@protected
def detail(tid):
    return get_task(tid)


@api.post("/tasks")
@api.put("/tasks/<tid>")
@protected
def save_task(tid=None):
    data = body()
    if tid is None:
        row = one("""INSERT INTO tasks(title,description,status,priority,due_date,category_id,user_id)
                     VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING id""", (*task_fields(data), g.uid))
        return get_task(row["id"]), 201
    current = one("SELECT * FROM tasks WHERE id=%s AND user_id=%s FOR UPDATE",
                  (positive(tid), g.uid))
    if not data.keys() & {"title","description","status","priority","due_date","category_id"}:
        raise ApiError("Не указаны поля задачи.")
    if current["due_date"]:
        current["due_date"] = current["due_date"].isoformat()
    g.db.execute("""UPDATE tasks SET title=%s,description=%s,status=%s,priority=%s,
                    due_date=%s,category_id=%s,updated_at=now() WHERE id=%s AND user_id=%s""",
                 (*task_fields(current | data), current["id"], g.uid))
    return get_task(tid)


@api.delete("/tasks/<tid>")
@protected
def remove_task(tid):
    one("DELETE FROM tasks WHERE id=%s AND user_id=%s RETURNING id", (positive(tid), g.uid))
    return "", 204


@api.get("/categories")
@protected
def categories():
    return jsonify(g.db.execute("""SELECT c.*,count(t.id) AS task_count FROM categories c
        LEFT JOIN tasks t ON c.id=t.category_id WHERE c.user_id=%s GROUP BY c.id ORDER BY c.id""",
        (g.uid,)).fetchall())


@api.post("/categories")
@api.put("/categories/<cid>")
@protected
def save_category(cid=None):
    data = body()
    if cid is not None:
        data = one("SELECT * FROM categories WHERE id=%s AND user_id=%s FOR UPDATE",
                   (positive(cid), g.uid)) | data
    color = data.get("color", "#2563eb")
    if not isinstance(color, str) or not re.fullmatch("#[0-9a-fA-F]{6}", color):
        raise ApiError("Цвет должен иметь формат #RRGGBB.")
    values = (field(data, "name"), color, g.uid)
    if cid is None:
        return one("INSERT INTO categories(name,color,user_id) VALUES (%s,%s,%s) RETURNING *",
                   values), 201
    return one("UPDATE categories SET name=%s,color=%s WHERE user_id=%s AND id=%s RETURNING *",
               (*values, positive(cid)))


@api.delete("/categories/<cid>")
@protected
def remove_category(cid):
    if g.db.execute("SELECT 1 FROM tasks WHERE category_id=%s AND user_id=%s LIMIT 1",
                    (positive(cid), g.uid)).fetchone():
        raise ApiError("Сначала перенесите задачи в другую категорию.", 409)
    one("DELETE FROM categories WHERE id=%s AND user_id=%s RETURNING id", (positive(cid), g.uid))
    return "", 204


@api.get("/comments")
@api.get("/tasks/<tid>/comments")
@protected
def comments(tid=None):
    task = get_task(tid or request.args.get("task_id"))
    return jsonify(g.db.execute("""SELECT c.*,u.full_name FROM comments c
        JOIN users u ON u.id=c.user_id WHERE task_id=%s ORDER BY c.id""", (task["id"],)).fetchall())


@api.post("/comments")
@protected
def add_comment():
    data = body()
    if type(data.get("task_id")) is not int:
        raise ApiError("Укажите числовой task_id.")
    task = get_task(data["task_id"])
    return one("INSERT INTO comments(task_id,user_id,text) VALUES (%s,%s,%s) RETURNING *",
               (task["id"], g.uid, field(data, "text", 3000))), 201


@api.delete("/comments/<cid>")
@protected
def remove_comment(cid):
    one("DELETE FROM comments WHERE id=%s AND user_id=%s RETURNING id", (positive(cid), g.uid))
    return "", 204
