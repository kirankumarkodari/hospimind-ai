export type AppRoute = '/approvals' | '/claims' | `/bed-plan?branch=${string}`;

/**
 * The API sends web addresses, because most links are for the web app. This finds the phone screen
 * that shows the same thing, or undefined when the phone has none. Such an item is not a link.
 */
export function routeFor(target: string | undefined): AppRoute | undefined {
  const [path, query] = (target ?? '').split('?');
  if (path === '/approvals') return '/approvals';
  if (path === '/revenue') return '/claims';
  const branch = new URLSearchParams(query).get('branch');
  if (path === '/beds' && branch) return `/bed-plan?branch=${encodeURIComponent(branch)}`;
  return undefined;
}
