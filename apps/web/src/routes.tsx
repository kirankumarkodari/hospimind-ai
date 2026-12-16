import { lazy } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { ErrorScreen } from './screens/ErrorScreen';
import { MessageScreen } from './screens/MessageScreen';
import { AppShell } from './shell/AppShell';
import { strings } from './strings';

// Each screen is a separate file, downloaded when it is first opened. AppShell shows a grey box meanwhile.
const CommandScreen = lazy(async () => ({
  default: (await import('./screens/command/CommandScreen')).CommandScreen,
}));
const BedsScreen = lazy(async () => ({
  default: (await import('./screens/beds/BedsScreen')).BedsScreen,
}));
const RevenueScreen = lazy(async () => ({
  default: (await import('./screens/revenue/RevenueScreen')).RevenueScreen,
}));
const WorkforceScreen = lazy(async () => ({
  default: (await import('./screens/workforce/WorkforceScreen')).WorkforceScreen,
}));
const ApprovalsScreen = lazy(async () => ({
  default: (await import('./screens/approvals/ApprovalsScreen')).ApprovalsScreen,
}));
const ReferralsScreen = lazy(async () => ({
  default: (await import('./screens/referrals/ReferralsScreen')).ReferralsScreen,
}));

const { notFound } = strings;

/** AppShell draws the sidebar; the matching child is drawn next to it. */
export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      {
        // Inside AppShell, so the menu still works when a screen breaks.
        errorElement: <ErrorScreen />,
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
    ],
  },
];
