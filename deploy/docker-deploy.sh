#!/usr/bin/env bash
# ============================================================
# 炼狱 (Lianyu) — Docker Compose 快速部署
#
# 用法（在 VPS 上）:
#   chmod +x deploy/docker-deploy.sh
#   ./deploy/docker-deploy.sh your-domain.com
# ============================================================
set -euo pipefail

DOMAIN="${1:-}"
APP_DIR="/opt/lianyu"
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

log()  { echo -e "${GREEN}[INFO]${NC}  $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }

[ "$(id -u)" -eq 0 ] || { echo -e "${RED}[ERR]${NC} 请用 root 运行"; exit 1; }

# ---- 安装 Docker ----
if ! command -v docker &>/dev/null; then
  log "安装 Docker…"
  curl -fsSL https://get.docker.com | bash
fi

# ---- 克隆代码 ----
if [ -d "$APP_DIR" ]; then
  log "代码已存在，更新…"
  cd "$APP_DIR" && git pull origin master
else
  log "克隆代码…"
  git clone https://github.com/Caishuang-ma/lianyu-fangsong.git "$APP_DIR"
  cd "$APP_DIR"
fi

# ---- 配置 .env ----
if [ ! -f ".env" ]; then
  cp .env.example .env
  warn "=============================================="
  warn "请编辑 $APP_DIR/.env 填入真实密钥！"
  warn "DATABASE_URL 需设为: file:/app/data/dev.db"
  warn "  nano $APP_DIR/.env"
  warn "=============================================="
  warn "完成后按 Enter 继续…"
  read -r
fi
chmod 600 .env

# ---- 启动 ----
log "构建并启动容器…"
docker compose up -d --build

log "容器状态:"
docker compose ps

# ---- Caddy ----
if [ -n "$DOMAIN" ]; then
  log "安装 Caddy…"
  if ! command -v caddy &>/dev/null; then
    apt-get update -qq
    apt-get install -y debian-keyring debian-archive-keyring apt-transport-https
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    echo "deb [signed-by=/usr/share/keyrings/caddy-stable-archive-keyring.gpg] https://dl.cloudsmith.io/public/caddy/stable/deb/deb any-version main" | tee /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -qq && apt-get install -y caddy
  fi

  cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
    reverse_proxy localhost:3000
    encode gzip zstd
    header {
        X-Frame-Options "SAMEORIGIN"
        X-Content-Type-Options "nosniff"
        -Server
    }
}
CADDY
  systemctl reload caddy
  log "HTTPS 已配置: https://$DOMAIN"
else
  warn "未提供域名，跳过 HTTPS 配置"
  warn "应用运行在 http://$(curl -s ifconfig.me):3000"
fi

ufw allow 22/tcp 2>/dev/null || true
ufw allow 80/tcp 2>/dev/null || true
ufw allow 443/tcp 2>/dev/null || true
ufw --force enable 2>/dev/null || true

echo ""
echo "=============================================="
echo -e "  ${GREEN}部署完成！${NC}"
if [ -n "$DOMAIN" ]; then
  echo "  https://$DOMAIN"
fi
echo "  查看日志: docker compose logs -f"
echo "=============================================="
