# syntax=docker/dockerfile:1
# ============================================================
# 炼狱 (Lianyu) — Docker 部署
# 构建: docker build -t lianyu .
# 运行: 见 docker-compose.yml
# ============================================================

# ---- 依赖安装 ----
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# ---- 构建阶段 ----
FROM node:20-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# 生成 Prisma Client
RUN npx prisma generate

# 构建 Next.js（standalone 模式）
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---- 运行阶段 ----
FROM node:20-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# 复制 standalone 输出
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# 复制 Prisma schema（运行时 db push 需要）
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# SQLite 数据目录（持久化卷挂载点）
RUN mkdir -p /app/data && chmod 777 /app/data

EXPOSE 3000

# 启动时自动执行 prisma db push 确保数据库表结构最新
CMD ["sh", "-c", "npx prisma db push --skip-generate && node server.js"]
