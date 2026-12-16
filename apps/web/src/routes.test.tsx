import { configureApi } from '@hospimind/contracts';
import { createMockFetch, createWorld, type World } from '@hospimind/mock';
import { QueryClientProvider } from '@tanstack/react-query';
import { SNAPSHOT_ISO } from '@hospimind/domain';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from './queryClient';
import { routes } from './routes';

/** Opens the real app at an address, with the mock world answering the API calls. */
function open(path: string, fetchImpl: typeof fetch = createMockFetch(createWorld())) {
  configureApi({ baseUrl: 'http://mock.test/api/v1', fetchImpl });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient(0)}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

const withWorld = (change: (world: World) => void): typeof fetch => {
  const world = createWorld();
  change(world);
  return createMockFetch(world);
};

/** The card or table row that holds a piece of text. */
async function around(text: string, selector: string): Promise<HTMLElement> {
  const found = (await screen.findByText(text)).closest<HTMLElement>(selector);
  if (!found) throw new Error(`"${text}" is not inside ${selector}`);
  return found;
}

// The time in the designs. Only the date is faked, so the API calls still run normally.
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date(SNAPSHOT_ISO) }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Command dashboard', () => {
  it('opens first and shows the six key numbers from the mock world', async () => {
    open('/');
    expect(screen.getByRole('heading', { name: 'Command dashboard' })).toBeTruthy();
    const tiles = await screen.findByRole('region', { name: 'Key numbers' });
    const text = tiles.textContent;
    for (const value of ['81%', '583 of 720 beds', '94%', '1,243 of 1,326', '₹62.5 L', '₹1.9 Cr']) {
      expect(text).toContain(value);
    }
  });

  it('keeps the briefing links working', async () => {
    const router = open('/command');
    fireEvent.click(await screen.findByRole('link', { name: /Review transfer/ }));
    expect(router.state.location.pathname + router.state.location.search).toBe('/beds?branch=nizampet');
  });

  it('shows one table row per branch, with a dash where a branch has no ICU', async () => {
    open('/command');
    const table = await screen.findByRole('table', { name: 'Branches' });
    expect(within(table).getAllByRole('row')).toHaveLength(7);
    const row = within(table).getByRole('row', { name: /Sri Sri Prema/ });
    expect(within(row).getAllByText('—')).toHaveLength(2);
  });

  it('filters by branch and keeps the choice in the address', async () => {
    const router = open('/command');
    await screen.findByRole('option', { name: 'Kondapur' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Branch' }), { target: { value: 'kondapur' } });
    expect(router.state.location.search).toBe('?branch=kondapur');
    expect(await screen.findByText('95 of 120 beds')).toBeTruthy();
    expect(await screen.findByText('No alerts for this branch right now.')).toBeTruthy();
  });

  it('acts on an alert and lowers the urgent count', async () => {
    open('/command');
    expect(await screen.findByText('2 urgent')).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Call doctor' }));
    expect(await screen.findByText('1 urgent')).toBeTruthy();
    expect(within(await around('Kadapa cath lab delay 35 min', 'article')).getByText('Done')).toBeTruthy();
  });

  it('hides actions the user is not allowed to take', async () => {
    open(
      '/command',
      withWorld((world) => {
        world.me.permissions = ['dashboard.view'];
      }),
    );
    expect(await screen.findByText('Mohan Rao')).toBeTruthy();
    expect(await screen.findByText('2 urgent')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Call doctor' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Export board pack' })).toBeNull();
  });

  it('queues the board pack', async () => {
    open('/command');
    fireEvent.click(await screen.findByRole('button', { name: 'Export board pack' }));
    expect(await screen.findByText('Queued (demo)')).toBeTruthy();
  });

  it('offers a retry when a card cannot be loaded, and recovers', async () => {
    const working = createMockFetch(createWorld());
    let online = false;
    open('/command', (input, init) => (online ? working(input, init) : Promise.reject(new Error('offline'))));
    // Wait for all six cards to fail, so the first one on the page is the briefing.
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(6));
    const [briefing] = screen.getAllByRole('alert');
    online = true;
    fireEvent.click(within(briefing as HTMLElement).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/Nizampet ICU will be full/)).toBeTruthy();
  });
});

