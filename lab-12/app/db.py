import os
import socket
import subprocess
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

ROOT = Path(__file__).resolve().parents[1]


def local_cluster():
    """Подключаемся к общему учебному кластеру работ 11 и 12."""
    data = ROOT.parent / "tmp/labs9-12/pgdata"
    if (os.getenv("DB_HOST") not in ("localhost", "127.0.0.1")
            or os.getenv("DB_PORT") != "55439" or not (data / "PG_VERSION").exists()):
        return
    pid = data / "postmaster.pid"
    if pid.exists() and subprocess.run(["pg_ctl", "-D", data, "status"],
                                       stdout=subprocess.DEVNULL).returncode == 0:
        port = pid.read_bytes().splitlines()[3].decode("ascii")
    else:
        port = "55439"
        with socket.socket() as probe:
            try:
                probe.bind(("127.0.0.1", int(port)))
            except OSError:
                port = "15439"
        subprocess.run(["pg_ctl", "-D", data, "-l", data.parent / "postgres.log",
                        "-o", f"-h 127.0.0.1 -p {port}", "-w", "start"], check=True)
    os.environ["DB_PORT"] = port


def connect():
    return psycopg.connect(host=os.environ["DB_HOST"], port=int(os.environ["DB_PORT"]),
                           dbname=os.environ["DB_NAME"], user=os.environ["DB_USER"],
                           password=os.getenv("DB_PASSWORD", ""), connect_timeout=3,
                           row_factory=dict_row)
