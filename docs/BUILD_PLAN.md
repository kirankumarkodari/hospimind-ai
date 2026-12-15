# Phase 0 build plan

Tick items as they're done. Definition of done for every screen: matches its PNG at 1440 px (web) / 390 px (mobile), all numbers come from the mock world, buttons work with live state, no console errors, typecheck + lint + tests pass.

## 0. Already done (15 Dec, in the claude.ai session)
- [x] Monorepo root: pnpm workspace, Turborepo, strict `tsconfig.base.json`, ESLint flat config, Prettier, `.gitignore`
- [x] `packages/tokens`: colours, radii, spacing, typography, chart colours, bed status colours
- [x] `packages/contracts/openapi.yaml` v0.1 (40 paths, 62 schemas)
- [x] `packages/contracts/src/http.ts`: `apiFetch` mutator (base URL, token, tenant header, idempotency key, ProblemDetails → `ApiError`), `configureApi()`
- [x] orval config; `pnpm codegen` ran successfully (output in `src/generated`, **not yet reviewed**)
- [x] Docs: architecture, decisions, mock-world spec, this plan, screens

## 1. Foundation
- [ ] Review generated code: check `apiFetch` return shape matches what orval's fetch client expects (`{ data, status, headers }`); check the `AnswerBlock` union and nullable `BedPlanResponse.plan`. Fix the spec or mutator if needed.
- [ ] `packages/contracts/src/index.ts`: re-export generated hooks, models, `configureApi`, `ApiError`
- [ ] `packages/domain`: `formatInr(paise)` (₹1,45,000), `formatLakhCrore(paise)` (₹62.5 L, ₹4.96 Cr), percent, duration; `clock`; `can(permission, branch)`; approval policy helpers. Vitest tests.
- [ ] `packages/mock`: seeded world (see `docs/mock-world.md`), selectors, MSW handlers for every path, mutations, tick simulator, scripted Ask AI. Vitest invariants (720 beds, 583 occupied, ₹62.5 L, 1,243 / 1,326, approval counts 52 / 37 / 14 / 9).
- [ ] GitHub Actions CI: install → codegen (fail if diff) → typecheck → lint → test → build web
- [ ] ADRs in `docs/adr/` for: two apps in one monorepo; contract-first + MSW; modular monolith + 2 services; PostgreSQL + multi-tenant; OIDC/Keycloak; Azure Central India

## 2. Web app (`apps/web`)
- [ ] Vite + React + Router + TanStack Query + Tailwind (tokens → theme) + MSW worker started only when `VITE_API_MODE=mock`
- [ ] `packages/ui-web`: Card, StatTile (+ Sparkline), Badge/Pill, Button variants, DataTable, ProgressBar, RiskDot, AiInsightCard (orange glow), BedTile, Ring gauge, SectionHeader, Toast
- [ ] App shell: sidebar (6 live entries + 3 disabled "Coming soon"), "Hospimind is watching" card, user footer; top bar with Ask (Ctrl K → chat panel), Live clock, notifications; "Illustrative data" badge
- [ ] 04 Command dashboard
- [ ] 05 Beds & patient flow (branch selector; Accept plan mutation)
- [ ] 08 Approvals centre (type filter chips; approve / decline / approve all that pass)
- [ ] 06 Revenue & claims (claim fix actions)
- [ ] 07 Workforce (send roster fix)
- [ ] 09 Referral CRM (send visit plan)
- [ ] Ask panel on web (same `/ai/ask` blocks renderer as mobile)
- [ ] Export board pack / Download MIS → toast "Queued (demo)"

## 3. Mobile app (`apps/mobile`)
- [ ] Expo + Expo Router + NativeWind (tokens → theme) + TanStack Query; MSW via `msw/native` (fallback: `configureApi({ fetchImpl })` mock transport)
- [ ] `packages/ui-native`: same component names/props as web where possible
- [ ] Tabs: Home, Ask AI, Approvals, Me
- [ ] 01 Home (briefing, Telugu audio button, 4 tiles, Ask bar)
- [ ] 02 Ask AI (blocks renderer, suggested chips, mic button)
- [ ] 03 Owner approvals ("Approve 9", approve / decline)
- [ ] Me (profile, sign-out placeholder, "Illustrative data" note)
- [ ] Local alert notification (Nizampet ICU) deep-linking to the app
- [ ] Voice input on Ask AI (on-device speech-to-text; test English and Telugu on Android and iOS)
- [ ] EAS development build profile (`eas.json`)

## 4. Polish & demo
- [ ] Live ticks (ER waiting, revenue today, last sync) every 30–60 s
- [ ] Empty, loading and error states for every query
- [ ] Accessibility pass (contrast, focus, labels)
- [ ] Deploy web to Azure Static Web Apps (mock mode)
- [ ] Demo script (`docs/demo-script.md`): morning story across mobile → web

## Stretch
- [ ] Live LLM for Ask AI: small FastAPI service in `services/ai` returning the same `AskResponse` blocks
