# Frontend guide, in plain words

How the frontend works, for someone who knows the basics of React. Where it helps, there is a .NET comparison.

## The short version

1. **`openapi.yaml`** describes every API call and the data it returns.
2. **codegen** reads it and writes a typed function (a "hook") for each call.
3. **Screens** use those hooks. They never call `fetch` themselves.
4. **The mock** answers the calls for now. Later, the real .NET API will.

## The tools

### pnpm: installs libraries
Downloads code written by other people, as NuGet does for .NET.

- `package.json` lists the libraries a project needs, like a `.csproj`.
- `node_modules` is where they are downloaded. Never edit it.
- The repo holds several small projects under `packages/`, like one `.sln` with several projects.

### openapi.yaml: the agreement
Frontend and backend must agree on URLs and data. [openapi.yaml](../packages/contracts/openapi.yaml) writes that down, in the same format Swagger uses. It holds no data, only the shape of the data.

### codegen: writes the boring code
`pnpm codegen` reads `openapi.yaml` and writes the types and hooks into `packages/contracts/src/generated`. Never edit that folder, because the next run overwrites it.

### TanStack Query: fetches and remembers data
In basic React you load data with `useState` and `useEffect`, and handle loading and errors yourself on every screen. TanStack Query does that work, and also keeps the data so it isn't fetched again without need. The generated hooks use it inside:

```tsx
const { data, isPending, error } = useGetDashboardSummary({ branch: 'all' });
```

- `isPending` is true while the first load is running.
- `error` is set if the call failed.
- `data` is the reply, with full types.

### MSW: the pretend backend
Mock Service Worker is a library that catches API calls inside the browser and answers them with our sample data. The calls still appear in the browser's Network tab, like real ones.

### Vite: runs the web app
`pnpm dev:web` starts it. It turns our TypeScript into something the browser can run, and updates the page when you save a file. `pnpm build` makes the final files to put on a server.

### React Router: which screen to show
It matches the address to a screen, like routes in ASP.NET. `/command` shows the Command dashboard. The list is in [routes.tsx](../apps/web/src/routes.tsx).

### Tailwind: styling
Instead of writing CSS files, we put small class names on the element: `p-8` is padding, `text-ink-secondary` is the grey text colour. Our colours come from `packages/tokens` through [tailwind.config.ts](../apps/web/tailwind.config.ts). Tailwind's own colours are switched off, so a colour that isn't in the tokens does nothing.

### Vitest: runs the tests
Like xUnit. `pnpm test` runs all of them.

## The phone app's tools

The phone app uses the same contract, hooks, mock data and rules as the web app. Only the drawing is different.

### React Native: draws real phone controls
A browser has `<div>` and `<button>`. A phone does not. React Native gives us `<View>`, `<Text>` and `<Pressable>`, and turns them into real Android or iPhone controls. All text must be inside a `<Text>`.

### Expo: everything around React Native
Expo builds the app, and gives us fonts, notifications and the microphone without writing Android or iPhone code.

### Expo Router: which screen to show
The files in [app/](../apps/mobile/app) are the addresses. `app/claims.tsx` is `/claims`. There is no list of routes to keep up to date. A file named `_layout.tsx` wraps the screens beside it, like a layout page in ASP.NET.

### NativeWind: Tailwind for the phone
The same class names, such as `p-4` and `text-ink-secondary`. Gradients are the exception: they are a component, `<LinearGradient>`.

### The development build: our own app on the phone
Think of the app in two parts.

- **The shell (an APK):** the Android part. Expo's servers build it, and you install it once.
- **Our code:** the screens. The PC sends it to the shell over Wi-Fi, so a saved change shows in seconds.

A new shell is needed only when we add a library with Android code in it, or change the app's name, icon or permissions in `app.json`.

| To | Do this |
|---|---|
| Run the app | `pnpm dev:mobile`, then open Hospimind on the phone and scan the code. Phone and PC must be on the same Wi-Fi |
| Connect when the Wi-Fi blocks it | `pnpm dev:mobile --tunnel` |
| Build a new shell | In `apps/mobile`: `npx eas-cli@latest build --platform android --profile development` |
| Look at it without a phone | `pnpm --filter @hospimind/mobile preview`. Sheets fill the whole page there, so the phone is the real test |

