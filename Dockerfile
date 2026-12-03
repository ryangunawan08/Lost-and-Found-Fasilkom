FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DEBUG=False

# Buat user non-root UID 1000 (wajib di Hugging Face Spaces)
RUN useradd -m -u 1000 user

WORKDIR /app

# Install dependency Python terlebih dahulu agar build cache optimal
COPY --chown=user:user requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Salin seluruh kode proyek dan siapkan folder media & staticfiles
COPY --chown=user:user . .
RUN mkdir -p /app/media /app/staticfiles && \
    chown -R user:user /app

USER user

EXPOSE 8000

CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py collectstatic --noinput && gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2"]