describe('Beds & patient flow', () => {
  const tiles = async () => (await screen.findByRole('region', { name: 'Key numbers' })).textContent;

  it('opens on the pilot branch with its key numbers', async () => {
    open('/beds');
    expect(await screen.findByText(/Kukatpally · 150 beds · from HIS ADT, 2 min ago/)).toBeTruthy();
    const text = await tiles();
    for (const value of ['123 / 150', '6 more being cleaned', 'AI · Discharges today16', '+3', '38 min']) {
      expect(text).toContain(value);
    }
  });

  it('draws every bed of the branch, described in words', async () => {
    open('/beds');
    const icu = await screen.findByRole('region', { name: 'ICU-1 · Critical care' });
    expect(within(icu).getAllByRole('listitem')).toHaveLength(12);
    expect(within(icu).getByText('10 / 12 · 2 critical')).toBeTruthy();
    expect(within(icu).getByText('IC-08, Discharge due, 88% chance of discharge today')).toBeTruthy();
    expect(screen.getAllByText(/^[A-Z0-9]{2}-\d\d, /)).toHaveLength(150);
  });

  it('opens the branch in the address, and changes it from the selector', async () => {
    const router = open('/beds?branch=nizampet');
    expect(await screen.findByText(/Move 2 stable patients to Kondapur/)).toBeTruthy();
    expect(screen.getByText('Confidence 91%')).toBeTruthy();
    fireEvent.change(screen.getByRole('combobox', { name: 'Branch' }), {
      target: { value: 'sri-sri-prema' },
    });
    expect(router.state.location.search).toBe('?branch=sri-sri-prema');
    expect(await screen.findByText('Sri Sri Prema has no ICU.')).toBeTruthy();
    expect(await screen.findByText('No bed moves suggested for this branch right now.')).toBeTruthy();
    expect(await screen.findByText(/Sri Sri Prema · 110 beds/)).toBeTruthy();
  });

  it('shows the pilot branch when the address names an unknown one', async () => {
    open('/beds?branch=nowhere');
    expect(await screen.findByText(/Kukatpally · 150 beds/)).toBeTruthy();
  });

  it('accepts the plan and updates the board, the tiles and the Command dashboard', async () => {
    open('/beds');
    fireEvent.click(await screen.findByRole('button', { name: 'Accept plan' }));
    expect(await screen.findByText('Plan accepted. The bed board is up to date.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Accept plan' })).toBeNull();
    expect(screen.getByText('IC-11, Occupied')).toBeTruthy();
    expect(screen.getByText('IC-07, Being cleaned')).toBeTruthy();
    expect(screen.getByText('3B-13, Occupied')).toBeTruthy();
    expect(screen.getByText('2A-09, Reserved')).toBeTruthy();
    expect(await tiles()).toContain('124 / 150');

    fireEvent.click(screen.getByRole('link', { name: 'Command dashboard' }));
    expect(await screen.findByText('584 of 720 beds')).toBeTruthy();
  });

  it('hides the plan buttons from someone who may not accept plans', async () => {
    open(
      '/beds',
      withWorld((world) => {
        world.me.permissions = ['beds.view'];
      }),
    );
    expect(await screen.findByText('Mohan Rao')).toBeTruthy();
    expect(await screen.findByText(/ER chest-pain patient needs ICU/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Accept plan' })).toBeNull();
  });

  it('offers a retry when the branch list cannot be loaded, and recovers', async () => {
    const working = createMockFetch(createWorld());
    let online = false;
    open('/beds', (input, init) => (online ? working(input, init) : Promise.reject(new Error('offline'))));
    const alert = await screen.findByRole('alert');
    online = true;
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/Kukatpally · 150 beds/)).toBeTruthy();
  });
});

describe('Top bar', () => {
  it('moves the clock on when the next minute starts', () => {
    vi.useRealTimers(); // Start again, this time with the timers faked as well as the date.
    vi.useFakeTimers({ now: new Date('2026-12-16T16:20:45+05:30') });
    open('/command');
    expect(screen.getByText('Live · Wed 16 Dec, 4:20 PM')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(15_000));
    expect(screen.getByText('Live · Wed 16 Dec, 4:21 PM')).toBeTruthy();
  });

  it('shows the time and the unread count', async () => {
    open('/command');
    expect(screen.getByText('Live · Tue 8 Dec, 9:12 AM')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Notifications, 2 unread' })).toBeTruthy();
  });

  it('answers Ctrl K', async () => {
    open('/command');
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(await screen.findByText('Coming soon (demo)')).toBeTruthy();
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
