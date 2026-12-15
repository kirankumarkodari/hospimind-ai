/** Small simulated changes that make the demo feel live. The clock itself stays at 9:12 AM. */
import { randomInt } from './random';
import { rupees } from './money';
import type { World } from './world';

const ER_MIN = 1;
const ER_MAX = 12;
const SYNC_EVERY_MINUTES = 3;

/** One tick: ER queues move by one, one branch bills a little more, and the last sync ages. */
export function tick(world: World): void {
  const { random } = world;
  const withEr = world.branches.filter((branch) => branch.erWaiting !== null);
  const er = withEr[randomInt(random, 0, withEr.length - 1)];
  if (er?.erWaiting != null) {
    const step = random() < 0.5 ? -1 : 1;
    er.erWaiting = Math.min(ER_MAX, Math.max(ER_MIN, er.erWaiting + step));
  }

  const billing = world.branches[randomInt(random, 0, world.branches.length - 1)];
  if (billing) {
    const added = rupees(randomInt(random, 20, 180) * 100);
    billing.revenueTodayPaise = Math.min(billing.revenueTargetPaise, billing.revenueTodayPaise + added);
  }

  world.lastSyncMinutesAgo = (world.lastSyncMinutesAgo + 1) % SYNC_EVERY_MINUTES;
}

/** Ticks until the returned function is called. `onTick` is where the app refreshes its queries. */
export function startTicks(world: World, onTick: () => void, intervalMs = 45_000): () => void {
  const timer = setInterval(() => {
    tick(world);
    onTick();
  }, intervalMs);
  return () => clearInterval(timer);
}
