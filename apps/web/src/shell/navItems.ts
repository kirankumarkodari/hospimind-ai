import {
  Bed,
  Clock,
  Heart,
  House,
  IndianRupee,
  LayoutDashboard,
  Maximize2,
  SquareCheckBig,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { strings } from '../strings';

export interface NavItem {
  label: string;
  icon: LucideIcon;
  /** Left out for screens that are not part of Phase 0: they show as "Coming soon". */
  to?: string;
}

const { nav } = strings;

export const NAV_ITEMS: readonly NavItem[] = [
  { label: nav.command, icon: LayoutDashboard, to: '/command' },
  { label: nav.beds, icon: Bed, to: '/beds' },
  { label: nav.revenue, icon: IndianRupee, to: '/revenue' },
  { label: nav.workforce, icon: Users, to: '/workforce' },
  { label: nav.approvals, icon: SquareCheckBig, to: '/approvals' },
  { label: nav.housekeeping, icon: House },
  { label: nav.referrals, icon: Maximize2, to: '/referrals' },
  { label: nav.opExperience, icon: Clock },
  { label: nav.afterCare, icon: Heart },
];
