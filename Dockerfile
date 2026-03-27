FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# 安裝系統套件（含 python-ldap 編譯所需 dev headers）
RUN apt-get update && apt-get install -y --no-install-recommends \
        libldap-2.5-0 libsasl2-2 \
        libldap2-dev libsasl2-dev gcc \
        wkhtmltopdf \
    && rm -rf /var/lib/apt/lists/*

# 從官方映像複製 uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

WORKDIR /odoo

# 安裝 Python 套件（psycopg2 用 binary 版，避免需要 libpq-dev）
COPY requirements.txt .
RUN grep -v "^psycopg2" requirements.txt > /tmp/req.txt \
    && echo "psycopg2-binary" >> /tmp/req.txt \
    && uv pip install --system --no-cache -r /tmp/req.txt

# 複製 Odoo 原始碼
COPY . .

# 建立 odoo 使用者
RUN useradd -m -u 1000 odoo \
    && mkdir -p /var/lib/odoo \
    && chown -R odoo:odoo /var/lib/odoo /odoo

USER odoo

EXPOSE 8069

CMD ["python", "odoo-bin", "-c", "/etc/odoo/odoo.conf"]
