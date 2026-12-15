# 0004. PostgreSQL, ready for many tenants

**Status:** accepted, 15 Dec 2026. Built from Phase 1.

## Context

SSHH is the first client. More hospital groups may follow, and one group must never see another's data.

## Decision

Use one PostgreSQL database with a schema per module. Every row carries a `tenant_id`. EF Core filters by tenant, and PostgreSQL row-level security checks again.

## Why

- Two guards: a forgotten filter in code does not leak another hospital's data.
- Adding tenant support later would touch every table and query.
- PostgreSQL has row-level security built in, no licence cost, and a managed version on Azure.

## Cost

- Background jobs must set the tenant explicitly.
- A client who insists on a separate database would need a separate deployment.
