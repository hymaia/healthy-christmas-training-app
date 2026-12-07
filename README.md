# Healthy Christmas (Pôle Nord Santé)

Mini teleconsultation service for Santa's elves. B2B2C: Santa Claus is the client, elves are the end users.
Asynchronous messaging only (no live chat): message + optional injury photo, statuses unread / read / answered, per-elf history.

## Apps

| App | Path | Stack | Port |
|---|---|---|---|
| API | `apps/api` | .NET 8 / C#, EF Core (InMemory for the training app), seeded on boot | 8080 |
| Web | `apps/web` | React 18 + Vite + TypeScript | 5173 |

The API contract lives in `contracts/openapi.yaml` (API first, source of truth).

## Getting started

```bash
npm install            # root tooling (contract tests)
npm run dev:api        # API on :8080, seed data loaded on boot
npm run dev:web        # web app on :5173
```

Sign in with **PoleNordID** (stubbed): `elf.*` = elf, `dr.*` = doctor (pool in `GET /api/doctors`), `santa.claus` = the B2B client.

## Tests

```bash
npm run test:contract  # API must be running on :8080
```

## Conventions & design

- `AGENTS.md` — conventions the agent must follow
- `docs/design-system.md` + `docs/ds-preview.html` — UI/DS tokens and screens

## Training status

The API is **complete** and works end-to-end (messaging, statuses, doctor pool).
Exercises **add new features as new routes + DB columns** — e.g. `GET /api/workshops` returns 404 until added, and consultations gain a `workshopId` column (the spec is in the exercise slides of the training repo).
