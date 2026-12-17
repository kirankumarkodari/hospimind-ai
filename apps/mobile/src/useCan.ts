import { useGetMe } from '@hospimind/contracts';
import { createCan, type Can } from '@hospimind/domain';

/** `can('alerts.act', 'kadapa')` for the signed-in user. Everything is "no" until the user is known. */
export function useCan(): Can {
  const { data: me } = useGetMe();
  return createCan(me);
}

/** Whether to offer Ask AI. "Yes" until the user is known, so its tab does not jump in after a moment. */
export function useMayAsk(): boolean {
  const { data: me } = useGetMe();
  return !me || createCan(me)('ai.ask');
}
