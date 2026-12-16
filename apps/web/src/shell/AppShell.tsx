import { ToastProvider } from '@hospimind/ui-web';
import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { strings } from '../strings';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell() {
  return (
    <ToastProvider>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="min-w-0 flex-1 px-8 py-6">
          <TopBar />
          <main className="mt-5">
            <Suspense fallback={<ScreenLoading />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}

/** Shown for a moment while the file of a screen is downloaded. */
function ScreenLoading() {
  return (
    <div
      role="status"
      aria-label={strings.loading}
      className="h-96 animate-pulse rounded-xl bg-surface-card motion-reduce:animate-none"
    />
  );
}
