# Current decisions (copy of the claude.ai project file, 15 Dec 2026)

> The master copy lives in the claude.ai Project "Hospital Command Center" as "Current decisions.md".
> If Kiran gives a newer decision in a session, follow it and update both copies.

**Status:** working decisions, not fixed.

## Client
Sri Sri Holistic Hospitals (SSHH): 6 branches (Nizampet, Kukatpally, Kondapur, Sri Sri Prema, Kadapa, Proddutur), ~720 beds, ~1,326 staff. Concept deck: SSHH_Command_Center_Full_Demo.pdf (illustrative data).

## Name
- Product name: **Hospimind AI** (decided 15 Dec 2026; matches the screen designs).
- Before the pilot: check the domain, IP India trademark (Classes 9 and 42) and app stores for "Hospimind".

## Where the value lies (vs existing HIS/HMS)
1. Joins data across systems (HIS + attendance + agency contracts + pharmacy + WhatsApp + insurer)
2. Compares all branches side by side
3. Recommends actions (transfers, discount limits, discharge bottlenecks, who to call)
4. Continues after discharge (adherence, refills, readmissions, revisits)
5. Covers people outside the HIS (agency staff, housekeeping, referrers)

Don't claim OP tokens, WhatsApp messaging or bed management as unique; many Indian HMS already have them.

## Phase 0 scope (decided 15 Dec 2026)
All designed screens except 10, 11, 12, built as UI with **mock data** (no real backend):
- **Mobile owner app:** 01 Home (AI briefing + 4 tiles), 02 Ask AI, 03 Owner approvals
- **Web:** 04 Command dashboard, 05 Beds & patient flow, 06 Revenue & claims, 07 Workforce, 08 Approvals centre, 09 Referral CRM
- Out: 10 OP token, 11 after-care, 12 housekeeping (sidebar shows them as "Coming soon")
- Persona: Group CEO only; code role-ready. Clickable with live state (approve, accept plan etc. update all screens). Real date and time, with the sample story moving along (changed 16 Dec 2026; it was a fixed snapshot of Tue 8 Dec, 9:12 AM), and small simulated live ticks.
- The attendance system is read only (decided 16 Dec 2026): it is a separate system that Hospimind can pull from but not update. So leave and overtime requests are not in Approvals, which covers discounts, purchases and refunds. Screens that only show attendance data stay.
- Ask AI: scripted answers first; live LLM over mock data as a stretch. Telugu as sample content only.
- Mobile native features: local alert notifications, voice input on Ask AI. Biometric unlock and real push at pilot.
- Target: all screens + final architecture by ~22 Dec 2026. Detail in `docs/architecture.md`.

## Module verdicts (what gets built for real in the pilot)
| Verdict | Modules |
|---|---|
| Pilot | Owner app; Command dashboard (light); bed map; ER flow times; discharge TAT; after-care; refill reminder to the hospital pharmacy; claims ageing; owner-level approvals |
| Phase 2 | Group view; staff and agency attendance; Referral CRM (frame around relationships, not referral payments); housekeeping board; roster gap view |
| Only if the HIS lacks it | Doctor OP queue; patient WhatsApp ETA |
| Later | Patient 360; Achievements |
| Drop (for now) | Live bedside vitals; AI diet plans; auto-generated rosters; discount guide based on family value; pharmacy home delivery |

## Tech
- Two apps, one monorepo (pnpm + Turborepo): Expo mobile owner app + Vite React web app, shared TS packages.
- API contract-first (OpenAPI → orval-generated hooks); MSW serves one seeded mock world.
- Backend from Phase 1: YARP gateway; .NET 10 LTS modular monolith; Python FastAPI AI service; .NET ingestion worker; MassTransit (RabbitMQ dev / Azure Service Bus prod) + outbox; SignalR; OpenTelemetry; .NET Aspire.
- PostgreSQL, schema per module, multi-tenant ready. OIDC auth (Keycloak in dev). Azure Central India.
- Money in integer paise; AI outputs carry confidence + reason; append-only audit log.
- Remove patient names and IDs from any SSHH export; sign an NDA before taking any data.

## Risks to watch
- HIS data access and data quality (the biggest risk)
- Frontline staff adoption; 24x7 support if critical alerts are promised
- DPDP consent for WhatsApp messages
- Workforce "People to talk to": factual signals only, no guesses about named staff
- Attendance face scan / geo-fence: consume present/absent only, never store face data
- Unbacked AI claims in the designs: show "Illustrative data" in demos
- Referral CRM revenue per doctor: relationship framing. The column shows only with `revenue.view` (decided 16 Dec 2026). The real API must also leave the amount out for everyone else, because hiding a column does not protect the data
- Tight Phase 0 timeline: freeze contracts and tokens early

## Open questions
- Which actions may write to the HIS or billing system (accept a bed plan, fix a claim, approve a discount), and how? For attendance the answer is none.
- Which HIS does SSHH run? Will they share a data export?
- Is "Hospimind" free to use (domain, trademark, app stores)?
- Which LLM provider for Ask AI (live stretch), with data kept in India?
