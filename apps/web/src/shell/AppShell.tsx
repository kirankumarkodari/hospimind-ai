import { ToastProvider } from '@hospimind/ui-web';
import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { strings } from '../strings';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell() {
  return (
    <ToastProvider>
      {/* Only visible with keyboard focus: one Tab and Enter jumps past the whole menu. */}
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-10 focus:rounded-md focus:bg-surface-cardHover focus:px-4 focus:py-2 focus:font-semibold"
      >
        {strings.skipToContent}
      </a>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="min-w-0 flex-1 px-8 py-6">
          <TopBar />
          <main id="content" tabIndex={-1} className="mt-5 outline-none">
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
