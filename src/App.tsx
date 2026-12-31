import React from 'react';
import { RefreshCw } from 'lucide-react';
import { TrainerAdminView } from './components/admin/TrainerAdminView';
import { LoginPage } from './components/auth/LoginPage';
import { CertificationView } from './components/certification/CertificationView';
import { CoursePageView } from './components/course/CoursePageView';
import { ResultsReviewPage } from './components/course/ResultsReviewPage';
import { DashboardView } from './components/dashboard/DashboardView';
import { TopNav } from './components/layout/TopNav';
import { SopLibraryView } from './components/library/SopLibraryView';
import { RealPlatformsHubView } from './components/platforms/RealPlatformsHubView';
import { LmsProvider, useLms } from './context/LmsContext';

const AppShell: React.FC = () => {
  const {
    session,
    role,
    activePage,
    isHydrated,
    isSavingProgress,
    hasPendingOutbox,
    progressSaveError,
    retryProgressSave,
    dismissProgressSaveError,
  } = useLms();

  if (!session || activePage === 'login') {
    return <LoginPage />;
  }

  const showSyncBanner =
    role === 'trainee' && (Boolean(progressSaveError) || hasPendingOutbox);

  return (
    <div className="min-h-screen flex flex-col bg-white text-brand-ink">
      <TopNav />
      {showSyncBanner && (
        <div
          role="alert"
          className="bg-brand-blue text-brand-yellow px-4 sm:px-6 lg:px-8 py-3 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-3 no-print border-b border-brand-yellow/40"
        >
          <span>
            {progressSaveError ||
              'Offline / Save pending — will auto-sync when connected.'}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={isSavingProgress}
              onClick={() => void retryProgressSave()}
              className="px-3.5 py-1.5 rounded-lg bg-brand-yellow text-brand-blue text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-95 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSavingProgress ? 'animate-spin' : ''}`} />
              <span>{isSavingProgress ? 'Retrying...' : 'Retry Save'}</span>
            </button>
            {progressSaveError && (
              <button
                type="button"
                onClick={dismissProgressSaveError}
                className="underline text-white text-xs"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}
      <div className="flex-1">
        {!isHydrated ? (
          <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-3">
            <RefreshCw className="w-7 h-7 text-brand-blue animate-spin mx-auto" />
            <div className="text-[16px] font-bold text-brand-blue">
              Syncing your latest progress from Supabase...
            </div>
          </div>
        ) : (
          <>
            {role === 'trainer' && activePage === 'admin' && <TrainerAdminView />}
            {activePage === 'dashboard' && <DashboardView />}
            {activePage === 'course' && <CoursePageView />}
            {activePage === 'results' && <ResultsReviewPage />}
            {activePage === 'platforms' && <RealPlatformsHubView />}
            {activePage === 'library' && <SopLibraryView />}
            {activePage === 'certification' && <CertificationView />}
          </>
        )}
      </div>
      <footer className="border-t border-brand-border bg-brand-blue-tint py-6 px-4 text-center text-sm text-brand-muted no-print">
        GuzoGo Academy · International Hotel Booking &amp; CX Specialist LMS · Solget Travel PLC, Addis Ababa
      </footer>
    </div>
  );
};

export function App() {
  return (
    <LmsProvider>
      <AppShell />
    </LmsProvider>
  );
}

export default App;
