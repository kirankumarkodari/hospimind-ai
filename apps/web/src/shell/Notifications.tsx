import { useGetNotifications, type Notification } from '@hospimind/contracts';
import { formatTime, parseIso } from '@hospimind/domain';
import { Button, StatusDot } from '@hospimind/ui-web';
import { Bell } from 'lucide-react';
import { useId, useRef } from 'react';
import { Link } from 'react-router';
import { strings } from '../strings';

/**
 * The bell and its list. The list is a browser "popover": the browser itself opens it above the
 * page and closes it on Escape or a click elsewhere.
 */
export function Notifications({ className }: { className: string }) {
  const query = useGetNotifications();
  const { data } = query;
  const listId = useId();
  const list = useRef<HTMLDivElement>(null);
  const unread = data?.unreadCount ?? 0;

  return (
    <>
      <button
        type="button"
        popoverTarget={listId}
        aria-label={unread > 0 ? strings.topBar.unread(unread) : strings.topBar.notifications}
        className={`${className} relative grid w-12 shrink-0 cursor-pointer place-items-center hover:border-teal-400`}
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 && <StatusDot tone="warning" className="absolute top-3 right-3" />}
      </button>
      <div
        ref={list}
        id={listId}
        popover="auto"
        className="absolute inset-auto top-20 right-8 w-88 rounded-lg border border-line-strong bg-surface-card p-2 text-ink-primary shadow-lg"
      >
        <h2 className="px-3 py-2 font-display text-md font-semibold">{strings.topBar.notifications}</h2>
        {query.isPending && <p className="px-3 py-2 text-ink-secondary">{strings.loading}</p>}
        {query.isLoadingError && (
          <div className="px-3 py-2">
            <p className="mb-3">{strings.loadFailed}</p>
            <Button onClick={() => void query.refetch()} disabled={query.isFetching}>
              {strings.tryAgain}
            </Button>
          </div>
        )}
        {data?.items.length === 0 && (
          <p className="px-3 py-2 text-ink-secondary">{strings.topBar.noNotifications}</p>
        )}
        <ul>
          {data?.items.map((item) => (
            <li key={item.id}>
              {item.link ? (
                <Link
                  to={item.link}
                  onClick={() => list.current?.hidePopover()}
                  className="block rounded-md hover:bg-surface-cardHover"
                >
                  <Entry {...item} />
                </Link>
              ) : (
                <Entry {...item} />
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

function Entry({ title, body, createdAt, read }: Notification) {
  return (
    <div className="px-3 py-2">
      <p className="flex items-baseline gap-2">
        {!read && <StatusDot tone="warning" />}
        <span className={read ? '' : 'font-semibold'}>{title}</span>
        <span className="ml-auto shrink-0 text-xs text-ink-secondary">{formatTime(parseIso(createdAt))}</span>
      </p>
      <p className="mt-0.5 text-xs text-ink-secondary">{body}</p>
    </div>
  );
}
