# Phase 0 build plan

Tick items as they're done. Definition of done for every screen: matches its PNG at 1440 px (web) / 390 px (mobile), all numbers come from the mock world, buttons work with live state, no console errors, typecheck + lint + tests pass.

## 0. Already done (15 Dec, in the claude.ai session)
- [x] Monorepo root: pnpm workspace, Turborepo, strict `tsconfig.base.json`, ESLint flat config, Prettier, `.gitignore`
- [x] `packages/tokens`: colours, radii, spacing, typography, chart colours, bed status colours
- [x] `packages/contracts/openapi.yaml` v0.1 (40 paths, 62 schemas)
- [x] `packages/contracts/src/http.ts`: `apiFetch` mutator (base URL, token, tenant header, idempotency key, ProblemDetails → `ApiError`), `configureApi()`
- [x] orval config; `pnpm codegen` ran successfully (output in `src/generated`, **not yet reviewed**)
- [x] Docs: architecture, decisions, mock-world spec, this plan, screens

## 1. Foundation (done 15 Dec)
- [x] Reviewed the generated code. Hooks now return the response body, and every failure is an `ApiError`. `BedPlanResponse.plan` is always present. Contract is v0.2.0 (42 paths) with action endpoints for alerts and approval patterns.
- [x] `packages/contracts/src/index.ts`: re-exports hooks, models, `configureApi`, `ApiError`
- [x] `packages/domain`: money, count, percent, duration and KPI formatters; `clock`; `createCan` → `can(permission, branch)`; approval policy and status rules
- [x] `packages/mock`: seeded world, selectors, handlers for every path, mutations, ticks, scripted Ask AI, and tests for totals and for every reply against the contract
- [x] GitHub Actions CI (first run happens on the first push)
- [x] ADRs in `docs/adr/`

Notes for the screens:
- Start mocks with `startMockApi(onTick)` from `@hospimind/mock/browser`. It also starts the small live changes every 45 seconds. The phone uses `createMockFetch` and `startTicks` instead (`apps/mobile/src/apiMode.ts`).
- Both apps run on the real date and time (Kiran, 16 Dec). Open screens refresh every minute.
- After any mutation or tick, invalidate all queries: one action changes several screens. On web, `queryClient.ts` does this for every mutation.
- Buttons with no behaviour yet show a "Coming soon (demo)" toast: Assign a bed, Edit (bed plan), Plan field visits. "See orders" has the action target `comingSoon`.
- The Telugu briefing clip (0:48) does not exist yet. The mock points to `/audio/briefing-te.mp3`.

## Sessions
One fresh Claude Code session per row, working on the `main` branch. Each ends with a local commit, a technical walk-through of the code in plain words (what it covers is in `CLAUDE.md`, "Working style") and Kiran's check, before the next one starts. New to the tools? Read [frontend-guide.md](frontend-guide.md).

| Session | Work |
|---|---|
| 1 | Web app setup, app shell, and the Occupancy tile on the Command dashboard, explained step by step |
| 2 | Rest of the Command dashboard |
| 3 | Beds & patient flow |
| 4 | Approvals centre |
| 5 | Revenue & claims |
| 6 | Workforce |
| 7 | Referral CRM |
| 8 | Ask panel on web, export buttons |
| 8b | Web polish: live numbers, loading on demand, error page, accessibility, empty and failed states |
| 9 | Mobile setup and Home |
| 10 | Mobile Ask AI |
| 11 | Mobile approvals, Me, alert notification |
| 12 | Mobile polish, deployment, demo script |

## 2. Web app (`apps/web`)
- [x] Vite + React + Router + TanStack Query + Tailwind (tokens → theme) + MSW worker started only when `VITE_API_MODE=mock`
- [ ] `packages/ui-web`: Card, StatTile (+ Sparkline), Badge/Pill, Button variants, DataTable, ProgressBar, RiskDot, AiInsightCard (orange glow), BedTile, Ring gauge, SectionHeader, Toast
  - Still to do, when a screen first needs it: AiInsightCard (for now `Card variant="ai"`).
- [x] App shell: sidebar (6 live entries + 3 disabled "Coming soon"), "Hospimind is watching" card, user footer; top bar with Ask (Ctrl K → chat panel), Live clock, notifications; "Illustrative data" badge
- [x] 04 Command dashboard
  - The branch filter changes the tiles, forecast and alerts. The briefing, network map and table always show the whole group.
  - The tiles' small trend lines have the same shape for every branch, because the mock has one set of trend values.
- [x] 05 Beds & patient flow (branch selector; Accept plan mutation)
  - Opens on the pilot branch when the address names no branch. One branch at a time, so no "All branches".
  - Shows every ward of the branch, not only the four in the design, so the beds on screen add up to the total.
  - The plan shows a confidence score, which the design does not have (Kiran, 16 Dec). Contract v0.3.0 adds `BedPlan.confidencePct`.
  - `BranchSelect` and `KpiRow` in `apps/web/src/shell` are shared with Command. Use them for the next screens.
