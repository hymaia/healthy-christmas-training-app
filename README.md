# Healthy Christmas (Pôle Nord Santé)

Teleconsultation scheduling for Santa's elves. B2B2C: Santa Claus is the client, elves are the end users.
Doctors publish free slots; elves book a video appointment, then join the call at the booked time. Doctors run their schedule and mark appointments done.

## Apps

| App | Path | Stack | Port |
|---|---|---|---|
| API | `apps/api` | .NET 8 / C#, EF Core (InMemory), seeded on boot | 8080 |
| Web | `apps/web` | React 18 + Vite + TypeScript | 5173 |

The API contract lives in `contracts/openapi.yaml` (API first, source of truth).

## Getting started

```bash
npm install            # root tooling (contract tests)
npm run dev:api        # API on :8080, seed data loaded on boot
npm run dev:web        # web app on :5173
```

Sign in with **PoleNordID** (stubbed): `elf.*` = elf, `dr.*` = doctor (`dr.holly`, `dr.noel`, `dr.eve`, `dr.gabriel`), `santa.claus` = the B2B client.

The seed data is relative to the moment the API starts: restart the API to get fresh slots.

## Tests

```bash
npm run test:contract  # API must be running on :8080
```

## Conventions & design

- `AGENTS.md` — conventions the agent must follow
- `docs/design-system.md` + `docs/ds-preview.html` — UI/DS tokens and screens
