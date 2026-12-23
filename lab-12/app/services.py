import re
from datetime import date
from flask import g, request

STATES = ("new", "in_progress", "done")
PRIORITIES = ("low", "medium", "high")
TASK = """
    SELECT t.*, CASE WHEN c.id IS NOT NULL THEN
        json_build_object('id',c.id,'name',c.name,'color',c.color) END AS category,
        (SELECT count(*) FROM comments WHERE task_id=t.id) AS comment_count
    FROM tasks t LEFT JOIN categories c ON c.id=t.category_id
"""


class ApiError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def body():
    data = request.get_json()
    if not isinstance(data, dict):
        raise ApiError("Нужен объект JSON.")
    return data


def field(data, key, limit=255, required=True):
    value = data.get(key, "")
    if not isinstance(value, str) or len(value) > limit or "\0" in value:
        raise ApiError(f"Проверьте поле {key}. Максимум {limit} символов.")
    if required and not value.strip():
        raise ApiError(f"Заполните поле {key}.")
    return value.strip()


def positive(value, limit=2147483647):
    if isinstance(value, str) and re.fullmatch("[0-9]{1,10}", value):
        value = int(value)
    if type(value) is not int or not 1 <= value <= limit:
        raise ApiError(f"Ожидается целое число от 1 до {limit}.")
    return value


def choice(value, allowed):
    if value not in allowed:
        raise ApiError("Ожидается одно из значений " + ", ".join(allowed))
    return value


def one(sql, params):
    row = g.db.execute(sql, params).fetchone()
    if not row:
        raise ApiError("Запись не найдена.", 404)
    return row


def get_task(task_id):
    return one(TASK + " WHERE t.id=%s AND t.user_id=%s", (positive(task_id), g.uid))


def task_fields(data):
    cid = data.get("category_id")
    if cid is not None:
        if type(cid) is not int:
            raise ApiError("category_id должен быть числом.")
        one("SELECT id FROM categories WHERE id=%s AND user_id=%s FOR KEY SHARE",
            (positive(cid), g.uid))
    due = data.get("due_date")
    if due is not None:
        try:
            if not isinstance(due, str) or date.fromisoformat(due).isoformat() != due:
                raise ValueError
        except ValueError:
            raise ApiError("Укажите дату в формате ГГГГ-ММ-ДД.") from None
    return (field(data, "title"), field(data, "description", 5000, False),
            choice(data.get("status", "new"), STATES),
            choice(data.get("priority", "medium"), PRIORITIES), due, cid)


def list_tasks(args):
    page = positive(args.get("page", 1), 1000000)
    limit = positive(args.get("limit", 20), 100)
    where, values = ["t.user_id=%s"], [g.uid]
    if "category_id" in args:
        where.append("t.category_id=%s")
        values.append(positive(args["category_id"]))
    if args.get("status") == "active":
        where.append("t.status <> 'done'")
    elif "status" in args:
        where.append("t.status=%s")
        values.append(choice(args["status"], STATES))
    if "priority" in args:
        where.append("t.priority=%s")
        values.append(choice(args["priority"], PRIORITIES))
    if "q" in args:
        where.append("strpos(lower((t.title || ' ' || t.description) COLLATE \"und-x-icu\"),lower(%s::text COLLATE \"und-x-icu\"))>0")
        values.append(field(args, "q", 255, False))
    if "due" in args:
        where.append({"today": "t.due_date=current_date",
                      "overdue": "t.due_date<current_date AND t.status<>'done'",
                      "week": "t.due_date BETWEEN current_date AND current_date+6",
                      "none": "t.due_date IS NULL"}[
                          choice(args["due"], ("today", "overdue", "week", "none"))])
    clause = " WHERE " + " AND ".join(where)
    count = one("SELECT count(*) AS n FROM tasks t" + clause, values)["n"]
    rows = g.db.execute(TASK + clause + " ORDER BY t.due_date NULLS LAST,t.id LIMIT %s OFFSET %s",
                        [*values, limit, (page - 1) * limit]).fetchall()
    return {"data": rows, "meta": {"total": count, "page": page, "limit": limit}}
