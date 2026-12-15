# Architecture decision records

Short notes on the big choices: what we decided, why, and what it costs us. The full design is in [architecture.md](../architecture.md).

To change a decision, add a new record and mark the old one as replaced. Don't rewrite history.

| #                                                  | Decision                               | Status   |
| -------------------------------------------------- | -------------------------------------- | -------- |
| [0001](0001-two-apps-one-monorepo.md)              | Two apps in one monorepo               | Accepted |
| [0002](0002-contract-first-with-msw.md)            | API contract first, with MSW mocks     | Accepted |
| [0003](0003-modular-monolith-plus-two-services.md) | Modular monolith plus two services     | Accepted |
| [0004](0004-postgresql-multi-tenant.md)            | PostgreSQL, ready for many tenants     | Accepted |
| [0005](0005-oidc-with-keycloak.md)                 | OIDC sign-in, Keycloak for development | Accepted |
| [0006](0006-azure-central-india.md)                | Host on Azure Central India            | Accepted |
