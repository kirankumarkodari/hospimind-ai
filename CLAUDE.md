# Hospimind AI — guide for Claude Code

## What this is
Hospimind AI is a hospital command center that sits on top of a hospital's existing HIS. It gives owners and managers a live, role-based view across branches, plus suggested actions. First client: Sri Sri Holistic Hospitals (SSHH), 6 branches in Telangana / Andhra Pradesh.

Owner/developer: **Kiran** (lead full-stack engineer: React/Angular, .NET Web API, SQL, FastAPI). He is the only developer. He wants hands-on microservices experience, but only where it doesn't slow delivery.

**Current phase: Phase 0.** Build every in-scope screen as production-grade UI on **mock data**, designed so the real backend plugs in later with minimal UI rework. Target: done by ~22 Dec 2026.

## Read these first
1. `docs/architecture.md`: final frontend and backend architecture (source of truth)
2. `docs/BUILD_PLAN.md`: ordered tasks, status and definition of done
3. `docs/mock-world.md`: every number, name and text on every screen, already checked for consistency
4. `docs/screens/*.png`: the designs. Match them closely. **Ignore screens 10, 11, 12** (and the two "SSHH Care" phones on 00).
5. `docs/decisions.md`: product decisions, risks, open questions
6. `packages/contracts/openapi.yaml`: the API contract

## Golden rules
- **The contract is the seam.** Screens only call hooks generated from `openapi.yaml` (orval → `packages/contracts/src/generated`). Never call `fetch` from a screen. Never import from `packages/mock` in app screen code (only in the app bootstrap that starts MSW).
- **Change the contract first**: edit `openapi.yaml`, run `pnpm codegen`, then update the mock handlers, then the UI. Keep the contract stable once screens use it, and tell Kiran when a contract change is needed.
- **One mock world.** All mock data comes from the seeded world in `packages/mock`; derive totals, never hard-code a total that can be computed. Add Vitest invariants for cross-screen totals.
- **Money is integer paise** end to end. Format only in the UI via `packages/domain` (₹ with Indian grouping, L and Cr).
- **Time comes from a clock abstraction**: the real time in the apps, fixed at Tue 8 Dec 2026, 9:12 AM IST in tests (the moment in the designs). No `new Date()` in screens. Never type a date, weekday or month into mock text: use `packages/mock/src/story.ts`.
- **Business logic in `packages/domain`** (formatters, policy rules, permissions). Screens stay thin.
- **Design tokens from `packages/tokens`** only; no ad-hoc hex colours in components.
- **Role-ready:** check `can(permission, branch)` from `packages/domain` for actions, even though Phase 0 has only the Group CEO.
- **The hospital's attendance system is read only.** Show its data and insights, but never add an action that would have to change it (leave, overtime, rosters). Sending a suggestion to a person is fine.
- **Privacy and copy rules:** fictional people only; no speculative labels about staff (no "burnout or second job risk"); show an "Illustrative data" badge in mock mode; AI outputs always show a score/confidence and a reason, and read as suggestions.
- English UI. Telugu appears only as sample content (one Ask AI exchange, the briefing audio button). Keep UI strings in one place per app so i18n can be added.
- Strict TypeScript, no `any`, no disabled lint rules without a comment saying why.

## Tech stack (pinned majors)
- pnpm 10 workspaces + Turborepo, Node 22, TypeScript 5.9
- `apps/web`: Vite 7, React 19, React Router 7, TanStack Query 5, Tailwind 4, Recharts 2, MSW 2 (browser worker)
- `apps/mobile`: Expo SDK 58 (it decides the React version for the whole repo) + Expo Router, NativeWind 4 (Tailwind 3), TanStack Query 5, expo-notifications, on-device speech-to-text; **EAS development build** (not Expo Go)
- `packages/contracts`: OpenAPI 3.0 + orval 7 (react-query + fetch client, mutator `src/http.ts`)
- Tests: Vitest 3, and Jest (`jest-expo`) in `apps/mobile` only. CI: GitHub Actions.
- Backend is **not built in Phase 0**; `services/` has README stubs only. Its design is in `docs/architecture.md` §4 (.NET 10 modular monolith + Python FastAPI AI service + .NET ingestion worker behind a YARP gateway; PostgreSQL; Azure Central India).

## Commands
```
pnpm install
pnpm codegen          # regenerate types + hooks from openapi.yaml
pnpm dev:web          # web app with MSW mocks
pnpm dev:mobile       # Expo dev server (needs a dev build on the phone)
pnpm --filter @hospimind/mobile preview   # the phone app in a browser, for a quick look only
pnpm typecheck && pnpm lint && pnpm test
```

## Working style for this repo
- Work through `docs/BUILD_PLAN.md` in order; tick items off there as they're done.
- After each screen: run typecheck, lint and tests; compare against its PNG; fix visible gaps before moving on.
- Keep commits small, one task per commit, conventional messages (`feat(web): beds board`).
- **After every code change, explain the implementation in the reply, without being asked.** Kiran wants to understand and control the code, knows React basics and is strong in .NET. Cover:
  - The path of the data or the click through the code: screen → generated hook → API call → mock handler → rule or selector → back to the screen.
  - The main files, with links to the lines that matter, and what each one does.
  - The React, TypeScript or library features used. Explain a new one in a sentence or two, with a .NET comparison where it helps, and a short code snippet where it is clearer than words.
  - Why it was built this way, and what was decided against, when there was a real choice.
  - What the tests check, and how Kiran can see the change working.
  - Match the length to the change: a small fix needs a few lines, a new screen needs the full walk-through.
- Use plain, simple language in UI copy and docs; Kiran may reuse explanations with non-technical hospital management.
- If something in the designs looks inconsistent, follow `docs/mock-world.md` and note it there.
