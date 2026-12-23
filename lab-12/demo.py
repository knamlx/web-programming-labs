"""Запуск показа на этом компьютере. Существующий сервер не останавливаем."""
import json
import os
import subprocess
import sys
import webbrowser
from threading import Thread
from urllib.error import URLError
from urllib.request import urlopen

from werkzeug.serving import make_server

from app.db import local_cluster
from run import app


def main():
    local_cluster()
    port = int(os.getenv("PORT", "5012"))
    url = f"http://127.0.0.1:{port}"
    server = None
    try:
        response = urlopen(url + "/api/health", timeout=4)
    except URLError:
        server = make_server("127.0.0.1", port, app, threaded=True)
        Thread(target=server.serve_forever, daemon=True).start()
        response = urlopen(url + "/api/health", timeout=4)
    with response:
        if json.load(response).get("backend") != "Flask":
            raise RuntimeError("На этом порту работает другое приложение.")
    check = "--check" in sys.argv
    print("TaskManager", url, flush=True)
    if not check:
        webbrowser.open(url)
    env = dict(os.environ, PGCLIENTENCODING="UTF8", PGPASSWORD=os.getenv("DB_PASSWORD", ""),
               PGOPTIONS="-c default_transaction_read_only=on")
    args = ["psql", "-X", "-w", "-h", env["DB_HOST"], "-p", env["DB_PORT"],
            "-d", env["DB_NAME"], "-U", env["DB_USER"], "-P", "pager=off"]
    try:
        subprocess.run(args + ["-v", "ON_ERROR_STOP=1", "-f", "sql/demo.sql"], env=env, check=True)
        if not check:
            subprocess.run(args, env=env, check=True)
    finally:
        if server:
            server.shutdown()


if __name__ == "__main__":
    main()
