import { Sidebar } from '@/components/layout/sidebar';
import { Navbar } from '@/components/layout/navbar';
import { AuthGuard } from '@/components/auth/auth-guard';
import { SubscriptionGuard } from '@/components/auth/subscription-guard';
import { WelcomeTrialModal } from '@/components/auth/welcome-trial-modal';
import { MaintenanceBanner } from '@/components/maintenance/maintenance-banner';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <WelcomeTrialModal />
      <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200 w-full max-w-full">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 w-full max-w-full overflow-y-auto overflow-x-hidden">
          <MaintenanceBanner />
          <Navbar />
          <main className="p-3.5 sm:p-6 md:p-8 flex-1 flex flex-col min-w-0 w-full max-w-full">
            <SubscriptionGuard>{children}</SubscriptionGuard>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
