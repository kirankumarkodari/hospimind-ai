import { configureApi } from '@hospimind/contracts';
import { createMockFetch, createWorld, type World } from '@hospimind/mock';
import { QueryClientProvider } from '@tanstack/react-query';
import { SNAPSHOT_ISO } from '@hospimind/domain';
import axe from 'axe-core';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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

// The app downloads each screen when it is opened. Loading them once here keeps slow machines from
// running into the one-second limit of `findBy…`.
beforeAll(
  () =>
    Promise.all([
      import('./screens/command/CommandScreen'),
      import('./screens/beds/BedsScreen'),
      import('./screens/revenue/RevenueScreen'),
      import('./screens/workforce/WorkforceScreen'),
      import('./screens/approvals/ApprovalsScreen'),
      import('./screens/referrals/ReferralsScreen'),
    ]),
  30_000,
);

// The time in the designs. Only the date is faked, so the API calls still run normally.
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date(SNAPSHOT_ISO) }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Command dashboard', () => {
  it('opens first and shows the six key numbers from the mock world', async () => {
    open('/');
    expect(await screen.findByRole('heading', { name: 'Command dashboard' })).toBeTruthy();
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

  it('shows the whole group when the address names an unknown branch', async () => {
    open('/command?branch=nowhere');
    expect(await screen.findByText('583 of 720 beds')).toBeTruthy();
    expect(screen.getByText(/^All branches, live/)).toBeTruthy();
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

describe('Revenue & claims', () => {
  const tiles = async () => (await screen.findByRole('region', { name: 'Key numbers' })).textContent;
  const claims = () => screen.findByRole('table', { name: 'Claim rejection risk · before you submit' });
  const claim = async (no: string) => within(await claims()).getByRole('row', { name: new RegExp(no) });

  it('shows the numbers of the design', async () => {
    open('/revenue');
    expect(
      await screen.findByText('December so far (1–8 Dec) · all branches · from HIS billing'),
    ).toBeTruthy();
    const text = await tiles();
    for (const value of ['₹4.96 Cr', '₹48.6 L', '₹10,520', '412 open claims', 'AI · Rejection risk₹38 L']) {
      expect(text).toContain(value);
    }
    const leakage = await around('Leakage detected today', 'section');
    expect(within(leakage).getAllByRole('listitem')).toHaveLength(4);
    expect(leakage.textContent).toContain('17 items · ICU consumables, Nizampet₹2.3 L');
    // Only the item the AI judged has a score. The others are counted from billing.
    expect(within(leakage).getAllByText(/^Confidence/)).toHaveLength(1);
    expect(leakage.textContent).toContain('same cashier, same shiftConfidence 82%');
    const payers = await screen.findByRole('region', { name: 'Payers' });
    expect(payers.textContent).toContain('₹2.65 Cr');
    expect(payers.textContent).toContain('7.4% → 4.9%');
  });

  it('gives the projection to screen readers, day by day', async () => {
    open('/revenue');
    const table = await screen.findByRole('table', { name: 'December month-end projection' });
    const row = (day: string) => within(table).getByRole('row', { name: new RegExp(`^${day} `) }).textContent;
    expect(within(table).getAllByRole('row')).toHaveLength(32);
    expect(row('1 Dec')).toBe('1 Dec₹0.62 Cr———');
    expect(row('8 Dec')).toBe('8 Dec₹4.96 Cr₹4.96 Cr₹4.96 Cr₹4.96 Cr');
    expect(row('31 Dec')).toBe('31 Dec—₹19.6 Cr₹18.8 Cr₹20.4 Cr');
    expect(screen.getByText(/^Likely ₹0.9 Cr short of target\./)).toBeTruthy();
  });

  it('changes the period and keeps it in the address', async () => {
    const router = open('/revenue');
    const select = screen.getByRole('combobox', { name: 'Period' });
    fireEvent.change(select, { target: { value: 'week' } });
    expect(router.state.location.search).toBe('?period=week');
    expect(screen.getByText(/^Last 7 days \(2–8 Dec\)/)).toBeTruthy();
    expect(await screen.findByText('Billed in 7 days')).toBeTruthy();
    fireEvent.change(select, { target: { value: 'month' } });
    expect(router.state.location.search).toBe('');
  });

  it('lists the six designed claims first, then all of them', async () => {
    open('/revenue');
    const table = await claims();
    expect(within(table).getAllByRole('row')).toHaveLength(7);
    expect((await claim('CL-88412')).textContent).toBe(
      'CL-88412Knee replacement · KukatpallyAarogyasri₹1,45,00091%Discharge summary not attachedAttach summary',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(within(table).getAllByRole('row')).toHaveLength(13);
    expect(screen.getByText('Showing 12 of 12')).toBeTruthy();
  });

  it('fixes a claim, submits it, and the totals and the briefing follow', async () => {
    open('/revenue');
    fireEvent.click(await screen.findByRole('button', { name: 'Attach summary: CL-88412' }));
    expect(await screen.findByText('CL-88412 is ready to submit. Rejection risk is now 10%.')).toBeTruthy();
    expect((await claim('CL-88412')).textContent).toContain('10%All documents presentSubmit');
    expect(await tiles()).toContain('₹36.6 L10 claims flagged today');
    expect(screen.getByText(/clear the 10 high-risk claims/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Submit: CL-88412' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, submit' }));
    expect(await screen.findByText('CL-88412 submitted to Aarogyasri.')).toBeTruthy();
    const row = await claim('CL-88412');
    expect(within(row).getByText('Submitted')).toBeTruthy();
    expect(within(row).queryByRole('button')).toBeNull();

    fireEvent.click(screen.getByRole('link', { name: 'Command dashboard' }));
    expect(await screen.findByText(/10 claims/)).toBeTruthy();
  });

  it('asks before submitting a claim, and Cancel sends nothing', async () => {
    open('/revenue');
    fireEvent.click(await screen.findByRole('button', { name: 'Submit: CL-88380' }));
    const dialog = screen.getByRole('dialog', { name: 'Submit CL-88380 to Corporate?' });
    expect(dialog.textContent).toContain('Pneumonia · Kukatpally, ₹54,000. Rejection risk is 12%.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    // A wrong submission would be sent before this fix, and would be done too.
    fireEvent.click(screen.getByRole('button', { name: 'Attach summary: CL-88412' }));
    expect(await screen.findByText(/^CL-88412 is ready to submit/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Submit: CL-88380' })).toBeTruthy();
  });

  it('ignores the second half of a double click on a fix', async () => {
    open('/revenue');
    fireEvent.click(await screen.findByRole('button', { name: 'Attach summary: CL-88412' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Submit: CL-88412' }), { detail: 2 });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('queues the MIS file', async () => {
    open('/revenue');
    fireEvent.click(await screen.findByRole('button', { name: 'Download MIS' }));
    expect(await screen.findByText('Queued (demo)')).toBeTruthy();
  });

  it('shows the next step as plain text to someone who may act only on another branch', async () => {
    open(
      '/revenue',
      withWorld((world) => {
        world.me.branchScope = ['kadapa'];
      }),
    );
    expect(await screen.findByRole('button', { name: 'Fix code: CL-88391' })).toBeTruthy();
    const row = await claim('CL-88412');
    expect(within(row).getByText('Attach summary')).toBeTruthy();
    expect(within(row).queryByRole('button')).toBeNull();
  });
});

describe('Workforce', () => {
  const tiles = async () => (await screen.findByRole('region', { name: 'Key numbers' })).textContent;
  const choose = async (branch: string) => {
    await screen.findByRole('option', { name: 'Kondapur' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Branch' }), { target: { value: branch } });
  };

  it('shows the numbers of the design', async () => {
    open('/workforce');
    expect(await screen.findByText(/^Every employee, every branch/)).toBeTruthy();
    const text = await tiles();
    for (const value of [
      'Total staff1,326',
      'Present1,24393.7%',
      'Late today38',
      'On leave5223 requests pending',
      'AI · Gaps next 24h74 nurses, 2 GDA, 1 tech',
    ]) {
      expect(text).toContain(value);
    }
    const attendance = await around('Attendance by category · all branches', 'section');
    const rows = within(attendance).getAllByRole('listitem');
    expect(rows).toHaveLength(8);
    expect(rows[0]?.textContent).toBe('Doctors212 / 22096%');
    expect(rows[7]?.textContent).toBe('Admin, laundry, drivers99 / 12679%');
  });

  it('shows the gaps of the branch that is shortest of staff, by unit and shift', async () => {
    open('/workforce');
    const table = await screen.findByRole('table', { name: 'Staffing forecast · Kukatpally' });
    const rows = within(table).getAllByRole('row');
    expect(rows.map((row) => row.textContent)).toEqual([
      'UnitToday eveTonightTomorrow AM',
      'ICU-1-1 short-3 shortOK',
      'Ward 2AOKOK-2 short',
      'Ward 3BOKOKOK',
      'EROK-1 shortOK',
      'OTOKOK+1 extra',
      'OP+2 extraOKOK',
    ]);
  });

  it('states facts about people, and offers nothing that changes attendance', async () => {
    open('/workforce');
    const people = await around('People to talk to', 'section');
    expect(within(people).getAllByRole('listitem')).toHaveLength(3);
    expect(people.textContent).toContain('S. Ramesh · GDA, Kukatpally3 absences in 5 weeks, all on Mondays.');
    expect(people.textContent).not.toMatch(/burnout|second job/i);
    expect(within(people).queryByRole('button')).toBeNull();
    // These are facts from records, so they are not marked as AI.
    expect(within(people).queryByText('AI')).toBeNull();
    expect(screen.queryByRole('button', { name: /roster|^Edit$/i })).toBeNull();
  });

  it('filters every card by branch and keeps the choice in the address', async () => {
    const router = open('/workforce');
    await choose('kondapur');
    expect(router.state.location.search).toBe('?branch=kondapur');
    expect(screen.getByText(/^Every employee at Kondapur/)).toBeTruthy();
    expect(await screen.findByRole('table', { name: 'Staffing forecast · Kondapur' })).toBeTruthy();
    expect(await screen.findByText('every unit is covered')).toBeTruthy();
    expect(await screen.findByText('Attendance by category · Kondapur')).toBeTruthy();
    expect(await screen.findByText('No roster changes suggested for this branch right now.')).toBeTruthy();
    expect(await screen.findByText('Nobody to follow up with at this branch right now.')).toBeTruthy();
    await choose('all');
    expect(router.state.location.search).toBe('');
  });

  it('shows the whole group when the address names an unknown branch', async () => {
    open('/workforce?branch=nowhere');
    expect(await screen.findByRole('table', { name: 'Staffing forecast · Kukatpally' })).toBeTruthy();
    expect(await tiles()).toContain('1,326');
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Branch' }).value).toBe('all');
  });

  it('sends the roster fix to the nursing head, and the forecast stays the same', async () => {
    open('/workforce');
    const card = await around("Cover tonight's ICU gap without agency nurses.", 'section');
    expect(within(card).getByText('Confidence 90%')).toBeTruthy();
    expect(within(card).getAllByRole('listitem')).toHaveLength(3);
    fireEvent.click(await within(card).findByRole('button', { name: 'Send to nursing head' }));
    expect(await screen.findByText(/^Sent to the nursing head, who can make the change/)).toBeTruthy();
    expect(within(card).getByText('AI roster fix · sent')).toBeTruthy();
    expect(within(card).queryByRole('button')).toBeNull();
    // Only a message was sent, so the shortage is still there.
    expect(screen.getByText('-3 short')).toBeTruthy();
    expect(await tiles()).toContain('Gaps next 24h7');
  });

  it('hides the send button from someone who may act only on another branch', async () => {
    open(
      '/workforce',
      withWorld((world) => {
        world.me.branchScope = ['nizampet'];
      }),
    );
    expect(await screen.findByText('Mohan Rao')).toBeTruthy();
    expect(await screen.findByText("Cover tonight's ICU gap without agency nurses.")).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Send to nursing head' })).toBeNull();
  });
});

describe('Referral CRM', () => {
  const tiles = async () => (await screen.findByRole('region', { name: 'Key numbers' })).textContent;
  const choose = async (branch: string) => {
    await screen.findByRole('option', { name: 'Kondapur' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Branch' }), { target: { value: branch } });
  };
  const listIn = async (title: string) =>
    within(await around(title, 'section'))
      .getAllByRole('listitem')
      .map((item) => item.textContent);

  it('shows the numbers of the design', async () => {
    open('/referrals');
    expect(await screen.findByText('Doctors, clinics and labs who send patients · last 8 days')).toBeTruthy();
    const text = await tiles();
    for (const value of [
      'Referrals186last 8 days',
      'Became IP6434% conversion',
      'Referral revenue₹1.42 Cr',
      '29% of billing',
      'Active referrers312',
      'AI · Likely to drift21',
    ]) {
      expect(text).toContain(value);
    }
    const table = await screen.findByRole('table', { name: 'Top referrers' });
    expect(
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent),
    ).toEqual([
      'Dr. K. SrinivasGP clinic · Miyapur147₹18.6 L▲Up 22%',
      'Lakshmi DiagnosticsLab · KPHB195₹12.1 L▲Up 8%',
      'Dr. P. MadhaviGynaecologist · Bachupally96₹10.8 Lsame',
      'Sai Nursing HomeNursing home · Jeedimetla75₹9.4 L▼Down 15%',
      'Dr. A. RahmanPhysician · Kadapa town114₹7.2 L▲Up 5%',
      'Village health campCamp · Proddutur rural233₹4.5 Lnew',
    ]);
  });

  it('shows revenue per referrer only to someone who may see revenue', async () => {
    open(
      '/referrals',
      withWorld((world) => {
        world.me.permissions = world.me.permissions.filter((item) => item !== 'revenue.view');
      }),
    );
    expect(await screen.findByText('Mohan Rao')).toBeTruthy();
    const row = await screen.findByRole('row', { name: /Dr\. K\. Srinivas/ });
    expect(row.textContent).toBe('Dr. K. SrinivasGP clinic · Miyapur147▲Up 22%');
    expect(screen.queryByRole('columnheader', { name: 'Revenue' })).toBeNull();
  });

  it('shows revenue per referrer only for the branches a person covers', async () => {
    open(
      '/referrals',
      withWorld((world) => {
        world.me.branchScope = ['kadapa'];
      }),
    );
    expect(await screen.findByText('Mohan Rao')).toBeTruthy();
    expect(await screen.findByRole('row', { name: /Dr\. K\. Srinivas/ })).toBeTruthy();
    expect(screen.queryByRole('columnheader', { name: 'Revenue' })).toBeNull();
    await choose('kadapa');
    expect(await screen.findByRole('columnheader', { name: 'Revenue' })).toBeTruthy();
  });

  it('gives a score and a reason for every drift risk, and a number for every week', async () => {
    open('/referrals');
    expect(await listIn('Drift risk · visit first')).toEqual([
      'Dr. V. Naresh · ChandanagarUsed to send 4 a month. None in 52 days.Chance of no more referrals: 86%',
      'Sri Balaji Clinic · NizampetComplained about a bill delay on 2 Nov.Chance of no more referrals: 74%',
      'Dr. S. Haritha · KondapurNew hospital opened 1 km from her clinic.Chance of no more referrals: 61%',
    ]);
    expect(await listIn('Referrals per week · last 8 weeks')).toEqual([
      '93W1',
      '107W2',
      '90W3',
      '121W4',
      '133W5',
      '115W6',
      '146W7',
      '163W8',
    ]);
  });

  it('filters every card by branch and keeps the choice in the address', async () => {
    const router = open('/referrals');
    await choose('kondapur');
    expect(router.state.location.search).toBe('?branch=kondapur');
    expect(screen.getByText(/who send patients to Kondapur/)).toBeTruthy();
    expect(await screen.findByRole('row', { name: /Dr\. R\. Kavitha/ })).toBeTruthy();
    expect(screen.queryByRole('row', { name: /Dr\. K\. Srinivas/ })).toBeNull();
    expect(await screen.findByText('Dr. J. Vinod · Madhapur')).toBeTruthy();
    expect(await screen.findByText('No field visits planned for this branch right now.')).toBeTruthy();
  });

  it('sends the visit plan', async () => {
    open('/referrals');
    const card = await around('4 visits, 23 km, best order to save time.', 'section');
    expect(within(card).getByText('AI visit plan · Ravi · Wednesday')).toBeTruthy();
    expect(within(card).getByText('Confidence 84%')).toBeTruthy();
    expect(within(card).getAllByRole('listitem')).toHaveLength(4);
    fireEvent.click(await within(card).findByRole('button', { name: "Send to Ravi's phone" }));
    expect(await screen.findByText('Visit plan sent.')).toBeTruthy();
    expect(within(card).getByText('Sent')).toBeTruthy();
    expect(within(card).queryByRole('button')).toBeNull();
  });

  it('hides the send button from someone without access to every branch on the route', async () => {
    open(
      '/referrals',
      withWorld((world) => {
        world.me.branchScope = ['nizampet'];
      }),
    );
    expect(await screen.findByText('Mohan Rao')).toBeTruthy();
    expect(await screen.findByText(/^4 visits/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Send to/ })).toBeNull();
  });
});

describe('Approvals centre', () => {
  const tiles = async () => (await screen.findByRole('region', { name: 'Key numbers' })).textContent;
  const rows = () =>
    within(screen.getByRole('table', { name: 'Requests' }))
      .getAllByRole('row')
      .slice(1);
  /** Goes to the Command dashboard through the menu, so the decisions made so far are kept. */
  const openBriefing = () => fireEvent.click(screen.getByRole('link', { name: 'Command dashboard' }));

  it('shows the key numbers, the type counts and the first seven requests', async () => {
    open('/approvals');
    const text = await tiles();
    for (const value of ['Waiting18', '8 need the owner', 'Pass policy13', 'Flagged3', '3 h 20 m']) {
      expect(text).toContain(value);
    }
    const filters = screen.getByRole('group', { name: 'Type of request' });
    expect(
      within(filters)
        .getAllByRole('button')
        .map((chip) => chip.textContent),
    ).toEqual(['All 18', 'Discounts 6', 'Purchases 9', 'Refunds 3']);

    const knee = await screen.findByRole('row', { name: /Knee package/ });
    expect(knee.textContent).toContain('₹3,200Approve · 94%Within 10% limit');
    expect(screen.getByRole('row', { name: /Syringe pumps/ }).textContent).toContain('₹1,80,000');
    expect(rows()).toHaveLength(7);
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(await screen.findByText('Showing 18 of 18')).toBeTruthy();
    expect(rows()).toHaveLength(18);
  });

  it('filters by type and keeps the choice in the address', async () => {
    const router = open('/approvals');
    fireEvent.click(await screen.findByRole('button', { name: 'Refunds 3' }));
    expect(router.state.location.search).toBe('?type=refund');
    await waitFor(() => expect(rows()).toHaveLength(3));
    expect(screen.getByRole('button', { name: 'Refunds 3', pressed: true })).toBeTruthy();
    // The button covers every type, whatever the filter shows.
    expect(screen.getByRole('button', { name: 'Approve all that pass (13)' })).toBeTruthy();
  });

  it('approves a request from the owner queue, and the briefing follows', async () => {
    open('/approvals');
    fireEvent.click(await screen.findByRole('button', { name: /^Approve: Syringe pumps/ }));
    expect(await screen.findByText('Approved: Syringe pumps ×4 · Kadapa ICU')).toBeTruthy();
    expect(screen.queryByRole('row', { name: /Syringe pumps/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Purchases 8' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Approve all that pass (12)' })).toBeTruthy();
    expect(await tiles()).toContain('7 need the owner');
    openBriefing();
    expect(await screen.findByText(/^7 waiting\. 2 pass policy/)).toBeTruthy();
  });

  it('declines a flagged request, and the briefing follows', async () => {
    open('/approvals');
    fireEvent.click(await screen.findByRole('button', { name: /^Decline: Laundry chemicals/ }));
    expect(await screen.findByText('Declined: Laundry chemicals · quarterly')).toBeTruthy();
    expect(await tiles()).toContain('Flagged2');
    openBriefing();
    expect(await screen.findByText(/^7 waiting\. 3 pass policy/)).toBeTruthy();
  });

  it('ignores the second half of a double click', async () => {
    open('/approvals');
    const button = await screen.findByRole('button', { name: /^Approve: Syringe pumps/ });
    fireEvent.click(button, { detail: 2 });
    // Any wrong request would be sent before this one, and would be counted too.
    fireEvent.click(screen.getByRole('button', { name: /^Approve: Knee package/ }), { detail: 1 });
    expect(await screen.findByText(/^Approved: Knee package/)).toBeTruthy();
    expect(await tiles()).toContain('Waiting17');
    expect(screen.getByRole('row', { name: /Syringe pumps/ })).toBeTruthy();
  });

  it('asks before approving everything, and Cancel changes nothing', async () => {
    open('/approvals');
    fireEvent.click(await screen.findByRole('button', { name: 'Approve all that pass (13)' }));
    const dialog = screen.getByRole('dialog', { name: 'Approve 13 requests?' });
    expect(dialog.textContent).toContain('Worth ₹4.6 L in total.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await tiles()).toContain('Waiting18');
  });

  it('approves everything that passes and leaves the rest for a person', async () => {
    open('/approvals');
    fireEvent.click(await screen.findByRole('button', { name: 'Approve all that pass (13)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, approve 13' }));
    expect(await screen.findByText(/^13 requests approved, ₹/)).toBeTruthy();
    expect(await tiles()).toContain('Waiting5');
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Approve all that pass (0)' });
    expect(button.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Refunds 0' }));
    expect(await screen.findByText('Nothing is waiting here.')).toBeTruthy();
    openBriefing();
    expect(await screen.findByText('5 waiting, each needs your decision.')).toBeTruthy();
  });

  it('shows how sure the AI is of a pattern, and asks for quotes', async () => {
    open('/approvals');
    const card = await around('Pattern spotted', 'section');
    expect(within(card).getByText('Confidence 89%')).toBeTruthy();
    fireEvent.click(within(card).getByRole('button', { name: 'Ask for quotes' }));
    expect(await within(card).findByText('Done')).toBeTruthy();
    expect(within(card).queryByRole('button', { name: 'Ask for quotes' })).toBeNull();
  });

  it('jumps to the rules', async () => {
    open('/approvals');
    const rules = await screen.findByRole('region', { name: 'Rules in force' });
    expect(within(rules).getAllByRole('listitem')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Approval rules' }));
    expect(document.activeElement).toBe(rules);
  });

  it('hides every decision from someone who may not decide', async () => {
    open(
      '/approvals',
      withWorld((world) => {
        world.me.permissions = ['approvals.view'];
      }),
    );
    expect(await screen.findByText('Mohan Rao')).toBeTruthy();
    expect(await screen.findByRole('row', { name: /Knee package/ })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'See orders' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^(Approve|Decline)(:| all)/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ask for quotes' })).toBeNull();
  });
});

describe('Accessibility', () => {
  /** The rules of the standard (WCAG 2.1 AA). Colours need a real browser, so they are not checked here. */
  const problems = async () => {
    const { violations } = await axe.run(document, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
      // The language is set in index.html, which these tests do not load.
      rules: { 'color-contrast': { enabled: false }, 'html-has-lang': { enabled: false } },
    });
    return violations.flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html}`));
  };
  const loaded = () =>
    waitFor(() => expect(screen.queryAllByRole('status', { name: 'Loading' })).toHaveLength(0));

  it.each(['/command', '/beds', '/revenue', '/workforce', '/approvals', '/referrals', '/nowhere'])(
    'finds no problems on %s',
    async (path) => {
      open(path);
      await screen.findByText('Mohan Rao');
      await screen.findByRole('heading', { level: 1 });
      await loaded();
      expect(await problems()).toEqual([]);
    },
    20_000,
  );

  it('finds no problems in the Ask panel', async () => {
    open('/approvals');
    fireEvent.click(await screen.findByRole('button', { name: /^Ask Hospimind anything/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Who is absent today?' }));
    await screen.findByText(/rostered staff are not in today/);
    await loaded();
    expect(await problems()).toEqual([]);
  }, 20_000);

  it('names each screen on the browser tab', async () => {
    open('/workforce');
    await waitFor(() => expect(document.title).toBe('Workforce · Hospimind AI'));
    fireEvent.click(screen.getByRole('link', { name: 'Approvals' }));
    await waitFor(() => expect(document.title).toBe('Approvals centre · Hospimind AI'));
  });
});

describe('When there is nothing to show', () => {
  const SCREENS = ['/command', '/beds', '/revenue', '/workforce', '/approvals', '/referrals'];

  it.each(SCREENS)('offers a retry on %s when the API is down, and recovers', async (path) => {
    const working = createMockFetch(createWorld());
    let online = false;
    open(path, (input, init) => (online ? working(input, init) : Promise.reject(new Error('offline'))));
    const loaded = () =>
      waitFor(() => expect(screen.queryAllByRole('status', { name: 'Loading' })).toHaveLength(0));
    await screen.findByRole('heading', { level: 1 });
    await loaded();
    expect(screen.queryByText('Something went wrong on this page')).toBeNull();
    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBeGreaterThan(0);
    online = true;
    for (const alert of alerts) fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryAllByRole('alert')).toHaveLength(0));
    await loaded();
    expect(screen.queryByText('Something went wrong on this page')).toBeNull();
  });

  /** One call answers with an empty list; everything else works as usual. */
  const withEmpty = (path: string, body: unknown): typeof fetch => {
    const working = createMockFetch(createWorld());
    return (input, init) =>
      String(input).includes(path) ? Promise.resolve(Response.json(body)) : working(input, init);
  };

  it.each([
    ['/referrals', '/referrals/weekly', [], 'No referrals in the last 8 weeks.'],
    ['/approvals', '/approvals/rules', [], 'No approval rules are set up yet.'],
    [
      '/workforce',
      '/workforce/staffing-forecast',
      { branchId: 'kukatpally', branchName: 'Kukatpally', columns: [], rows: [] },
      'No staffing forecast for this branch right now.',
    ],
    [
      '/workforce',
      '/workforce/attendance-by-category',
      { shiftLabel: 'Morning shift', items: [] },
      'No staff are rostered at this branch for this shift.',
    ],
    ['/command', '/notifications', { unreadCount: 0, items: [] }, 'No notifications right now.'],
  ])('on %s, says so when %s is empty', async (path, call, body, message) => {
    open(path, withEmpty(call, body));
    expect(await screen.findByText(message)).toBeTruthy();
  });

  it('offers a retry in the notifications list', async () => {
    const working = createMockFetch(createWorld());
    let online = false;
    open('/command', (input, init) =>
      String(input).endsWith('/notifications') && !online
        ? Promise.reject(new Error('offline'))
        : working(input, init),
    );
    const list = (await screen.findByRole('heading', { name: 'Notifications', hidden: true })).parentElement;
    const inList = within(list as HTMLElement);
    const retry = await inList.findByRole('button', { name: 'Try again', hidden: true });
    online = true;
    fireEvent.click(retry);
    expect((await inList.findAllByRole('listitem', { hidden: true })).length).toBeGreaterThan(0);
    expect(inList.queryByText('Could not load this.')).toBeNull();
  });
});

describe('A screen that crashes', () => {
  it('says so and leaves the menu working', async () => {
    // React writes the crash to the console as well, which is expected here.
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const working = createMockFetch(createWorld());
    const router = open('/workforce', (input, init) =>
      String(input).includes('/workforce/attendance-by-category')
        ? Promise.resolve(Response.json({ broken: true }))
        : working(input, init),
    );
    expect(await screen.findByRole('heading', { name: 'Something went wrong on this page' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Approvals' }));
    expect(await screen.findByRole('heading', { name: 'Approvals centre' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/approvals');
    log.mockRestore();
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
});

describe('Ask panel', () => {
  const ICU = 'Which branch will run out of ICU beds first this week?';
  const openPanel = async () => {
    fireEvent.click(await screen.findByRole('button', { name: /^Ask Hospimind anything/ }));
    return screen.getByRole('dialog', { name: 'Ask Hospimind' });
  };
  const type = (panel: HTMLElement, question: string) => {
    fireEvent.change(within(panel).getByRole('textbox', { name: 'Your question' }), {
      target: { value: question },
    });
    fireEvent.click(within(panel).getByRole('button', { name: 'Send' }));
  };

  /** One list item per question. */
  const turnsIn = (panel: HTMLElement) => panel.querySelectorAll('[role=log] > ol > li');

  it('opens and closes with Ctrl K, ready to type', async () => {
    open('/command');
    await screen.findByRole('button', { name: /^Ask Hospimind anything/ });
    const press = () => fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    press();
    const panel = screen.getByRole('dialog', { name: 'Ask Hospimind' });
    expect(document.activeElement).toBe(within(panel).getByRole('textbox', { name: 'Your question' }));
    expect(within(panel).getByText('Illustrative data')).toBeTruthy();
    press();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('answers a suggested question with bars, a reason and a score', async () => {
    open('/command');
    const panel = await openPanel();
    const suggestion = within(panel).getByRole('button', { name: ICU });
    suggestion.focus();
    fireEvent.click(suggestion);
    expect(document.activeElement).toBe(within(panel).getByRole('textbox'));
    const log = within(panel).getByRole('log');
    expect((await within(log).findByText(/^Why: 2 ER admissions expected/)).textContent).toContain(
      'Kondapur will still have 4 ICU beds free.',
    );
    expect(log.textContent).toContain('Nizampet, around Wed 2 PM. Kadapa follows on Thursday.');
    expect(
      within(log)
        .getAllByRole('listitem')
        .slice(1)
        .map((bar) => bar.textContent),
    ).toEqual(['Nizampet100%', 'Kadapa96%', 'Kukatpally92%', 'Proddutur75%', 'Kondapur60%']);
    expect(within(log).getByText('Confidence 91%')).toBeTruthy();
    // It has been asked, so it is not suggested again.
    expect(within(panel).queryByRole('button', { name: ICU })).toBeNull();
    expect(within(panel).getByRole('button', { name: 'Who is absent today?' })).toBeTruthy();
  });

  it('opens a screen from an answer, and keeps the conversation', async () => {
    const router = open('/command');
    const panel = await openPanel();
    fireEvent.click(within(panel).getByRole('button', { name: ICU }));
    fireEvent.click(await within(panel).findByRole('button', { name: 'Plan transfer to Kondapur' }));
    expect(router.state.location.pathname + router.state.location.search).toBe('/beds?branch=nizampet');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByText(/Move 2 stable patients to Kondapur/)).toBeTruthy();
    expect((await openPanel()).textContent).toContain('Nizampet, around Wed 2 PM.');
  });

  it('answers typed questions, also in Telugu, one after the other', async () => {
    open('/command');
    const panel = await openPanel();
    type(panel, '  ఈ నెల ఆదాయం టార్గెట్ చేరుతుందా? ');
    expect(await within(panel).findByText(/Likely between ₹18.8 Cr and ₹20.4 Cr/)).toBeTruthy();
    expect(within(panel).getByText('ఈ నెల ఆదాయం టార్గెట్ చేరుతుందా?').lang).toBe('te');
    expect(within(panel).getByRole<HTMLInputElement>('textbox').value).toBe('');
    type(panel, 'What is the weather?');
    expect(await within(panel).findByText(/^I can answer questions about beds/)).toBeTruthy();
    expect(turnsIn(panel)).toHaveLength(2);
  });

  it('does not send an empty question', async () => {
    open('/command');
    const panel = await openPanel();
    type(panel, '   ');
    fireEvent.submit(within(panel).getByRole('textbox'));
    expect(turnsIn(panel)).toHaveLength(0);
  });

  it('offers a retry when an answer fails, in the same place', async () => {
    const working = createMockFetch(createWorld());
    let online = false;
    open('/command', (input, init) => {
      const asking = String(input).endsWith('/ai/ask');
      return asking && !online ? Promise.reject(new Error('offline')) : working(input, init);
    });
    const panel = await openPanel();
    type(panel, 'Top 5 unpaid claims');
    expect(await within(panel).findByText('Could not get an answer.')).toBeTruthy();
    online = true;
    fireEvent.click(within(panel).getByRole('button', { name: 'Try again' }));
    expect(await within(panel).findByText(/^The top 5 unpaid claims add up to/)).toBeTruthy();
    expect(within(panel).queryByText('Could not get an answer.')).toBeNull();
    expect(turnsIn(panel)).toHaveLength(1);
  });

  it('does not reload the screens behind it, because asking changes nothing', async () => {
    const working = createMockFetch(createWorld());
    const calls: string[] = [];
    open('/command', (input, init) => {
      calls.push(String(input));
      return working(input, init);
    });
    expect(await screen.findByText('2 urgent')).toBeTruthy();
    const panel = await openPanel();
    await waitFor(() => expect(screen.queryAllByRole('status', { name: 'Loading' })).toHaveLength(0));
    calls.length = 0;
    type(panel, 'Who is absent today?');
    expect(await within(panel).findByText(/rostered staff are not in today/)).toBeTruthy();
    expect(calls).toEqual(['http://mock.test/api/v1/ai/ask']);
  });

  it('is not offered to someone who may not ask', async () => {
    open(
      '/command',
      withWorld((world) => {
        world.me.permissions = ['dashboard.view'];
      }),
    );
    expect(await screen.findByText('Mohan Rao')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Ask Hospimind anything/ })).toBeNull();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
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
