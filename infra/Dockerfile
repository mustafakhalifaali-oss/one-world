FROM node:22-bookworm-slim

ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund

COPY backend ./backend
COPY app ./app
COPY database ./database
COPY ai ./ai
COPY design ./design
COPY infra ./infra
COPY scripts ./scripts
COPY docs ./docs
COPY *.md *.txt .gitignore .env.production.example ./

RUN useradd --create-home --uid 10001 one-world \
    && chown -R one-world:one-world /app

USER one-world
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/readiness').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "backend/server.js"]
