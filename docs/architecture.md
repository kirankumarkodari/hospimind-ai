# Hospimind AI — Phase 0 architecture

**Last updated:** 15 Dec 2026 · **Status:** finalized after interview (working decisions; newer decisions from Kiran override)
**Target:** all Phase 0 screens working on mock data + architecture final by ~22 Dec 2026.

---

## 1. Scope

| # | Screen | App | Design file |
|---|---|---|---|
| 01 | Owner home (AI briefing, 4 tiles, Ask bar) | Mobile | `docs/screens/01_Owner_App_Home.png` |
| 02 | Ask Hospimind (chat, English + Telugu sample) | Mobile (+ Ctrl K panel on web) | `docs/screens/02_Owner_App_Ask_AI.png` |
| 03 | Owner approvals (owner queue, "Approve 3") | Mobile | `docs/screens/03_Owner_App_Approvals.png` |
| 04 | Command dashboard | Web | `docs/screens/04_Command_Dashboard.png` |
| 05 | Beds & patient flow | Web | `docs/screens/05_Beds_Patient_Flow.png` |
| 06 | Revenue & claims | Web | `docs/screens/06_Revenue_Claims.png` |
| 07 | Workforce | Web | `docs/screens/07_Workforce.png` |
| 08 | Approvals centre | Web | `docs/screens/08_Approvals_Centre.png` |
| 09 | Referral CRM | Web | `docs/screens/09_Referral_CRM.png` |

- **Out of Phase 0:** screens 10 (OP token), 11 (after-care), 12 (housekeeping). Their sidebar entries (Housekeeping & ops, OP experience, Patient after-care) show as disabled "Coming soon". The two right-hand phones in `00_Mobile_Screens_Overview.png` (SSHH Care) are out of scope.
- Screen 00 is an overview board, not a screen to build.
- Persona: **Mohan Rao, Group CEO**, all 6 branches. Code is role-ready (permissions + branch scope) so other roles drop in later.
- The app runs on the real date and time, and the sample story moves with it. Tests run at **Tue 8 Dec, 9:12 AM IST**, the moment in the designs. Small simulated "live" ticks.

## 2. Guiding rules

1. **The API contract is the seam.** UI code only calls generated, typed hooks. Mock vs real backend is one environment switch; no screen changes.
2. **One mock world, not per-screen JSON.** A single seeded dataset (branches → units → beds → patients, staff, claims, approvals, referrers). Every number on screen is derived from it, so screens agree (e.g. revenue today ₹62.5 L = sum of branches; 1,243 / 1,326 staff = sum of categories).
3. **Business logic lives in plain TypeScript packages**, never inside screens (formatting, policy checks, permissions).
4. **Microservices only where they earn it** (different language, scaling or failure profile). Business modules stay in one deployable, with hard boundaries.

---

## 3. Frontend architecture

### 3.1 Monorepo (pnpm + Turborepo)

```
hospimind/
  apps/
    web/          Vite + React + TS · React Router · TanStack Query · Tailwind · Recharts
    mobile/       Expo + Expo Router + TS · NativeWind · TanStack Query · EAS dev build
  packages/
    contracts/    openapi.yaml (source of truth) → generated types + TanStack Query hooks (orval); src/http.ts = fetch wrapper
    mock/         seeded mock world, derived selectors, MSW handlers, live-tick simulator, scripted Ask AI
    domain/       pure TS: ₹ lakh/crore formatting, status rules, approval policy checks, permissions (can())
    tokens/       design tokens (colours, type, spacing, radii) as TS
    ui-web/       web components: Card, StatTile, Sparkline, Badge, DataTable, BedTile, AiInsightCard, Button…
    ui-native/    mobile components with the same names and props where possible
  services/       backend (Phase 1+); README stubs only in Phase 0
  docs/           architecture.md, decisions.md, BUILD_PLAN.md, adr/, screens/
```

- The fetch wrapper (base URL, auth token, tenant header, ProblemDetails errors, idempotency key) lives in `packages/contracts/src/http.ts` because the generated code imports it as the orval mutator.
- Tokens are plain values; each app builds its own Tailwind config from them. This avoids coupling web Tailwind (v4) and NativeWind (Tailwind v3) versions.
- Versions are pinned to known-stable majors (see root and package `package.json` files).

### 3.2 Data flow (mock now, real later)

```
Screen → generated hook (useGetBedBoard) → apiFetch (contracts/src/http.ts) ─┬─ mode=mock → MSW handler → mock world
                                                                             └─ mode=live → YARP gateway → services
```

