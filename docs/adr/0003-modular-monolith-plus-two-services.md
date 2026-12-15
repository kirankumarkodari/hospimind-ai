# 0003. Modular monolith plus two services

**Status:** accepted, 15 Dec 2026. Built from Phase 1.

## Context

Kiran wants real microservices experience, but is the only developer, and delivery comes first.

## Decision

Behind a YARP gateway, run one .NET 10 core API that holds all business modules, plus two separate services: a Python AI service and a .NET ingestion worker. They exchange events through a message broker with the outbox pattern.

## Why

- **AI service:** different language and libraries, heavier compute, its own release pace.
- **Ingestion worker:** hospital systems are slow and unreliable. Their failures must not take the API down.
- **Business modules together:** one deployment, shared transactions, less to run.

## Rules that keep modules separable

- Each module owns its database schema. No joins or foreign keys across schemas.
- Modules talk through public interfaces or events, never through each other's tables.
- Architecture tests fail the build when a module reaches into another.

## Cost

Some data is copied between modules through events and can be briefly out of date.