- [x] 08 Approvals centre (type filter chips; approve / decline / approve all that pass)
  - Shows the first 7 requests, as in the design. "Show all" opens the rest.
  - The chips filter only the list. "Approve all that pass" always covers every type, because the API has no type filter for it. It asks for confirmation first (Kiran, 16 Dec), with `ConfirmDialog` from `packages/ui-web`.
  - No leave or overtime requests (Kiran, 16 Dec): they belong to the hospital's attendance system, which Hospimind reads but cannot update. The counts are lower than in the design; see `mock-world.md`. Contract v0.7.0 has only discounts, purchases and refunds.
  - The briefing counts only the owner's 8 requests, so a decision on any other request does not change it.
  - The pattern card shows a confidence score, which the design does not have. Contract v0.5.0 adds `Insight.confidencePct`.
  - "Approval rules" jumps to the Rules in force card. There is no screen for editing rules.
- [x] 06 Revenue & claims (claim fix actions)
  - Fixing a claim takes two steps: the fix ("Attach summary"), then the same button becomes "Submit", which asks for confirmation (Kiran, 16 Dec). A submitted claim stays in the list, marked "Submitted".
  - Shows the first 6 claims, as in the design. "Show all" opens all 12.
  - The period list (Today, Last 7 days, This month) changes only the top tiles, mainly Billed and ARPOB. The projection is always the whole month.
  - Contract v0.8.0 adds `ClaimRisk.branchId`, for the permission check, and a low and high value for each day of the projection, for the shaded band.
  - In the leakage card only "Discounts above pattern" shows a confidence score, which the design does not have (Kiran, 16 Dec). The other items are counted from billing, not judged by AI. Contract v0.9.0 adds the optional `LeakageItem.confidencePct`.
  - Shared pieces for the next screens: `Select` in `packages/ui-web`; `ExportButton` and `ShowAllFooter` in `apps/web/src/shell`; chart parts in `apps/web/src/charts`.
- [x] 07 Workforce (send roster fix)
  - Shows attendance data but never changes it. The design's "Open roster" and roster "Edit" buttons are left out. "Send to nursing head" stays, because it only messages a person. After sending, the gaps stay on screen, because the roster has not changed.
  - The branch list filters every card. For "All branches" the staffing forecast shows the branch with the most gaps (Kukatpally), as in the design.
  - The roster fix shows its confidence score, which the design does not have. Contract v0.10.0 adds `RosterSuggestion.branchId`, for the permission check.
  - "People to talk to" has no AI badge, unlike the design (Kiran, 16 Dec): the notes are facts from records, and the badge next to a named person would look like a judgement.
  - An attendance bar turns orange below 90% (`attendanceTone` in `packages/domain`).
  - `AiEyebrow` in `packages/ui-web` is the small orange line on AI suggestion cards. Use it for the visit plan.
- [x] 09 Referral CRM (send visit plan)
  - The branch list filters every card. Contract v0.11.0 adds the branch filter to the visit plan, and `VisitPlan.branchIds`: the plan shows only for the branches on its route, and sending it needs access to all of them.
  - The visit plan shows its confidence score, which the design does not have. In the drift card the ring is the score and the note is the reason.
  - Each weekly bar has its number written on it, which the design does not have.
  - The Revenue column in "Top referrers" shows only with the `revenue.view` permission for the chosen branch (Kiran, 16 Dec). The Group CEO has it, so nothing changes in the demo.
  - "Plan field visits" shows "Coming soon (demo)".
  - Shared pieces: `RingGauge` in `packages/ui-web`; `useBranchFilter` in `apps/web/src/shell`, also used by Command and Workforce. An unknown branch in the address now shows the whole group on all three.
- [x] Ask panel on web (the same `/ai/ask` blocks as mobile)
  - Opens from the Ask bar or Ctrl K. The conversation stays while you move between screens; reloading the page clears it.
  - The ICU answer shows a confidence score, which the design does not have. Contract v0.12.0 adds the optional `AskResponse.confidencePct`, for predictions only. The revenue answer shows its reason and likely range instead.
  - An answer can only open a screen. It never changes data itself.
  - An action that only reads passes `meta: { readOnly: true }`, so it does not refresh every screen.
  - For the live LLM (stretch): send `conversationId`, so a follow-up such as "and Kadapa?" makes sense.
- [x] Export board pack / Download MIS → toast "Queued (demo)" (built with Command and Revenue)

## 3. Mobile app (`apps/mobile`)
- Orange buttons use dark text (`text-ink-inverse`), as on web (Kiran, 16 Dec). The designs show white, which is too faint on orange.
- [x] Expo SDK 58 + Expo Router + NativeWind (tokens → theme) + TanStack Query, with the mock passed to `configureApi({ fetchImpl })`
  - The phone never loads MSW, because MSW needs features that only browsers have (it crashed on the first run, 17 Dec). The routes in `handlers.ts` are plain code, and only `browser.ts` may import MSW.
  - A build without `EXPO_PUBLIC_API_MODE=mock` leaves the sample data out, so set it for the demo APK in session 12.
  - React is pinned once for the whole repo, in `pnpm-workspace.yaml` (`catalog:`). Expo decides the version. When Expo is upgraded, change it there.
  - Import icons one at a time (`lucide-react-native/icons/bell`). A lint rule checks this, because the phone's bundler would otherwise load the whole library.
  - The native parts for voice input and notifications are already in the app, so sessions 10 and 11 need no new cloud build for them.
