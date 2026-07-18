#!/usr/bin/env bash
# ============================================================
# 炼狱 (Lianyu) — VPS 一键部署脚本（非 Docker 方案）
#
# 用法（在 VPS 上）:
#   chmod +x scripts/vps-deploy.sh
#   ./scripts/vps-deploy.sh
#
# 前提: Ubuntu 22.04+ / Debian 12+ ，已解析域名到本机 IP
# ============================================================
set -euo pipefail

APP_NAME="lianyu"
APP_DIR="/opt/$APP_NAME"
DOMAIN="${1:-}"  # 可选：第一个参数传域名

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log()  { echo -e "${GREEN}[INFO]${NC}  $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }
err()  { echo -e "${RED}[ERR]${NC}  $*"; exit 1; }

# ---- 检查 root ----
[ "$(id -u)" -eq 0 ] || err "请用 root 运行: sudo bash scripts/vps-deploy.sh"

# ---- 系统更新 & 基础依赖 ----
log "更新系统包…"
apt-get update -qq && apt-get upgrade -y -qq

log "安装 Node.js 20…"
if ! command -v node &>/dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi
log "Node.js $(node -v)"

# ---- 克隆代码 ----
if [ -d "$APP_DIR" ]; then
  log "代码目录已存在，执行 git pull…"
  cd "$APP_DIR"
  git pull origin master
else
  log "克隆代码…"
  git clone https://github.com/Caishuang-ma/lianyu-fangsong.git "$APP_DIR"
  cd "$APP_DIR"
fi

# ---- 配置 .env ----
if [ ! -f ".env" ]; then
  log "创建 .env 文件…"
  cp .env.example .env
  warn "=============================================="
  warn "请编辑 /opt/$APP_NAME/.env 填入真实密钥！"
  warn "  nano /opt/$APP_NAME/.env"
  warn "=============================================="
  warn "完成后按 Enter 继续，或 Ctrl-C 取消…"
  read -r
fi

# 安全权限
chmod 600 .env 2>/dev/null || true
log ".env 已设置权限 600"

# ---- 安装依赖 & 构建 ----
log "安装 npm 依赖…"
npm ci --omit=dev

log "生成 Prisma Client…"
npx prisma generate

log "初始化数据库…"
npx prisma db push

log "构建 Next.js…"
npm run build

# ---- PM2 守护进程 ----
log "安装 PM2…"
npm install -g pm2

log "启动应用…"
pm2 delete "$APP_NAME" 2>/dev/null || true
pm2 start npm --name "$APP_NAME" -- start
pm2 save
pm2 startup systemd -u root --hp /root 2>/dev/null || true

log "PM2 状态:"
pm2 status

# ---- Caddy 反代 + 自动 HTTPS ----
if [ -n "$DOMAIN" ]; then
  log "安装 Caddy…"
  if ! command -v caddy &>/dev/null; then
    apt-get install -y debian-keyring debian-archive-keyring apt-transport-https
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | \
      gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian/deb/any-version/dists/stable/main/binary-amd64/Packages' \
      > /dev/null 2>&1 || true
    echo "deb [signed-by=/usr/share/keyrings/caddy-stable-archive-keyring.gpg] https://dl.cloudsmith.io/public/caddy/stable/deb/deb any-version main" | \
      tee /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -qq
    apt-get install -y caddy
  fi

  log "配置 Caddy 反代 $DOMAIN → localhost:3000…"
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
  log "Caddy 已启动，自动获取 HTTPS 证书"
else
  warn "未提供域名，跳过 Caddy 配置"
  warn "应用运行在 http://$(curl -s ifconfig.me):3000"
  warn "手动配置反代: https://caddyserver.com/docs/quick-starts/reverse-proxy"
fi

# ---- 防火墙 ----
log "配置防火墙…"
ufw allow 22/tcp   2>/dev/null || true
ufw allow 80/tcp   2>/dev/null || true
ufw allow 443/tcp  2>/dev/null || true
ufw --force enable  2>/dev/null || true

# ---- 完成 ----
echo ""
echo "=============================================="
echo -e "  ${GREEN}部署完成！${NC}"
echo "=============================================="
if [ -n "$DOMAIN" ]; then
  echo "  访问地址: https://$DOMAIN"
else
  echo "  访问地址: http://$(curl -s ifconfig.me):3000"
fi
echo "  应用目录: $APP_DIR"
echo "  查看日志: pm2 logs $APP_NAME"
echo "  重启应用: pm2 restart $APP_NAME"
echo ""
echo "  重要: 确保 .env 文件安全"
echo "    ls -la $APP_DIR/.env   # 应该是 -rw------- (600)"
echo "=============================================="
