# Backend services (Phase 1+)

Not built in Phase 0. `packages/contracts/openapi.yaml` is the spec these services must implement.
Design: `docs/architecture.md` §4.

| Folder | What | Stack |
|---|---|---|
| gateway | YARP gateway / BFF: auth, tenant resolution, routing, rate limits | .NET 10 |
| core-api | Modular monolith: Identity & Tenancy, Operations (beds), Revenue & Claims, Workforce, Approvals, Referrals, Alerts; SignalR hub | .NET 10, EF Core, PostgreSQL (schema per module) |
| ai-service | Forecasts, risk scores, Ask AI agent (LLM tool-calling over core-api reads), briefings | Python, FastAPI |
| ingestion-worker | Excel/CSV import first; HIS DB views / HL7 v2 / FHIR later; publishes canonical events | .NET worker, MassTransit |

Local dev: .NET Aspire AppHost (Postgres, RabbitMQ, Keycloak, all services).
