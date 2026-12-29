import React from 'react';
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
  const { session, role, activePage, progressSaveError, dismissProgressSaveError } = useLms();

  if (!session || activePage === 'login') {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-brand-ink">
      <TopNav />
      {progressSaveError && role === 'trainee' && (
        <div
          role="alert"
          className="bg-brand-blue text-brand-yellow px-4 sm:px-6 lg:px-8 py-2.5 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-3 no-print"
        >
          <span>{progressSaveError}</span>
          <button
            type="button"
            onClick={dismissProgressSaveError}
            className="underline text-white text-xs"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="flex-1">
        {role === 'trainer' && activePage === 'admin' && <TrainerAdminView />}
        {activePage === 'dashboard' && <DashboardView />}
        {activePage === 'course' && <CoursePageView />}
        {activePage === 'results' && <ResultsReviewPage />}
        {activePage === 'platforms' && <RealPlatformsHubView />}
        {activePage === 'library' && <SopLibraryView />}
        {activePage === 'certification' && <CertificationView />}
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
