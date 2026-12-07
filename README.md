# Manalo WinFab

Manalo WinFab is a window fabrication system for Manalo Glass And Aluminum Trading in Puerto Princesa. It will manage materials, frame types, customers and projects for the shop.

This repository is currently a scaffold. No business features are implemented yet.

## Repository layout

```
manalo-winfab/
  frontend/   Solid.js PWA (Vite, TypeScript, Tailwind CSS, DaisyUI)
  backend/    FastAPI API (SQLAlchemy, Alembic, SQLite)
  docs/       Project context and decision log
  logo.png    Source logo used to generate the PWA icons
```

## Requirements

- Node.js 22.12 or newer, with pnpm
- uv (it installs Python 3.12 automatically if needed)

## Backend

```sh
cd backend
cp .env.example .env    # optional, defaults work for local development
uv sync
uv run fastapi dev      # http://localhost:8000, docs at /docs
```

Other commands:

```sh
uv run pytest                                   # run tests
uv run ruff check . && uv run ruff format .     # lint and format
uv run alembic revision --autogenerate -m "msg" # create a migration
uv run alembic upgrade head                     # apply migrations
```

Health check: `GET /api/health`.

## Frontend

```sh
cd frontend
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # type check and production build into dist/
pnpm preview    # serve the production build
```

In development, requests to `/api` are proxied to the backend at `http://localhost:8000`, so run both sides together.

### Logo and PWA icons

The PWA icons (192, 512, maskable, apple touch icon and favicon) are generated from `logo.png` at the repository root. After replacing the logo, run:

```sh
cd frontend
pnpm icons
```

## Stack

| Area | Tools |
| --- | --- |
| Frontend | Solid.js 2, @solidjs/router, Vite, TypeScript, Tailwind CSS v4, DaisyUI v5, vite-plugin-pwa |
| Backend | FastAPI, Python 3.12, SQLAlchemy 2, Alembic, pydantic-settings, SQLite |
| Tooling | pnpm, uv, ruff, pytest |