- [x] `packages/ui-native`: same component names/props as web where possible
  - The display font (Sora) has no ₹ sign. Show money in it with `DisplayNumber`.
- [x] Tabs: Home, Ask AI, Approvals, Me
- [x] 01 Home (briefing, Telugu audio button, 4 tiles, Ask bar)
  - Contract v0.13.0 adds `GET /home/summary` for the four tiles.
  - The briefing lines open sheets (Kiran, 17 Dec), because the phone has no Beds or Claims screen. The ICU transfer can be accepted there. Claims are to read only.
  - `routeFor` turns the API's web addresses into phone screens. Something with no phone screen, such as the Kadapa cath lab alert, is plain text.
  - The Beds, Critical and Revenue tiles open a list by branch.
  - "Illustrative data" sits next to the app name. The design does not have it.
- [x] 02 Ask AI (blocks renderer, suggested chips, mic button)
  - The tab bar is hidden here, as in the design. The conversation stays while the app is open.
  - The round button listens when the text box is empty, and sends when it has text.
  - "Show patients" opens a list of the branch's ICU beds (`/icu`), from the same bed board as on web.
  - Links can now be more exact: `/revenue#claims` and `/beds?branch=…&unit=icu`. The web app ignores the extra part.
  - A button with no phone screen (Workforce, Referrals) is left out of the answer.
  - Question bubbles are dark teal, as on web. White on the design's bright teal is too faint.
  - `IconButton` and `Chip` are new in `packages/ui-native`.
  - Works on Kiran's phone (17 Dec).
- [x] 03 Owner approvals ("Approve 3", approve / decline; no leave or overtime requests)
  - Shows only the owner's 8 requests. The other 10 are on the web app.
  - The tab bar is hidden here, as in the design. `BackHeader` is the shared top of this screen and Ask AI.
  - The type chips are not in the design. They filter only the list; "Approve 3" always covers every type.
  - "Approve 3" asks for confirmation first, as on web, with the new `ConfirmDialog` in `packages/ui-native`.
  - Each request shows its exact amount (₹1,80,000), as on web. The design rounds it (₹1.8 L), but ₹3,65,000 would read ₹3.7 L, too rough to decide on.
  - While one decision is being saved, all the buttons wait, so a double tap cannot decide the next request.
- [x] Me (profile, sign-out placeholder, "Illustrative data" note). There is no design for it.
- [ ] Local alert notification (Nizampet ICU) deep-linking to the app
  - Built in session 11 and tested with a pretend phone. Still to test on a real phone, also with the app closed.
  - Me has "Send a sample alert". It comes about 10 seconds later, so there is time to lock the phone. The phone asks for permission at that moment, not when the app starts.
  - The text is the first open urgent item from `GET /notifications`. After the ICU transfer is accepted there is none, so the button is gone.
  - A tap goes through `routeFor`, like a tap in the notifications list. Real alerts from a server can carry the same `link`.
  - The small white icon (`assets/notification-icon.png`) needs a new cloud build. The current one shows a plain shape.
- [ ] Voice input on Ask AI (on-device speech-to-text; test English and Telugu on Android and iOS)
  - Built in session 10 and tested with a pretend microphone. Still to test on a real phone.
  - The recording never leaves the phone, so it needs Android 13 or later. An older phone asks the user to type.
  - The user picks English or Telugu while listening, because a phone listens for one language at a time.
  - If the phone has not downloaded the language yet, it is asked to. If it cannot do the language by itself, the app says so. This may happen with Telugu.
- [x] EAS development build profile (`eas.json`), and `.easignore` for what is not uploaded (docs, web screens)
- [x] First development build installed on Kiran's Android phone, and Home opens on it (17 Dec)

## 4. Polish & demo
Web is done (16 Dec). Do the same for mobile in session 12.
- [x] Live ticks (ER waiting, revenue today, last sync) every 45 s. Only in mock mode: with a real backend, the open screen asks again every 60 s.
- [x] Empty, loading and error states for every query. A test opens every screen with the API down and checks that "Try again" recovers it.
- [x] Accessibility pass (contrast, focus, labels)
  - `axe-core` runs in the tests on every screen and the Ask panel. A new screen must be added to that list in `routes.test.tsx`.
  - The test browser cannot measure colours. After a colour change, check the contrast in real Chrome (for example with Lighthouse).
- [x] Load each web screen only when it is opened (`React.lazy` in `routes.tsx`). The chart library is now a separate file.
- [x] A screen that crashes shows "Something went wrong on this page", and the menu still works (`ErrorScreen.tsx`)
- [ ] Deploy web to Azure Static Web Apps (mock mode). Build it with `VITE_API_MODE=mock`: without it the app stops with a settings error on purpose.
- [ ] Demo script (`docs/demo-script.md`): morning story across mobile → web

## Stretch
- [ ] Live LLM for Ask AI: small FastAPI service in `services/ai` returning the same `AskResponse` blocks
