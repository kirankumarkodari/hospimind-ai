export type AppRoute =
  | '/approvals'
  | '/claims'
  | '/breakdown/beds'
  | '/breakdown/revenue'
  | `/bed-plan?branch=${string}`
  | `/icu?branch=${string}`;

/**
 * The API sends web addresses, because most links are for the web app. This finds the phone screen
 * that shows the same thing, or undefined when the phone has none. Such an item is not a link.
 */
export function routeFor(target: string | undefined): AppRoute | undefined {
  const [page, query] = (target ?? '').split('?');
  switch (page) {
    case '/approvals':
      return '/approvals';
    case '/revenue':
      return '/breakdown/revenue';
    case '/revenue#claims':
      return '/claims';
    case '/beds':
      return bedsRoute(new URLSearchParams(query));
    default:
      return undefined;
  }
}

function bedsRoute(params: URLSearchParams): AppRoute {
  const branch = params.get('branch');
  if (!branch) return '/breakdown/beds';
  const search = `branch=${encodeURIComponent(branch)}` as const;
  return params.get('unit') === 'icu' ? `/icu?${search}` : `/bed-plan?${search}`;
}
