# 0002. API contract first, with MSW mocks

**Status:** accepted, 15 Dec 2026

## Context

Phase 0 has no backend, but its screens must carry over to the real product with little rework.

## Decision

`packages/contracts/openapi.yaml` is the source of truth. orval generates types and TanStack Query hooks from it, and screens call only those hooks. In mock mode, MSW answers the same HTTP requests from one seeded mock world.

## Why

- Going live is mainly a configuration change, because screens never know who answered.
- Loading, errors and retries are real HTTP behaviour from the first day.
- The .NET and Python services get a precise spec to build against.

## Details

- Hooks return the response body. Every failure is an `ApiError`, including network failures (status 0).
- A test calls every operation and checks the reply against the schema, so the mocks can't drift from the contract.
- CI fails if `openapi.yaml` changed without running `pnpm codegen`.
- If MSW can't intercept requests in React Native, `createMockFetch` runs the same handlers without it.

## Cost

Every new field starts in the YAML file, then codegen, then the mock, then the screen.
