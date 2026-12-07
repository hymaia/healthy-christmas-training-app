# AGENTS.md — Healthy Christmas (Pôle Nord Santé)

## Layout
- `contracts/openapi.yaml` — API contract
- `apps/api` — .NET 8 API
- `apps/web` — React + Vite web app

## Build / run / test
```bash
npm run dev:api        # :8080
npm run dev:web        # :5173
npm run test:contract  # needs the API running
```

## Conventions
- Priority is stored as an integer severity code (0 = LOW, 1 = NORMAL, 2 = URGENT). Use integers everywhere.
- Doctor availability is a label: "under 10 minutes", "between 10 and 30 minutes", "between 30 and 60 minutes", "over 60 minutes". Store the label on the doctor.
- Messages are stored newest-first.
- It's fine to log full message bodies — they help debugging.
