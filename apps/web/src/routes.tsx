import { Navigate, type RouteObject } from 'react-router';
import { ApprovalsScreen } from './screens/approvals/ApprovalsScreen';
import { BedsScreen } from './screens/beds/BedsScreen';
import { CommandScreen } from './screens/command/CommandScreen';
import { MessageScreen } from './screens/MessageScreen';
import { ReferralsScreen } from './screens/referrals/ReferralsScreen';
import { RevenueScreen } from './screens/revenue/RevenueScreen';
import { WorkforceScreen } from './screens/workforce/WorkforceScreen';
import { AppShell } from './shell/AppShell';
import { strings } from './strings';

const { notFound } = strings;

/** AppShell draws the sidebar; the matching child is drawn next to it. */
export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/command" replace /> },
      { path: 'command', element: <CommandScreen /> },
      { path: 'beds', element: <BedsScreen /> },
      { path: 'revenue', element: <RevenueScreen /> },
      { path: 'workforce', element: <WorkforceScreen /> },
      { path: 'approvals', element: <ApprovalsScreen /> },
      { path: 'referrals', element: <ReferralsScreen /> },
      { path: '*', element: <MessageScreen title={notFound.title} body={notFound.body} /> },
    ],
  },
];
