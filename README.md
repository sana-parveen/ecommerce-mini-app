# E-commerce Catalog

Product catalog with session-based auth, search, category filtering, and infinite scroll. Built with Next.js, NestJS, and PostgreSQL.

## Quick start

```bash
cp .env.example .env
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000).

## Test accounts

| Email | Password |
|---|---|
| `demo@example.com` | `Demo1234!` |
| `admin@example.com` | `Admin1234!` |

## Local development

Requires Node 20+ and PostgreSQL 16.

```bash
cp .env.example .env
npm install
npm run migration:run --workspace=apps/api
npm run seed --workspace=apps/api
npm run dev:api
npm run dev:web
```

## Features

- Email/password login with HTTP-only session cookies
- Per-IP and per-account login rate limiting
- Sessions expire after 1 hour of inactivity (no authenticated requests)
- Auth-gated catalog (~3,000 products across 15 categories)
- Case-insensitive search on name and description
- Category filter and configurable page size (5–50)
- Cursor-based pagination with infinite scroll
- Sponsored placements at list positions 5, 10, 20, 40, 80, 160, … (browse view only; hidden during search)

## Session inactivity

A session stays valid while the client keeps making authenticated requests. If an hour passes without any, the server deletes the session and returns `401`.

## Architecture

See [docs/architecture.mmd](docs/architecture.mmd).

```
apps/api   NestJS API
apps/web   Next.js frontend
```

## API

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/login` | No | Sign in |
| POST | `/auth/logout` | No | Sign out |
| GET | `/auth/me` | Yes | Current user |
| GET | `/categories` | Yes | Category list |
| GET | `/products` | Yes | Product feed (`limit`, `cursor`, `offset`, `category`, `search`) |

## Tests

```bash
npm run test --workspace=apps/api
```
