# Conventions

- **API first**: `contracts/openapi.yaml` is the source of truth. Implement against the contract, not against current behavior.
- .NET 8, minimal APIs, EF Core. React 18 + Vite + TypeScript on the web side.
- `Priority` is an enum (`LOW | NORMAL | URGENT`) in the contract. The legacy `Severity` integer column (0/1/2) exists only for old reports — do not use it for new code.
- Availability is a **timestamp** (`Doctor.NextAvailableAt`). Wait-time labels ("under 10 min"…) are computed for display — never stored.
- Health data: never log or commit message bodies, photos or patient identifiers. Traceability required for medical decisions.
- New features are added as **new routes**, contract first (`contracts/openapi.yaml`).
- Tests: `npm run test:contract` against a running API.
