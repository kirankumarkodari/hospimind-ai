import { useGetBranches, useGetMe, useGetNetworkHealth } from '@hospimind/contracts';
import { brand } from '@hospimind/tokens';
import { Badge } from '@hospimind/ui-web';
import { Sparkle } from 'lucide-react';
import { NavLink } from 'react-router';
import { isMock } from '../apiMode';
import { strings } from '../strings';
import { Logo } from './Logo';
import { NAV_ITEMS, type NavItem } from './navItems';

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen w-58 shrink-0 flex-col overflow-y-auto border-r border-line-subtle bg-surface-sidebar px-3.5 py-5">
      <BrandHeader />
      <nav aria-label={strings.nav.label} className="mt-6 mb-6">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <li key={item.label}>
              <NavEntry {...item} />
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto flex flex-col gap-4">
        <WatchingCard />
        <UserFooter />
      </div>
    </aside>
  );
}

function BrandHeader() {
  const { data: me } = useGetMe();
  const { data: branches } = useGetBranches();
  return (
    <div className="flex items-center gap-2.5 pl-2">
      <Logo />
      <div>
        <p className="font-display text-lg leading-tight font-semibold">
          {brand.name} <span className="text-orange-400">{brand.suffix}</span>
        </p>
        {/* The fixed height keeps the menu from jumping when the names arrive. */}
        <p className="h-4 text-xs whitespace-nowrap text-ink-secondary">
          {me && branches && strings.tenant(me.tenantName, branches.length)}
        </p>
      </div>
    </div>
  );
}

const ENTRY = 'flex h-10.5 items-center gap-3 rounded-md border-l-2 px-3';

function NavEntry({ label, icon: Icon, to }: NavItem) {
  if (!to) {
    return (
      <span aria-disabled="true" className={`${ENTRY} cursor-not-allowed border-transparent text-ink-muted`}>
        <Icon className="size-4.5 shrink-0" aria-hidden="true" />
        <span className="leading-tight">
          {label}
          <span className="block text-xs">{strings.comingSoon}</span>
        </span>
      </span>
    );
  }
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `${ENTRY} ${
          isActive
            ? 'border-teal-400 bg-linear-to-r from-teal-900 to-transparent font-semibold text-ink-primary'
            : 'border-transparent text-ink-secondary hover:bg-surface-card hover:text-ink-primary'
        }`
      }
    >
      <Icon className="size-4.5 shrink-0" aria-hidden="true" />
      {label}
    </NavLink>
  );
}

function WatchingCard() {
  const { data } = useGetNetworkHealth();
  if (!data) return null;
  return (
    <section className="rounded-lg border border-line-ai bg-linear-to-br from-orange-900 to-surface-raised to-60% p-3">
      <h2 className="flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-orange-300">
        <Sparkle className="size-3.5 fill-current" aria-hidden="true" />
        {strings.watching.title}
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed">
        {strings.watching.body(data.modelsLive, data.lastSyncMinutesAgo)}
      </p>
      {isMock && <Badge className="mt-2.5">{strings.illustrativeData}</Badge>}
    </section>
  );
}

function UserFooter() {
  const { data: me } = useGetMe();
  if (!me) return null;
  return (
    <div className="flex items-center gap-2.5 px-2">
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-pill bg-teal-500 font-bold text-ink-inverse"
      >
        {me.initials}
      </span>
      <div className="leading-tight">
        <p className="font-semibold">{me.name}</p>
        <p className="text-xs text-ink-secondary">{me.title}</p>
      </div>
    </div>
  );
}
