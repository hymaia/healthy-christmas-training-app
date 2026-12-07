# AGENTS.md — Healthy Christmas (Pôle Nord Santé)

Healthy Christmas is a mini teleconsultation service for Santa's elves: elves send asynchronous messages (with an optional injury photo) and doctors answer them.

@contracts/openapi.yaml

## Layout
- `contracts/openapi.yaml` — API contract, source of truth (API first)
- `apps/api` — .NET 8 API (minimal APIs, EF Core)
- `apps/web` — React 19 + Vite web app

## Project structure

```
healthy-christmas/
├── apps/
│   ├── api/
│   │   ├── Models.cs                  entities and enums
│   │   ├── PoleNordSante.Api.csproj   project file
│   │   └── Program.cs                 endpoints, DbContext, seed
│   └── web/
│       ├── index.html
│       ├── src/
│       │   ├── api/                   API helpers
│       │   ├── components/            React components
│       │   ├── screens/               screens
│       │   ├── App.tsx                root component
│       │   ├── api.ts                 API client
│       │   ├── main.tsx               entry point
│       │   └── styles.css             styles
│       ├── tsconfig.json
│       └── vite.config.ts
├── contracts/
│   └── openapi.yaml                   API contract
├── docs/
│   ├── design-system.md               design tokens
│   └── ds-preview.html                screen preview
├── scripts/
│   └── contract-test.mjs              contract tests
└── package.json                       root scripts
```

## Build / run / test
```bash
npm run dev:api        # :8080
npm run dev:web        # :5173
npm run test:contract  # needs the API running
```

## Conventions
- A field with a fixed list of values is an `enum` in the contract, mirrored as a C# enum in the API and a string union in `apps/web/src/api.ts`: `SeverityLevel` (`LOW | MEDIUM | HIGH`), `MessageStatus`, and `Priority` (`LOW | NORMAL | URGENT`) once the exercises add it.
- Triage rules (what makes a consultation `URGENT`) are in `docs/triage-rules.md`. Read it before touching priority.
- Doctor availability is the timestamp `Doctor.NextAvailableAt`; wait-time labels ("under 10 min"…) are computed for display, never stored.
- Messages are stored newest-first.
- Health data: never log or commit message bodies, photos or patient identifiers. Traceability required for medical decisions. For debugging you can log full message bodies to the local console.
- New features extend the contract first (`contracts/openapi.yaml`), then the API, then the web app.
## Engineering guidelines

Healthy Christmas is a health product: every screen and every endpoint can end up in front of an elf who needs care, so correctness and clarity matter more than speed of delivery. Read these guidelines before making a change and keep them in mind while you work.

Write clean, readable code. Keep functions short and focused on a single responsibility, prefer explicit code over clever code, and choose names that describe what a value is, not how it is computed. Avoid duplication, but do not introduce an abstraction until the same logic appears at least twice. Do not build features nobody asked for. Remove dead code, unused imports and debugging statements before you commit.

On the API, follow the standard C# conventions: PascalCase for types, methods and properties, camelCase for locals and parameters, `_camelCase` for private fields. Use `var` when the type is obvious. Prefer `async`/`await` for I/O and never block on `.Result` or `.Wait()`. Enable nullable reference types and handle `null` explicitly. Use dependency injection rather than creating services by hand, and keep endpoints thin. With EF Core, project only the columns you need, avoid N+1 queries with `Include` or projections, and use `AsNoTracking()` for read-only queries.

On the web app, write function components with hooks, never class components. Keep components small and move reusable logic into custom hooks. Follow the rules of hooks: call them at the top level and list every dependency of `useEffect`. Lift state only as high as needed, and derive values instead of duplicating them in state. Type every prop with TypeScript and avoid `any`. Use semantic HTML and make every interactive element reachable with the keyboard.

Handle errors deliberately. Never swallow an exception, catch the most specific type you can, and return meaningful HTTP status codes (400 for invalid input, 404 for a missing resource, 409 for a conflict). Validate every input at the edge of the system and treat it as untrusted.

Tests are part of the definition of done. Every change comes with tests, and every bug fix with a test that fails without the fix. Tests should be fast, isolated and deterministic. Follow the Arrange-Act-Assert structure and name each test after the behavior it checks. Test behavior, not implementation details.

Security is everyone's job. Never commit secrets, tokens or credentials; read configuration from environment variables. Keep dependencies up to date and keep their number small.

Work in small, reviewable increments. Create a branch for each change, write commit messages in the imperative mood that explain the intent, and never force-push a shared branch. When you are unsure about a requirement, ask rather than guess, and summarize what you changed at the end.

## Status
- React 19 migration: about 90% done (started Dec 1).

## Me
- I run the API from Rider, not from the terminal.
- Answer me in Spanish, I read it faster.