- **Web:** MSW intercepts fetch with a service worker. **Mobile:** a phone has no service worker, so the app passes a mock `fetchImpl` to `configureApi()`. Both call the same plain routes in `handlers.ts`; only the browser loads MSW.
- **Mutations** (approve, decline, accept bed plan, claim fix, send roster fix, send visit plan) change the in-memory world; TanStack Query invalidates; every screen updates. Same flow as with a real backend.
- **Live feel:** Phase 0 uses query refetch + tick simulator (ER waiting, revenue today, last sync). Live mode later: SignalR pushes "changed" events → same query invalidation. Screens use one `useLiveUpdates()` hook either way.
- Switch: `VITE_API_MODE` / `EXPO_PUBLIC_API_MODE` = `mock | live`.

### 3.3 State
- Server state: TanStack Query only.
- UI state (branch filter, period, open panels): URL search params on web; small Zustand store on mobile.

### 3.4 Navigation
- **Web routes:** `/command`, `/beds?branch=kukatpally`, `/revenue?period=month`, `/workforce?branch=all`, `/approvals?type=all`, `/referrals?branch=all`. Top bar: Ask Hospimind (Ctrl K opens a chat panel), Live clock, notifications.
- **Mobile tabs:** Home, Ask AI, Approvals, Me. Home tiles open the relevant tab or a per-branch breakdown sheet.

### 3.5 Ask AI (scripted first)
- Endpoint `POST /ai/ask` returns **structured answer blocks** (`text`, `barList`, `note`, `actions`) plus `followUps[]`. The future LLM service returns the same shape (via tool-calling), so the chat UI won't change.
- Phase 0: mock matches the suggested questions (ICU beds, revenue target in Telugu, who is absent, top unpaid claims) to scripted answers; anything else gets a polite fallback listing what it can answer.
- Stretch: small FastAPI endpoint calling an LLM over the mock world (API key stays server-side).
- Telugu: sample content only (one Telugu question + reply, one Telugu briefing audio clip). UI stays English. Strings kept in one place so i18n can be added.

### 3.6 Mobile native features (Phase 0)
- **Local alert notifications** (expo-notifications): simulated "Nizampet ICU 92% full" alert that deep-links into the app. The user starts it from the Me tab.
- **Voice input on Ask AI:** on-device speech-to-text, then sent as a question. English first; Telugu recognition depends on the phone's speech engine, so test on both platforms. The recording never leaves the phone, which needs Android 13 or later.
- Needs an **EAS development build** (not Expo Go). Biometric unlock and real push deferred to pilot.

### 3.7 Quality bar
- TypeScript strict, ESLint, Prettier.
- Vitest unit tests: domain package (formatters, policy rules), mock world invariants (totals match), key components. The phone app uses Jest (`jest-expo`), because Vitest does not run React Native components.
- GitHub Actions: install → codegen check → typecheck → lint → test → web build.
- Accessibility basics: colour contrast on dark theme, focus states, labels on icon buttons.
- "Illustrative data" badge visible in mock mode.

---

## 4. Backend architecture (designed now, built from Phase 1)

### 4.1 Shape: modular monolith + 2 services + gateway

```
Web / Mobile
     │  HTTPS (OIDC token, tenant)
 YARP Gateway / BFF (.NET) ── auth check, tenant resolution, routing, rate limits
     │
     ├── Core API (.NET 10 LTS, modular monolith)
     │     modules: Identity & Tenancy · Operations (beds, ADT, ER, discharge) · Revenue (billing, claims, leakage)
     │              · Workforce (staff, attendance, rosters) · Approvals (requests, rules, audit) · Referrals · Alerts
     │     SignalR hub (live updates)
     │
     ├── AI Service (Python, FastAPI)
     │     forecasts (beds, ICU, discharges, staffing) · risk scores (claim rejection, referrer drift)
     │     Ask AI agent (LLM tool-calling against Core API read endpoints, never the DB) · briefing text + TTS
     │
     └── Ingestion Worker (.NET worker)
           adapters: Excel/CSV import first → HIS DB views / HL7 v2 ADT / FHIR later · attendance · insurer data
           normalises into canonical events
                 │
     Message broker (MassTransit: RabbitMQ in dev, Azure Service Bus in prod) + outbox pattern
                 │
     PostgreSQL (schema per module) · Blob storage (imports, exports) · Key Vault
```

**Why these splits:**
- AI service: different language and libraries, heavier compute, different release pace.
- Ingestion worker: HIS feeds are slow and unreliable; failures must not take the API down.
- Business modules stay together: one developer, shared transactions, fast to ship.

### 4.2 Module boundary rules (what keeps it extractable)
- Each module owns its Postgres **schema** and its own DbContext. No cross-schema joins or foreign keys.
- Modules talk through public interfaces (in-process) or integration events (broker). Never through each other's tables.
- Architecture tests (NetArchTest) fail the build if a module references another module's internals.
- Vertical slices inside each module (endpoint → handler → data).