## What happens when a screen loads

Example: the dashboard tile "Occupancy 81%, 583 of 720 beds".

```
Screen              useGetDashboardSummary({ branch: 'all' })
  │
Generated hook      GET /api/v1/dashboard/summary?branch=all
  │
apiFetch            our wrapper around fetch (token, errors)
  │
  ├── mock mode:    MSW catches the call, and the mock counts the beds
  └── live mode:    the call goes to the .NET API
  │
Screen shows 81%    the reply has the same shape either way
```

| Step | Where to look |
|---|---|
| The tiles on the screen | [KpiTiles.tsx](../apps/web/src/screens/command/KpiTiles.tsx) |
| Shape of the data | [openapi.yaml](../packages/contracts/openapi.yaml), search for `/dashboard/summary` |
| Generated hook | [dashboard.ts](../packages/contracts/src/generated/endpoints/dashboard/dashboard.ts) |
| Wrapper around `fetch` | [http.ts](../packages/contracts/src/http.ts) |
| Mock: matches the URL, like a controller | [handlers.ts](../packages/mock/src/handlers.ts) |
| Mock: works out the numbers, like a service | [operations.ts](../packages/mock/src/selectors/operations.ts) |
| Mock: the data itself | [seed/](../packages/mock/src/seed) |

The mock data lives in memory. `createWorld()` builds it when the app starts, so refreshing the page resets it.

## What happens when the user clicks a button

Example: **Accept plan** on the Beds screen.

1. The screen ([BedPlanCard.tsx](../apps/web/src/screens/beds/BedPlanCard.tsx)) calls `useAcceptBedPlan`, which sends a POST.
2. The mock changes four beds in memory ([mutations.ts](../packages/mock/src/mutations.ts)).
3. The app tells TanStack Query that its data is out of date ("invalidate"). [queryClient.ts](../apps/web/src/queryClient.ts) does this after every action.
4. Open screens fetch again. Others fetch when they are opened.
5. Totals are counted from the beds, so every screen now agrees: 584 occupied, not 583.

This is why we never type a total into a screen.

## Going live later

When the app starts, it checks `VITE_API_MODE`. With `mock` it starts MSW. With `live` it skips MSW and uses the gateway's address. The screens don't change. The switch is in [apiMode.ts](../apps/web/src/apiMode.ts). If the setting is missing, the app shows an error instead of sample data.

## I want to change something

| Change | Where |
|---|---|
| A sample number or name | `packages/mock/src/seed`, and [mock-world.md](mock-world.md) |
| A business rule, such as the 10% discount limit | `packages/domain/src/approvals.ts` |
| A time in the sample text, such as "full by Wed 2 PM" | `packages/mock/src/story.ts` |
| How money or dates look | `packages/domain/src/format.ts` and `clock.ts` |
| Fixed text in the web app, such as a menu name | `apps/web/src/strings.ts` |
| Fixed text in the phone app | `apps/mobile/src/strings.ts` |
| Which phone screen a link opens | `apps/mobile/src/routeFor.ts` |
| The menu | `apps/web/src/shell/navItems.ts`, and `routes.tsx` for the page it opens |
| A colour or spacing | `packages/tokens/src/index.ts` |
| What an API call returns | `openapi.yaml` first, then `pnpm codegen`, then the mock, then the screen |

After any change, run `pnpm typecheck`, `pnpm lint` and `pnpm test`.

## Try it (5 minutes)

1. In [branches.ts](../packages/mock/src/seed/branches.ts), change Nizampet's `erWaiting: 6` to `7`.
2. Run `pnpm test`. Four tests fail, because the totals no longer match the designs.
3. Change it back to `6` and run it again. Everything passes.

## Words you will see

| Word | Meaning |
|---|---|
| Component | A function that returns a piece of the screen |
| Props | The inputs you give a component |
| Hook | A function starting with `use` that gives a component data or memory |
| Query | Reading data (GET) |
| Mutation | Changing data (POST) |
| Invalidate | Mark fetched data as out of date, so it is fetched again |
| Contract | `openapi.yaml`, the agreement on the API |
| Seed | The starting sample data |
| Selector | A function that works out a screen's numbers from the mock data |
| Paise | Money is stored as whole paise: ₹1 = 100. It is turned into "₹62.5 L" only for display |
