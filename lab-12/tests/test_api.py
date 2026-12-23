"""Интеграционные тесты по HTTP. Удаляем только созданных тестовых пользователей."""
import json
import sys
import unittest
from http.cookiejar import CookieJar
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import build_opener, HTTPCookieProcessor, Request
from uuid import uuid4

from dotenv import load_dotenv

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.db import ROOT, connect, local_cluster

BASE = sys.argv.pop(1) if len(sys.argv) > 1 and sys.argv[1].startswith("http") else "http://127.0.0.1:5012"
load_dotenv(ROOT / ".env")
local_cluster()


class TasksAPI(unittest.TestCase):
    def call(self, path, method="GET", data=None, code=200):
        raw = data if isinstance(data, bytes) else json.dumps(data).encode() if data is not None else None
        req = Request(BASE + "/api/" + path, data=raw, method=method,
                      headers={"Content-Type":"application/json"})
        try:
            response = self.client.open(req, timeout=10)
        except HTTPError as exc:
            response = exc
        with response:
            content = response.read()
            result = json.loads(content) if content else None
            self.assertEqual(response.status, code, (method, path, result))
            if code >= 400:
                self.assertTrue(result["error"])
            return result

    def register(self):
        self.client = build_opener(HTTPCookieProcessor(CookieJar()))
        self.login = dict(full_name="Тест API", email=f"{uuid4().hex}@example.test", password=uuid4().hex)
        self.addCleanup(self.cleanup_user, self.login["email"])
        return self.call("auth/register", "POST", self.login, 201)

    def cleanup_user(self, email):
        with connect() as db:
            db.execute("DELETE FROM users WHERE email=%s", (email,))

    def setUp(self):
        self.user = self.register()

    def task(self, **fields):
        return self.call("tasks", "POST", {"title":"Задача", **fields}, 201)

    def test_auth(self):
        self.assertNotIn("password_hash", self.user)
        self.assertEqual(self.call("users/me"), self.user)
        self.call("auth/logout", "POST", code=204)
        self.call("tasks", code=401)
        self.call("auth/login","POST",self.login,200)
        self.assertEqual(self.call("users"), [self.user])
        self.call("auth/register","POST",self.login,409)

    def test_validation(self):
        self.call("tasks","POST",b"{",400)
        for obj in [None, [], {"title":" "}, {"title":2}]:
            self.call("tasks","POST",obj if obj is not None else b"null",400)
        for key, val in [("priority","urgent"),("status",1),("due_date","2026-02-30"),
                         ("category_id",True),("title","x"*256)]:
            self.call("tasks","POST",{"title":"A",key:val},400)
        self.call("tasks","POST",{"title":"A","category_id":2147483647},404)
        self.assertEqual(self.call("tasks")["meta"]["total"],0)

    def test_crud(self):
        t = self.task(due_date="2027-02-01",priority="high",description="Описание")
        path = f"tasks/{t['id']}"
        self.assertEqual(self.call(path), t)
        updated = self.call(path,"PUT",{"status":"done","title":"Готово"})
        self.assertEqual(updated["due_date"],"2027-02-01")
        self.assertEqual(updated["status"],"done")
        self.call(path,"PUT",{"title":"  "},400)
        self.assertEqual(self.call(path),updated)
        self.call(path,"DELETE",code=204)
        self.call(path,code=404)

    def test_categories(self):
        cat = self.call("categories","POST",{"name":"Проект"},201)
        path = f"categories/{cat['id']}"
        self.call("categories","POST",{"name":"проект"},409)
        self.call(path,"PUT",{"color":"blue"},400)
        self.call(path,"PUT",{"name":"Практика","color":"#123456"})
        task = self.task(category_id=cat["id"])
        self.assertEqual(task["category"]["name"],"Практика")
        self.assertEqual(self.call("categories")[0]["task_count"],1)
        self.call(path,"DELETE",code=409)
        self.call("tasks/"+str(task["id"]),"PUT",{"category_id":None})
        self.call(path,"DELETE",code=204)

    def test_filters(self):
        cat = self.call("categories","POST",{"name":"A"},201)
        self.task(status="done")
        self.task(status="in_progress",title="Project",priority="high",category_id=cat["id"])
        self.assertEqual(self.call("tasks?q=" + quote("задача"))["meta"]["total"], 1)
        self.assertEqual(self.call("tasks?limit=1&page=2")["meta"],dict(page=2,limit=1,total=2))
        query = f"tasks?category_id={cat['id']}&priority=high&q=project&status=active&due=none"
        self.assertEqual(self.call(query)["data"][0]["title"],"Project")
        self.assertEqual(self.call("tasks?status=done")["meta"]["total"],1)
        self.assertEqual(self.call("stats")["in_progress"],1)

    def test_comments(self):
        tid = self.task()["id"]
        obj = {"task_id":tid,"text":"Тестовый комментарий"}
        c = self.call("comments","POST",obj,201)
        self.assertEqual(self.call(f"comments?task_id={tid}")[0]["text"], obj["text"])
        self.call("comments/"+str(c["id"]),"DELETE",code=204)
        self.assertEqual(self.call(f"tasks/{tid}/comments"),[])
        c = self.call("comments","POST",obj,201)
        self.call(f"tasks/{tid}","DELETE",code=204)
        with connect() as db:
            self.assertIsNone(db.execute("SELECT id FROM comments WHERE id=%s",(c["id"],)).fetchone())

    def test_personal_lists(self):
        cid = self.call("categories","POST",{"name":"A"},201)["id"]
        tid = self.task(category_id=cid)["id"]
        self.register()
        self.assertEqual(self.call("categories"),[])
        self.assertEqual(self.call("tasks")["data"],[])
        self.call(f"tasks/{tid}",code=404)
        self.call("tasks","POST",{"title":"A","category_id":cid},404)
        self.call("comments","POST",{"task_id":tid,"text":"Текст"},404)

    def test_http_errors(self):
        self.assertEqual(self.call("health")["database"],"PostgreSQL")
        for path in ["tasks/a","tasks/0","tasks?limit=101","tasks?status=bad","tasks?page=-1"]:
            self.call(path,code=400)
        self.call("missing", code=404)
        self.call("tasks","PATCH",{},405)


if __name__ == "__main__":
    unittest.main(verbosity=2)
