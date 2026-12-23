"""Изолированные проверки с временной SQLite, без запросов к рабочему VPS."""
import os
import sys
import tempfile
import unittest
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from uuid import uuid4

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
folder = tempfile.TemporaryDirectory()
os.environ.update(RITM_DATA=folder.name, RITM_PATH="/", RITM_HTTPS="0")
from server import app, watchers, wait_lock


class SyncTest(unittest.TestCase):
    def setUp(self):
        self.a = app.test_client()
        self.b = app.test_client()
        self.data = dict(login=uuid4().hex, password=uuid4().hex)
        self.owner = self.a.post("/api/register", json=self.data).json["id"]
        self.item = dict(type="entry", id=str(uuid4()), name="Прогулка",
                         steps=1234, day="2026-12-23", minutes=12, kcal=42)

    def sync(self, client, *items, cursor=0):
        return client.post("/api/sync", json=dict(owner=self.owner, events=items, cursor=cursor))

    def test_retries(self):
        self.sync(self.a, self.item)
        r = self.sync(self.a, self.item)
        self.assertEqual(r.json["events"], [self.item])
        self.assertEqual(self.sync(self.a, cursor=r.json["cursor"]).json["events"], [])

    def test_live_update(self):
        self.b.post("/api/login", json=self.data)
        with ThreadPoolExecutor(max_workers=1) as pool:
            response = pool.submit(self.b.post, "/api/sync", json=dict(owner=self.owner, wait=True))
            deadline = time.monotonic() + 2
            while time.monotonic() < deadline:
                with wait_lock:
                    if self.owner in watchers:
                        break
                time.sleep(0.01)
            else:
                self.fail("Ожидание изменений не началось")
            self.sync(self.a, self.item)
            self.assertEqual(response.result(timeout=2).json["events"], [self.item])
        self.assertNotIn(self.owner, watchers)

    def test_validation_and_rollback(self):
        invalid = dict(self.item, id=str(uuid4()), steps=-1)
        self.assertEqual(self.sync(self.a, self.item, invalid).status_code, 400)
        self.assertEqual(self.sync(self.a).json["events"], [])

    def test_separate_accounts(self):
        self.sync(self.a, self.item)
        self.b.post("/api/register", json=dict(self.data, login=uuid4().hex))
        self.assertEqual(self.sync(self.b).status_code, 401)

    def test_new_device(self):
        self.sync(self.a, self.item)
        self.b.post("/api/login", json=self.data)
        self.assertEqual(self.sync(self.b).json["events"], [self.item])
        self.b.post("/api/logout", json={})
        self.assertEqual(self.sync(self.b).status_code, 401)
        self.assertEqual(self.sync(self.a).status_code, 200)

    def test_goal_favorites(self):
        fav = dict(type="fav", index=1, value=True, id=str(uuid4()))
        goal = dict(type="goal", goal=8500, id=str(uuid4()))
        self.sync(self.a, fav, goal)
        self.b.post("/api/login", json=self.data)
        self.assertEqual(self.sync(self.b).json["events"], [fav, goal])


if __name__ == "__main__":
    unittest.main(verbosity=2)
