import os
import psycopg
from psycopg.rows import dict_row
def connect():
    return psycopg.connect(host=os.getenv('DB_HOST','127.0.0.1'),port=int(os.getenv('DB_PORT','5432')),dbname=os.environ['DB_NAME'],user=os.environ['DB_USER'],password=os.getenv('DB_PASSWORD',''),connect_timeout=3,row_factory=dict_row)
