# ONE WORLD MATRIX — Render + Neon Public Beta

## Purpose

This package is a public-beta deployment path for ONE WORLD MATRIX. It preserves the V11 + 285 catalog and adds deployment metadata only; it does not claim production readiness.

## Architecture

GitHub private repository → Render Free Web Service → Neon PostgreSQL.

Render supplies the public HTTPS endpoint. Neon supplies the external PostgreSQL database.

## Required Render environment variables

- `NODE_ENV=production`
- `DATABASE_DRIVER=postgres`
- `DATABASE_URL=<Neon pooled/direct PostgreSQL connection string with SSL>`

Do not commit `.env`, `.env.production`, or real credentials.

## Deploy

1. Create a private GitHub repository.
2. Upload this source tree without `.env` or `.env.production`.
3. In Render, create a new Blueprint/Web Service from the repository and use `render.yaml`.
4. Set the secret `DATABASE_URL` in Render from the Neon connection string.
5. Deploy and verify `/api/health`.

## Beta acceptance gate

The deployment can be called PUBLIC BETA only after all of the following are observed from the deployed service:

- public HTTPS endpoint returns HTTP 200 from `/api/health`
- service catalog reports exactly 285 services
- database connectivity is confirmed by the runtime
- no secret file is present in the repository

This does not certify production durability, backups, SLA, or permanent uptime.
