# AutoSDLC

An Autonomous AI Software Engineering Platform that runs a 9-agent analysis pipeline (architect → coder → complexity → test_gen → vision → security → patcher → reviewer → deployer) against a codebase and produces a full analysis report with architecture diagrams, security findings, complexity metrics, test coverage, WCAG accessibility scores, and downloadable deployment artifacts.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/autosdlc run dev` — run the frontend (port 19655)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — express-session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS v4, shadcn/ui, Recharts, Mermaid.js, Wouter (routing), TanStack Query
- API: Express 5 + pino logger
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec) → `lib/api-spec`, `lib/api-client-react`, `lib/api-zod`
- Build: esbuild (CJS bundle for server), Vite (frontend)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/sessions.ts` — Drizzle ORM schema (sessions, agent_states, findings, reports)
- `artifacts/autosdlc/src/pages/` — home.tsx, sessions.tsx, session-dashboard.tsx, session-report.tsx
- `artifacts/api-server/src/routes/` — sessions.ts, upload.ts, reports.ts, findings.ts, ws.ts
- `lib/api-client-react/src/index.ts` — re-exports all generated hooks + schemas (use this, not deep paths)

## Architecture decisions

- **Contract-first API**: OpenAPI spec → Orval codegen → React Query hooks + Zod validators. Never hand-write fetch calls.
- **SSE for real-time**: Backend uses Server-Sent Events at `/api/ws/:sessionId` (not true WebSockets) due to proxy limitations. Frontend currently uses WebSocket which falls back gracefully; could be migrated to EventSource.
- **Enums in DB**: `session_status`, `agent_name`, `agent_status`, `finding_severity` are Postgres pgEnum types enforced at DB level.
- **Proxy routing**: All traffic goes through the shared reverse proxy at port 80. API is at `/api`, frontend at `/`. Do not call service ports directly.
- **No deep imports**: Always import from `@workspace/api-client-react` (top-level), never from its `src/generated/` subpaths — Vite's package exports block them.

## Product

- **New Scan**: Submit a Git URL or upload a ZIP archive to kick off the 9-agent pipeline
- **History**: Dashboard showing all past sessions with live status badges and progress bars, plus aggregate stats (total scans, active, findings, critical count)
- **Session Dashboard**: Real-time per-agent status board showing 5 pipeline phases with progress indicator and "View Report" CTA
- **Analysis Report**: Tabbed full report with Mermaid architecture diagram, tech spec markdown, complexity hotspots, test suite results, security findings table (filterable by severity), deployment YAML artifacts (downloadable), and WCAG accessibility audit

## User preferences

_Populate as you build._

## Gotchas

- **Always run codegen before typecheck** if you change `openapi.yaml`: `pnpm --filter @workspace/api-spec run codegen`
- **Never import from deep paths** in `@workspace/api-client-react` — use the package root only
- **Do not run `pnpm dev` at workspace root** — use workflow restart or the individual filter commands
- The seeded sessions are `seed-session-001` (complete + report), `seed-session-002` (running), `seed-session-003` (error)

## Pointers

- See `.local/skills/pnpm-workspace/references/openapi.md` for OpenAPI/codegen conventions
- See `.local/skills/pnpm-workspace/references/server.md` for Express route patterns and logging
- See `.local/skills/pnpm-workspace/references/db.md` for Drizzle schema and migration workflow
