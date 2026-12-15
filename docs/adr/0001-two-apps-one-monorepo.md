# 0001. Two apps in one monorepo

**Status:** accepted, 15 Dec 2026

## Context

The owner wants a quick view on a phone. Managers need dense tables and boards on a large screen. One developer builds both.

## Decision

Build a web app (Vite + React) and a mobile app (Expo) in one pnpm + Turborepo repository. They share the API contract, business rules, mock data and design tokens. Each app has its own UI components.

## Why

- The two screens need different layouts, so one shared UI would suit neither.
- Shared rules mean ₹62.5 L and "passes policy" can't differ between phone and web.
- One repository means one pull request can change the contract and both apps.

## Cost

- Two sets of UI components. We keep names and props the same where we can.
- Web uses Tailwind 4 and mobile uses NativeWind on Tailwind 3, so tokens are plain values and each app maps them.
