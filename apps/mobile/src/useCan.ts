import { useGetMe } from '@hospimind/contracts';
import { createCan, type Can } from '@hospimind/domain';

/** `can('alerts.act', 'kadapa')` for the signed-in user. Everything is "no" until the user is known. */
export function useCan(): Can {
  const { data: me } = useGetMe();
  return createCan(me);
}
