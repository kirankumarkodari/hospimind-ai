# 0006. Host on Azure Central India

**Status:** accepted, 15 Dec 2026. The web demo is deployed in Phase 0, the rest from the pilot.

## Context

The product will hold patient and staff data for hospitals in Telangana and Andhra Pradesh. The backend is mostly .NET.

## Decision

Host in Azure's Central India region: Container Apps, PostgreSQL Flexible Server, Service Bus, Blob Storage and Key Vault. The web app is on Static Web Apps.

## Why

- Keeping data in India makes privacy (DPDP) and hospital contract discussions simpler.
- Managed services suit a single developer.
- It fits well with .NET.

## Check before the pilot

- Confirm that each service is offered in Central India. Static Web Apps serves its files from a global network, so it must hold no patient data.
- The AI provider must also process data in India. That choice is still open in [decisions.md](../decisions.md).

## Cost

Some lock-in. Containers, PostgreSQL and MassTransit keep most of the system portable.
