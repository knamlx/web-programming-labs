from pathlib import Path
from dotenv import load_dotenv
from app.db import connect
root=Path(__file__).resolve().parent
load_dotenv(root/'.env')
with connect() as db:
    for name in ('schema','seed'): db.execute((root/'sql'/f'{name}.sql').read_text(encoding='utf-8'))
print('Таблицы и начальные данные готовы.')
