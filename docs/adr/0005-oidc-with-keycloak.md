# 0005. OIDC sign-in, Keycloak for development

**Status:** accepted, 15 Dec 2026. Built from Phase 1.

## Context

Web, mobile and services need one way to know who the user is, which hospital group they belong to, and which branches they may see. The pilot's identity provider is not chosen yet.

## Decision

Use standard OpenID Connect. Keycloak runs in Docker for development. Tokens carry the tenant, roles and branch scope. Frontend and backend apply the same rule: `can(permission, branch)`.

## Why

- The provider can change at the pilot without changing application code.
- We never store passwords ourselves.
- Screens already use `can()` in Phase 0, so new roles need no screen rework.

## Cost

Keycloak is one more thing to run during development. Hiding a button is only a convenience: the backend must check every request.
