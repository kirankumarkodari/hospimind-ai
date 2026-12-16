import { ToastProvider } from '@hospimind/ui-web';
import { Outlet } from 'react-router';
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
            <Outlet />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
