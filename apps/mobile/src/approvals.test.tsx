/** The Approvals and Me tabs and the alert, opened in the real app. Only the phone's alerts are not real. */
import { configureApi } from '@hospimind/contracts';
import type * as Domain from '@hospimind/domain';
import { createMockFetch, createWorld, type World } from '@hospimind/mock';
import { act, configure, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as notifications from 'expo-notifications';
import { renderRouter } from 'expo-router/testing-library';
import type * as Phone from '../__mocks__/expo-notifications';
import { queryClient } from './queryClient';

jest.mock('./apiMode', () => ({ isMock: true, connectApi: () => Promise.resolve() }));
jest.mock('./clock', () => ({
  useNow: () => jest.requireActual<typeof Domain>('@hospimind/domain').fixedClock().now(),
}));

/** Jest swaps the library for the pretend phone in `__mocks__`. TypeScript does not know that. */
const phone = notifications as unknown as typeof Phone;

// A failed call is tried once more after a second, so an error takes longer than the usual limit.
configure({ asyncUtilTimeout: 5000 });

let world: World;

beforeEach(() => {
  queryClient.clear();
  jest.clearAllMocks();
  world = createWorld();
});

async function openApp(url: string, fetchImpl: typeof fetch = createMockFetch(world)) {
  configureApi({ baseUrl: 'http://mock.test/api/v1', fetchImpl });
  await renderRouter('./app', { initialUrl: url });
}

const button = (name: RegExp | string) => screen.findByRole('button', { name });
const press = async (name: RegExp | string) => fireEvent.press(await button(name));
const title = (name: string) => screen.findByRole('header', { name });
const cards = () => screen.queryAllByRole('button', { name: /^Approve: / });
const ownerQueue = () => world.approvals.filter((item) => item.needsOwner && item.status === 'pending');

describe('Approvals', () => {
  it("shows only the owner's requests, each with a score and a reason", async () => {
    await openApp('/approvals');
    expect(await title('Approvals · 8')).toBeOnTheScreen();
    expect(await screen.findByText('3 pass policy · ₹2.1 L total')).toBeOnTheScreen();
    expect(cards()).toHaveLength(8);

    expect(screen.getByText('Purchase · Kadapa')).toBeOnTheScreen();
    expect(screen.getByText('Syringe pumps ×4 · Kadapa ICU')).toBeOnTheScreen();
    expect(screen.getByText('₹1,80,000')).toBeOnTheScreen();
    expect(screen.getByText('Approve · 91% fit')).toBeOnTheScreen();
    expect(screen.getByText('Lowest quote, price 4% under last order')).toBeOnTheScreen();
    expect(screen.getByText('Your call · 55% fit')).toBeOnTheScreen();
    expect(screen.getByText('Purchase · All')).toBeOnTheScreen();
    expect(screen.getByText('Hold · 18% fit')).toBeOnTheScreen();
    expect(screen.getAllByText(/% fit$/)).toHaveLength(8);
    // Too small for the owner. Only on the web app.
    expect(screen.queryByText(/Cancelled MRI/)).toBeNull();
    expect(screen.getByText('Illustrative data')).toBeOnTheScreen();
  });

  it('approves and declines, and Home follows', async () => {
    await openApp('/');
    await press(/Approvals.*8.*3 pass AI check/);
    await press('Approve: Syringe pumps ×4 · Kadapa ICU');
    expect(await screen.findByText('Approved: Syringe pumps ×4 · Kadapa ICU')).toBeOnTheScreen();
    expect(await title('Approvals · 7')).toBeOnTheScreen();
    expect(screen.getByText(/^2 pass policy/)).toBeOnTheScreen();

    await press('Decline: Laundry chemicals · quarterly');
    expect(await screen.findByText('Declined: Laundry chemicals · quarterly')).toBeOnTheScreen();
    expect(await title('Approvals · 6')).toBeOnTheScreen();
    expect(world.approvals.filter(({ status }) => status !== 'pending').map(({ status }) => status)).toEqual([
      'approved',
      'declined',
    ]);

    await press('Back');
    expect(await button(/Approvals.*6.*2 pass AI check/)).toBeOnTheScreen();
    expect(await button('2 approvals pass policy, one tap')).toBeOnTheScreen();
  });

  it('decides one request at a time, so a double tap cannot reach the next one', async () => {
    // Slow enough to tap again before the answer is here.
    await openApp('/approvals', createMockFetch(world, { latencyMs: 200 }));
    await press('Approve: Syringe pumps ×4 · Kadapa ICU');
    await waitFor(() => {
      for (const card of cards()) expect(card).toBeDisabled();
    });
    await press('Approve: Cardiac package · 15%');
    expect(await title('Approvals · 7')).toBeOnTheScreen();
    await waitFor(() => expect(cards()[0]).toBeEnabled());
    expect(ownerQueue()).toHaveLength(7);
    expect(ownerQueue()[0]?.title).toBe('Cardiac package · 15%');
  });

  it('asks before approving all that pass, and leaves the rest for a decision', async () => {
    await openApp('/approvals');
    await press('Approve 3');
    expect(await title('Approve 3 requests?')).toBeOnTheScreen();
    expect(screen.getByText(/^Worth ₹2\.1 L in total\./)).toBeOnTheScreen();
    await press('Cancel');
    expect(ownerQueue()).toHaveLength(8);

    await press('Approve 3');
    await press('Yes, approve 3');
    expect(await screen.findByText('3 requests approved, ₹2.1 L in total.')).toBeOnTheScreen();
    expect(await title('Approvals · 5')).toBeOnTheScreen();
    expect(screen.queryByText(/pass policy/)).toBeNull();
    expect(ownerQueue().every((item) => !item.passesPolicy)).toBe(true);
    // The other ten that pass are not the owner's, so they still wait on the web app.
    expect(world.approvals.filter((item) => item.status === 'pending' && item.passesPolicy)).toHaveLength(10);
  });

  it('filters the list by type', async () => {
    await openApp('/approvals');
    for (const name of ['All 8', 'Discounts 2', 'Purchases 4', 'Refunds 2']) {
      expect(await button(name)).toBeOnTheScreen();
    }
    await press('Refunds 2');
    expect(await button('Refunds 2')).toBeSelected();
    expect(cards()).toHaveLength(2);
    expect(screen.getByText('Double card payment')).toBeOnTheScreen();
    // The button still covers every type.
    expect(await button('Approve 3')).toBeOnTheScreen();
  });

  it('says so when nothing is waiting', async () => {
    for (const item of world.approvals) item.status = 'approved';
    await openApp('/approvals');
    expect(await title('Approvals · 0')).toBeOnTheScreen();
    expect(screen.getByText('Nothing is waiting for you here.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^All/ })).toBeNull();
  });

  it('shows the buttons only for the branches the user may decide for', async () => {
    world.me.branchScope = ['kadapa'];
    await openApp('/approvals');
    expect(await button('Approve: Syringe pumps ×4 · Kadapa ICU')).toBeOnTheScreen();
    expect(cards()).toHaveLength(
      world.approvals.filter((item) => item.needsOwner && item.branchId === 'kadapa').length,
    );
    expect(screen.getByText('Laundry chemicals · quarterly')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Approve 3' })).toBeNull();
  });

  it('keeps a request in the list when deciding fails', async () => {
    const working = createMockFetch(world);
    await openApp('/approvals', (input, init) =>
      init?.method === 'POST' ? Promise.reject(new TypeError('offline')) : working(input, init),
    );
    await press('Approve: Syringe pumps ×4 · Kadapa ICU');
    expect(await screen.findByText('That did not work. Please try again.')).toBeOnTheScreen();
    expect(await button('Approve: Syringe pumps ×4 · Kadapa ICU')).toBeEnabled();
    expect(cards()).toHaveLength(8);
  });

  it('recovers from a failed call with "Try again"', async () => {
    let down = true;
    const working = createMockFetch(world);
    await openApp('/approvals', (input, init) =>
      down ? Promise.reject(new TypeError('offline')) : working(input, init),
    );
    const retries = await screen.findAllByRole('button', { name: 'Try again' });
    expect(retries).toHaveLength(2);
    down = false;
    for (const retry of retries) await fireEvent.press(retry);
    expect(await title('Approvals · 8')).toBeOnTheScreen();
    expect(await button('Approve 3')).toBeOnTheScreen();
  });
});

describe('Me', () => {
  it('shows who is signed in, and that the data is made up', async () => {
    await openApp('/me');
    expect(await screen.findByText('Mohan Rao')).toBeOnTheScreen();
    expect(screen.getByText('Group CEO')).toBeOnTheScreen();
    expect(screen.getByText('SSHH Group')).toBeOnTheScreen();
    expect(screen.getByText('All branches')).toBeOnTheScreen();
    expect(screen.getByText(/in this app are made up/)).toBeOnTheScreen();
    await press('Sign out');
    expect(await screen.findByText('Coming soon (demo)')).toBeOnTheScreen();
  });

  it('names the branches of someone who does not have them all', async () => {
    world.me.branchScope = ['kadapa', 'proddutur'];
    await openApp('/me');
    expect(await screen.findByText('Kadapa, Proddutur')).toBeOnTheScreen();
  });
});

describe('Alert', () => {
  it('has the phone show the Nizampet alert after a few seconds', async () => {
    await openApp('/me');
    await press('Send a sample alert');
    expect(await screen.findByText(/^The alert comes in about 10 seconds/)).toBeOnTheScreen();
    expect(phone.setNotificationChannelAsync).toHaveBeenCalledWith(
      'alerts',
      expect.objectContaining({ importance: phone.AndroidImportance.HIGH }),
    );
    expect(phone.scheduleNotificationAsync).toHaveBeenCalledWith({
      identifier: 'note-nizampet-icu',
      content: {
        title: 'Nizampet ICU 92% full',
        body: '2 ER admissions expected by noon. Kondapur has ICU beds free.',
        sound: true,
        data: { link: '/beds?branch=nizampet' },
      },
      trigger: { type: 'timeInterval', seconds: 10, channelId: 'alerts' },
    });
  });

  it('sends nothing without permission, and says why', async () => {
    phone.requestPermissionsAsync.mockResolvedValueOnce({ granted: false });
    await openApp('/me');
    await press('Send a sample alert');
    expect(await screen.findByText(/^Please allow notifications/)).toBeOnTheScreen();
    expect(phone.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('is not offered once the transfer is accepted', async () => {
    for (const plan of world.bedPlans) plan.status = 'accepted';
    await openApp('/me');
    expect(await screen.findByText('No urgent alerts are open right now.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Send a sample alert' })).toBeNull();
  });

  const tap = (link: unknown) => act(() => phone.tapAlert({ link }));

  it('opens the bed plan when tapped, once, and "back" leads to where the user was', async () => {
    await openApp('/me');
    expect(await screen.findByText('Mohan Rao')).toBeOnTheScreen();
    await tap('/beds?branch=nizampet');
    expect(screen).toHavePathnameWithParams('/bed-plan?branch=nizampet');
    expect(await screen.findByText('Confidence 91%')).toBeOnTheScreen();

    // Tapped again while the plan is open: still one plan.
    await tap('/beds?branch=nizampet');
    expect(await screen.findAllByText('Confidence 91%')).toHaveLength(1);
    await press('Close');
    expect(screen).toHavePathname('/me');
  });

  it('opens the bed plan when the tap started the app, with Home behind it', async () => {
    phone.tapAlert({ link: '/beds?branch=nizampet' });
    await openApp('/');
    expect(await screen.findByText('Confidence 91%')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams('/bed-plan?branch=nizampet');
    await press('Close');
    expect(screen).toHavePathname('/');
  });

  it.each([[undefined], ['/command'], [42]])('stays where it is for the link %s', async (link) => {
    await openApp('/me');
    expect(await screen.findByText('Mohan Rao')).toBeOnTheScreen();
    await tap(link);
    expect(screen).toHavePathname('/me');
  });
});
