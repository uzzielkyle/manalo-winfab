# Manalo WinFab System: frontend prototype

Demo prototype of the window fabrication system for Manalo Glass And Aluminum Trading. It is the start of the real frontend: the UI, types and calculation logic are meant to stay, and only the data layer gets replaced when the backend is ready.

**All data is sample data.** Deductions, prices and sizes are placeholders until the client provides real values. Screens with placeholder values show a "Sample values" badge, and every screen and printed quotation carries a "Prototype" watermark.

## Setup

Requires Node.js 22.12 or newer and pnpm.

```sh
cd frontend
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # type check + production build into dist/
pnpm preview    # serve the production build
```

## Demo accounts

These are shown on the login screen. They are mock accounts that are checked in the browser only. There is no real authentication yet.

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Staff | `staff` | `staff123` |

The Admin/Staff switch in the header changes the role without logging out (demo only). Staff cannot open Materials, Frame types or Layouts, or edit business info.

## Reset demo data

Go to **Settings > Demo data > Reset demo data**. This restores the sample customers, project, materials, frame types and layout. Data lives in the browser's localStorage, so each browser or device has its own copy. Clearing site data also resets it.

## Where things are

```
src/
  types/        One file per future database table (materials, frame_types, frame_cuts,
                frame_accessories, layouts, customers, projects, project_windows, users, app_settings)
  api/          Service layer. The ONLY place screens get data from.
    http.ts     Mock transport: localStorage tables + artificial latency
  mock/seed.ts  Sample data (all values are placeholders)
  lib/calc/     Pure TypeScript calculations, no UI imports:
                units, cut lengths, glass sizes, layouts (transoms/mullions),
                first-fit decreasing bar packing, guillotine glass sheet packing,
                purchase list, pricing
  stores/       Session (login, role switch) and per-browser preferences
  components/   Shell, UI parts, drawings (SVG elevations, bar diagrams), result tabs, quotation
  pages/        One folder per screen
```

All measurements are stored in mm. They are converted only for display and input, using the unit chosen in Settings (mm, cm, inches, feet).

## Replacing the mock layer with the real API

Screens call functions such as `customersApi.list()` or `projectsApi.update(id, input)` from `src/api/*.ts`. They never touch localStorage. To connect the FastAPI backend:

1. Replace the function bodies in `src/api/*.ts` with `fetch("/api/...")` calls that return the same types. Each module has a comment naming its future endpoint (for example `/api/customers` and `/api/projects`, with windows nested in the payload).
2. Replace `src/api/auth.ts` with real login and session calls.
3. Delete `src/api/http.ts`, `src/api/demo.ts`, `src/mock/` and the demo role switcher (`RoleSwitcher` in `components/shell/HeaderBar.tsx`).

In development, Vite already proxies `/api` to `http://localhost:8000`. The calculation code in `src/lib/calc/` has no UI dependencies, so it can be mirrored in Python if the backend needs to compute quotes.

## Deploying to Vercel

1. Import the repository in Vercel.
2. Set **Root Directory** to `frontend`. `vercel.json` sets the Vite build, the `dist` output and the SPA rewrite, so deep links such as `/projects/pr-1` work.
3. No environment variables or secrets are needed. The demo logins are the mock accounts above.

Vercel's Hobby plan is free for personal, non-commercial use. A commercial deployment, or a custom domain, may cost money. Check current pricing before promising "free" hosting to the client.

## Known limits of the prototype

- Pricing is a placeholder: window price = material cost, then markup %, labor and discount lines per project. This needs confirmation from the client.
- Cut length formula: `(width or height) / divisor - deduction`. This needs checking against the client's sample jobs.
- Unit tests for `lib/calc` are not written yet (Vitest is planned).
- Fonts: Archivo and Archivo Narrow, bundled through `@fontsource` (no external font requests).
