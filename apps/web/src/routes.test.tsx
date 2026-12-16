import { configureApi } from '@hospimind/contracts';
import { createMockFetch, createWorld } from '@hospimind/mock';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { routes } from './routes';

/** Opens the real app at an address, with the mock world answering the API calls. */
function open(path: string, fetchImpl: typeof fetch = createMockFetch(createWorld())) {
  configureApi({ baseUrl: 'http://mock.test/api/v1', fetchImpl });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe('Command dashboard', () => {
  it('opens first and shows occupancy counted from the beds', async () => {
    open('/');
    expect(screen.getByRole('heading', { name: 'Command dashboard' })).toBeTruthy();
    expect(await screen.findByText('81%')).toBeTruthy();
    expect(screen.getByText('583 of 720 beds')).toBeTruthy();
  });

  it('offers a retry when the number cannot be loaded, and recovers', async () => {
    const working = createMockFetch(createWorld());
    let online = false;
    open('/command', (input, init) => (online ? working(input, init) : Promise.reject(new Error('offline'))));
    const alert = await screen.findByRole('alert');
    online = true;
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('81%')).toBeTruthy();
  });
});

describe('Sidebar', () => {
  it('links the six Phase 0 screens and marks the current one', () => {
    open('/command');
    const menu = screen.getByRole('navigation', { name: 'Main menu' });
    expect(within(menu).getAllByRole('link')).toHaveLength(6);
    expect(within(menu).getAllByText('Coming soon')).toHaveLength(3);
    expect(within(menu).getByRole('link', { current: 'page' }).textContent).toBe('Command dashboard');
  });

  it('moves to another screen', () => {
    open('/command');
    fireEvent.click(screen.getByRole('link', { name: 'Workforce' }));
    expect(screen.getByRole('heading', { name: 'Workforce' })).toBeTruthy();
  });

  it('shows the group, the user and the last sync from the API', async () => {
    open('/command');
    expect(await screen.findByText('SSHH Group · 6 branches')).toBeTruthy();
    expect(await screen.findByText('Mohan Rao')).toBeTruthy();
    expect(await screen.findByText(/35 AI models live.*Last sync 2 min ago/)).toBeTruthy();
  });
});