### 4.3 Cross-cutting
- **Tenancy:** multi-tenant ready. `tenant_id` on every row and in every token; EF Core global query filter + Postgres row-level security as a second guard. SSHH is tenant #1.
- **Auth:** standard OIDC. Keycloak in Docker for dev; any OIDC provider at pilot. Token claims: tenant, roles, branch scope. Same `can(permission, branch)` rule in backend and frontend.
- **Audit log:** append-only record of every decision (approve, decline, accept plan, send).
- **Real-time:** SignalR (Azure SignalR Service in prod) sends "X changed" events; clients refetch.
- **Observability:** OpenTelemetry traces across gateway → services → broker; structured logs (Serilog); Application Insights in prod.
- **Local dev:** .NET Aspire AppHost runs gateway, core API, worker, the Python service, Postgres, RabbitMQ and Keycloak together.
- **Hosting (pilot):** Azure Central India. Container Apps, PostgreSQL Flexible Server, Blob, Key Vault, Static Web Apps for the web app. Confirm each service is offered in Central India when provisioning.

### 4.4 API conventions (apply to the mock now)
- REST + JSON, camelCase, versioned path `/api/v1`.
- **Money as integer paise**; the client formats to ₹ L / Cr. No floats for money.
- Times in ISO 8601 with IST offset.
- All reads are branch-scoped (`branch=all|<id>`), enforced server-side.
- Errors: ProblemDetails (RFC 9457). Lists: cursor pagination. POST decisions accept an `Idempotency-Key`.
- AI outputs always carry a confidence/score and a reason, and are labelled as suggestions ("AI suggests, people decide").

### 4.5 Phase 0 endpoints
See `packages/contracts/openapi.yaml` (42 paths). Summary:

| Area | Endpoints |
|---|---|
| Me & org | `GET /me`, `GET /branches`, `GET /notifications` |
| Briefing | `GET /briefing` |
| Command | `GET /dashboard/summary`, `GET /dashboard/network-health`, `GET /dashboard/branches`, `GET /forecasts/beds`, `GET /alerts`, `POST /alerts/{id}/actions` |
| Beds | `GET /beds/board`, `GET /beds/plan`, `POST /beds/plan/{id}/accept`, `GET /beds/icu-forecast`, `GET /discharges/likely` |
| Revenue | `GET /revenue/summary`, `GET /revenue/projection`, `GET /revenue/leakage`, `GET /claims/at-risk`, `POST /claims/{id}/actions`, `GET /claims/payer-summary` |
| Workforce | `GET /workforce/summary`, `GET /workforce/staffing-forecast`, `GET /workforce/attendance-by-category`, `GET /workforce/roster-suggestions`, `POST /workforce/roster-suggestions/{id}/send`, `GET /workforce/attention` |
| Approvals | `GET /approvals`, `GET /approvals/summary`, `POST /approvals/{id}/decision`, `POST /approvals/bulk-approve`, `GET /approvals/rules`, `GET /approvals/patterns`, `POST /approvals/patterns/{id}/actions` |
| Referrals | `GET /referrals/summary`, `GET /referrals/top`, `GET /referrals/drift-risk`, `GET /referrals/weekly`, `GET /referrals/visit-plan`, `POST /referrals/visit-plan/{id}/send` |
| AI | `POST /ai/ask` |
| Exports | `POST /exports/{board-pack|mis}` (stub) |

---

## 5. Risks seen in the screens

1. **Workforce "People to talk to"** labels a named employee with "burnout or second job risk". That is a guess about a person (DPDP, HR, reputational risk). Phase 0 shows factual signals only ("3rd absence this month, all Mondays"). Real version: HR/nursing-head role only.
2. **Face scan + geo-fence attendance** is biometric and location data. Only consume present/absent from SSHH's attendance system; never store face data. The connection is one way: Hospimind reads from that system and never writes to it, so leave, overtime and roster changes stay there.
3. **Patient health data on screens** (diagnosis next to bed, "staff parent" on a discount): role-gated in the real system; mock uses fictional people only.
4. **Unbacked AI claims** ("35 AI models live", "Confidence 91%", "denial rate 7.4% → 4.9%"): show an "Illustrative data" badge in the demo.
5. **Referral CRM revenue per doctor** can read as tracking referral payments. Keep the framing on relationships; per-referrer revenue owner-only, or drop that column for the pilot.
6. **Name "Hospimind AI":** check domain, IP India trademark (Classes 9 and 42) and app stores before the pilot.
7. **Timeline:** two apps in ~1 week is tight. Do not change contracts or tokens mid-week.
