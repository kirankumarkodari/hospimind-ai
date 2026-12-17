/** Opens the real app, routes included, at the moment the designs show: Tue 8 Dec 2026, 9:12 AM. */
import { configureApi } from '@hospimind/contracts';
import type * as Domain from '@hospimind/domain';
import { createMockFetch, createWorld, type World } from '@hospimind/mock';
import { configure, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { queryClient } from './queryClient';

jest.mock('./apiMode', () => ({ isMock: true, connectApi: () => Promise.resolve() }));
jest.mock('./clock', () => ({
  useNow: () => jest.requireActual<typeof Domain>('@hospimind/domain').fixedClock().now(),
}));

// A failed call is tried once more after a second, so an error takes longer than the usual limit.
configure({ asyncUtilTimeout: 5000 });

let world: World;

// The app keeps its replies while it is open. Each test starts without the ones from the test before.
beforeEach(() => queryClient.clear());

async function openApp(url = '/', fetchImpl?: typeof fetch) {
  world = createWorld();
  configureApi({ baseUrl: 'http://mock.test/api/v1', fetchImpl: fetchImpl ?? createMockFetch(world) });
  await renderRouter('./app', { initialUrl: url });
}

const button = (name: RegExp | string) => screen.findByRole('button', { name });

const press = async (name: RegExp | string) => fireEvent.press(await button(name));

describe('Home', () => {
  it('shows the numbers from the mock world', async () => {
    await openApp();
    expect(await screen.findByText('Good morning, Mohan garu')).toBeOnTheScreen();
    expect(await screen.findByText('6 branches · live · Tue 8 Dec, 9:12 AM')).toBeOnTheScreen();
    expect(await button(/583\/720.*81% · peak ~605 Wed/)).toBeOnTheScreen();
    expect(await button(/Critical.*9.*across 5 branches/)).toBeOnTheScreen();
    expect(await button(/₹62\.5 L.*91% of target/)).toBeOnTheScreen();
    expect(await button(/Approvals.*8.*3 pass AI check/)).toBeOnTheScreen();
    expect(screen.getByText('Illustrative data')).toBeOnTheScreen();
  });

  it('recovers from a failed call with "Try again"', async () => {
    let down = true;
    const working = createMockFetch(createWorld());
    await openApp('/', (input, init) =>
      down ? Promise.reject(new TypeError('Network request failed')) : working(input, init),
    );
    const [first] = await screen.findAllByRole('button', { name: 'Try again' });
    expect(screen.getAllByText('Could not load this.')).toHaveLength(2);

    down = false;
    if (first) await fireEvent.press(first);
    expect(await button('Approve ICU transfer to Kondapur')).toBeOnTheScreen();
  });

  it.each([
    [/583\/720/, 'Beds by branch', '583/720 · 81%'],
    [/across 5 branches/, 'Critical patients by branch', '9'],
    [/91% of target/, 'Revenue today by branch', '₹62.5 L'],
  ])('splits the tile %s by branch, with the same total', async (tile, title, total) => {
    await openApp();
    await press(tile);
    expect(await screen.findByRole('header', { name: title })).toBeOnTheScreen();
    expect(await screen.findByText('Sri Sri Prema')).toBeOnTheScreen();
    const group = await screen.findByText('Whole group');
    expect(group.parent?.parent).toHaveTextContent(`Whole group${total}`);
  });
});

describe('Sheets', () => {
  it('accepts the ICU transfer, and Home follows', async () => {
    await openApp();
    await press('Approve ICU transfer to Kondapur');
    expect(await screen.findByText('Confidence 91%')).toBeOnTheScreen();
    await press('Accept plan');

    expect(await screen.findByText('Plan accepted. The bed board is up to date.')).toBeOnTheScreen();
    expect(await button('ICU transfer to Kondapur accepted')).toBeOnTheScreen();
    expect(world.bedPlans.find((plan) => plan.branchId === 'nizampet')?.status).toBe('accepted');
  });

  it('keeps the plan open when accepting it fails', async () => {
    const working = createMockFetch(createWorld());
    await openApp('/bed-plan?branch=nizampet', (input, init) =>
      init?.method === 'POST' ? Promise.reject(new TypeError('offline')) : working(input, init),
    );
    await press('Accept plan');
    expect(await screen.findByText('That did not work. Please try again.')).toBeOnTheScreen();
    expect(await button('Accept plan')).toBeEnabled();
  });

  it('hides "Accept plan" from someone who may not accept it', async () => {
    const limited = createWorld();
    limited.me.branchScope = ['kadapa'];
    await openApp('/bed-plan?branch=nizampet', createMockFetch(limited));
    expect(await screen.findByText('Confidence 91%')).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Accept plan' })).toBeNull());
  });

  it('lists the same claims the briefing counts', async () => {
    await openApp();
    await press('11 claims (₹38 L) at rejection risk');
    expect(await screen.findByText('11 claims · ₹38 L')).toBeOnTheScreen();
    expect(screen.getAllByText(/% risk$/)).toHaveLength(11);
  });

  it('links a notification only when the phone has a screen for it', async () => {
    await openApp();
    await press(/^Notifications, 2 unread$/);
    expect(await button(/Nizampet ICU 92% full/)).toBeOnTheScreen();
    expect(screen.getByText('Kadapa cath lab running 35 min late')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Kadapa cath lab/ })).toBeNull();

    await press(/Nizampet ICU 92% full/);
    expect(await screen.findByText('Confidence 91%')).toBeOnTheScreen();
  });
});
