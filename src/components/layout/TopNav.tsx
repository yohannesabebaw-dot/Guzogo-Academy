import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Eye,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AppPage, useLms } from '../../context/LmsContext';

export const TopNav: React.FC = () => {
  const {
    session,
    role,
    isTrainerPreviewMode,
    exitTrainerPreviewToAdmin,
    signOut,
    isCertificationUnlocked,
    activePage,
    setActivePage,
    metrics,
  } = useLms();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!session) return null;

  const navItems: { id: AppPage; label: string; icon: React.ReactNode; locked?: boolean }[] =
    role === 'trainer' && activePage === 'admin'
      ? [
          {
            id: 'admin',
            label: 'Trainer Workspace',
            icon: <ShieldCheck className="w-4 h-4" />,
          },
        ]
      : [
          { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
          { id: 'course', label: 'My Course', icon: <BookOpen className="w-4 h-4" /> },
          { id: 'library', label: 'Reference Library', icon: <FileText className="w-4 h-4" /> },
          {
            id: 'certification',
            label: 'Certification',
            icon: isCertificationUnlocked ? (
              <Award className="w-4 h-4" />
            ) : (
              <Lock className="w-4 h-4" />
            ),
            locked: !isCertificationUnlocked,
          },
        ];

  const go = (page: AppPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-brand-border no-print">
      {/* Persistent Trainer Preview Banner */}
      {isTrainerPreviewMode && (
        <div className="bg-brand-yellow text-brand-blue px-4 sm:px-6 lg:px-8 py-2.5 text-sm font-bold flex flex-wrap items-center justify-between gap-3 border-b border-brand-blue/20">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 shrink-0" />
            <span>Trainer Preview — Progress Not Saved</span>
          </div>
          <button
            type="button"
            onClick={exitTrainerPreviewToAdmin}
            className="px-4 py-1.5 rounded-lg bg-brand-blue text-white text-xs font-bold hover:bg-brand-blue-dark"
          >
            Back to Trainer Workspace (/admin)
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-[72px] flex items-center justify-between gap-4">
          {/* Official GuzoGo Logo + Academy Pill */}
          <button
            type="button"
            onClick={() => go(role === 'trainer' && !isTrainerPreviewMode ? 'admin' : 'dashboard')}
            className="flex items-center gap-3 text-left shrink-0"
          >
            <img
              src="/guzogo-logo.png"
              alt="GuzoGo"
              className="h-11 w-auto object-contain"
            />
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-yellow text-brand-blue">
              Academy
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-[15px] font-semibold transition-all min-h-[44px] ${
                    active
                      ? 'bg-brand-blue text-white shadow-sm'
                      : item.locked
                      ? 'text-brand-muted/75 hover:bg-brand-blue-tint'
                      : 'text-brand-muted hover:text-brand-blue hover:bg-brand-blue-tint'
                  }`}
                >
                  <span className={active ? 'text-brand-yellow' : ''}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Authenticated User Pill + Sign Out */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-brand-blue-tint border border-brand-border text-xs">
              <span
                className={`px-2 py-0.5 rounded-md font-bold uppercase ${
                  role === 'trainer'
                    ? 'bg-brand-blue text-brand-yellow'
                    : 'bg-brand-yellow text-brand-blue'
                }`}
              >
                {role}
              </span>
              <span className="font-semibold text-brand-blue truncate max-w-[175px]">
                {session.email}
              </span>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-brand-border text-xs sm:text-sm font-bold text-brand-blue hover:bg-brand-blue-tint min-h-[40px]"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl border border-brand-border text-brand-blue"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Slim Global Progress Strip for Trainees */}
      {role === 'trainee' && (
        <div className="w-full h-1 bg-brand-blue-tint">
          <div
            className="h-full bg-brand-yellow transition-all duration-300"
            style={{ width: `${metrics.overallProgressPct}%` }}
          />
        </div>
      )}

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-brand-border bg-white px-4 py-3 space-y-1.5">
          <div className="px-4 py-2 rounded-xl bg-brand-blue-tint text-xs font-bold text-brand-blue">
            Signed in as: {session.email} ({role})
          </div>
          {navItems.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[15px] font-semibold min-h-[48px] ${
                  active ? 'bg-brand-blue text-white' : 'text-brand-ink hover:bg-brand-blue-tint'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
