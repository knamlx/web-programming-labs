FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 RITM_DATA=/data
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -u 10001 -M ritm && mkdir /data && chown ritm /data
COPY server.py .
COPY public public
USER ritm
EXPOSE 8000
CMD ["gunicorn","--workers=1","--threads=16","--bind=0.0.0.0:8000","server:app"]
