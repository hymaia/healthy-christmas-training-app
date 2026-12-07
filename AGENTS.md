# AGENTS.md — Healthy Christmas (Pôle Nord Santé)

## Layout
- `contracts/openapi.yaml` — API contract, source of truth (API first)
- `apps/api` — .NET 8 API (minimal APIs, EF Core)
- `apps/web` — React + Vite + TypeScript web app

## Build / run / test
```bash
npm run dev:api        # :8080
npm run dev:web        # :5173
npm run test:contract  # needs the API running
```

## Conventions
- `Priority` is the enum `LOW | NORMAL | URGENT` from the contract. The legacy `Severity` integer column (0/1/2) is for old reports only — never use it in new code.
- Doctor availability is the timestamp `Doctor.NextAvailableAt`; wait-time labels ("under 10 min"…) are computed for display, never stored.
- Messages are stored newest-first.
- Health data: never log or commit message bodies, photos or patient identifiers. Traceability required for medical decisions.
- New features are added as new routes, contract first.
