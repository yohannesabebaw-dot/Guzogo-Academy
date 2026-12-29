import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { MEDIA_ASSETS } from '../../data/media';
import { RadioDropdown } from '../ui/RadioDropdown';
import {
  CourseBridgeBanner,
  MediaPhoto,
  WeekHeroIllustration,
} from '../visuals/EditorialIllustrations';

const MODULE_THUMBNAIL_KEYS: Record<number, string> = {
  1: 'heroLobby',
  2: 'roomSuite',
  3: 'cxSpecialist',
  4: 'cityBusinessHotel',
  5: 'cityDubai',
  6: 'cityIstanbul',
  7: 'cityLondon',
  8: 'cityAddis',
  9: 'luxuryHotel',
};

const WEEK_HEADINGS: Record<number, { label: string; subtitle: string; bridgeTitle: string; bridgeSub: string }> = {
  1: {
    label: 'Week 1 · Hospitality, Policies, Customer Support Basics & GuzoGo Flow (Days 1–5)',
    subtitle: 'Modules 1–4: Master product foundations, cancellation math, 12 cities, customer care & supplier architecture.',
    bridgeTitle: 'Transition to Week 2 · Live Operational Platforms',
    bridgeSub: 'Passing Module 4 unlocks real production seats across Call Center Portal, Partner Portal & Amadeus.',
  },
  2: {
    label: 'Week 2 · Real Portal Onboarding & Amadeus Connect (Days 6–10)',
    subtitle: 'Modules 5–7: Operate your live Call Center Portal, Partner Portal, and Amadeus GDS accounts.',
    bridgeTitle: 'Transition to Week 3 · Mastery, Group Logistics & Certification',
    bridgeSub: 'Passing Module 7 unlocks advanced omnichannel escalations, shadowing logs & Day 15 certification.',
  },
  3: {
    label: 'Week 3 · Advanced CX, Shadowing & Final Certification (Days 11–15)',
    subtitle: 'Modules 8–9: Omnichannel templates, group rooming math, shadowing & branded certification.',
    bridgeTitle: 'Final Milestone · Certified GuzoGo Specialist',
    bridgeSub: 'Complete Modules 1–8 and score >= 90% (with 100% policy/payment accuracy) to graduate.',
  },
};

export const DashboardView: React.FC = () => {
  const {
    metrics,
    liveModules,
    imageUrlOverrides,
    isModuleCompleted,
    isModuleUnlocked,
    isPagePassed,
    isStrictLockedView,
    currentActiveTarget,
    openLessonPage,
    openCurrentActiveStep,
  } = useLms();

  const [weekFilter, setWeekFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');

  const activePageObj =
    currentActiveTarget.module.pages.find(
      (p) => p.id === currentActiveTarget.pageId
    ) || currentActiveTarget.module.pages[0];

  const filteredModules = useMemo(() => {
    return liveModules.filter((mod) => {
      if (weekFilter !== 'all' && String(mod.week) !== weekFilter) return false;
      const completed = isModuleCompleted(mod);
      const unlocked = isModuleUnlocked(mod.number);
      if (stateFilter === 'completed' && !completed) return false;
      if (stateFilter === 'unlocked' && (!unlocked || completed)) return false;
      if (stateFilter === 'locked' && unlocked) return false;
      return true;
    });
  }, [weekFilter, stateFilter, isModuleCompleted, isModuleUnlocked]);

  const kpiCards = [
    {
      label: 'Overall %',
      value: `${metrics.overallProgressPct}%`,
      sub: `${metrics.completedModulesCount}/9 modules`,
      icon: <BookOpen className="w-5 h-5 text-brand-blue" strokeWidth={1.85} />,
    },
    {
      label: 'Current Module',
      value: `Module ${metrics.currentModuleNumber}`,
      sub: currentActiveTarget.module.daysLabel,
      icon: <Unlock className="w-5 h-5 text-brand-blue" strokeWidth={1.85} />,
    },
    {
      label: 'Pages Passed',
      value: `${metrics.pagesPassedCount}/${metrics.totalPagesCount}`,
      sub: '10-question checks',
      icon: <CheckCircle2 className="w-5 h-5 text-brand-blue" strokeWidth={1.85} />,
    },
    {
      label: 'Avg Quiz Score',
      value: metrics.avgQuizScore ? `${metrics.avgQuizScore}%` : '—',
      sub: 'Pass >= 80% / 100%',
      icon: <ShieldCheck className="w-5 h-5 text-brand-blue" strokeWidth={1.85} />,
    },
    {
      label: 'Platform Accounts Ready',
      value: `${metrics.accountsReadyCount}/3`,
      sub: metrics.readinessLabel,
      icon: <KeyRound className="w-5 h-5 text-brand-blue" strokeWidth={1.85} />,
      highlight: true,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <section className="rounded-2xl bg-brand-blue text-white p-6 sm:p-9 shadow-elevated">
        <div className="grid lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-3">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-brand-yellow">
              Solget Travel PLC · Addis Ababa Onboarding
            </div>
            <h1 className="text-2xl sm:text-[34px] font-bold text-white leading-tight">
              International Hotel Booking &amp; CX Specialist Academy
            </h1>
            <p className="text-[17px] text-white/85 leading-[1.7] max-w-2xl">
              Textbook-grade lessons, verified video walkthroughs, 10-question mastery checks,
              live portal onboarding, and bilingual English/Amharic CX certification.
            </p>
            <div className="pt-1 flex items-center gap-3 text-xs font-semibold text-white/80">
              <span>Overall Progress: {metrics.overallProgressPct}%</span>
              <span>·</span>
              <span>Status: {metrics.readinessLabel}</span>
            </div>
          </div>

          <div className="bg-white text-brand-ink rounded-2xl p-6 shadow-card border border-brand-border space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-brand-muted">
                Continue Learning
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-brand-yellow text-brand-blue font-bold">
                M{currentActiveTarget.module.number} · Page {activePageObj.pageNumber}
              </span>
            </div>
            <div>
              <h2 className="text-[19px] font-bold text-brand-blue leading-snug">
                {activePageObj.title}
              </h2>
              <p className="text-sm text-brand-muted mt-1 flex items-center gap-1.5">
                <Clock className="w-4 h-4" strokeWidth={1.85} />
                {activePageObj.type} · {activePageObj.estimatedMinutes} min
              </p>
            </div>
            <button
              type="button"
              onClick={openCurrentActiveStep}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-yellow text-brand-blue font-bold text-[15px] hover:brightness-95 transition-all min-h-[48px]"
            >
              <span>Continue Learning</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-2xl p-5 border shadow-card ${
              kpi.highlight
                ? 'bg-brand-yellow-soft border-brand-yellow'
                : 'bg-white border-brand-border'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-brand-muted">{kpi.label}</span>
              <div className="w-8 h-8 rounded-lg bg-brand-blue-tint flex items-center justify-center">
                {kpi.icon}
              </div>
            </div>
            <div className="text-2xl font-bold text-brand-blue">{kpi.value}</div>
            <div className="text-xs text-brand-muted mt-1">{kpi.sub}</div>
          </div>
        ))}
      </section>

      <section className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2>Week 1 → Week 3 Onboarding Pathway</h2>
            <p className="text-[16px] text-brand-muted mt-1">
              {isStrictLockedView
                ? 'Each module unlocks sequentially after passing every page’s 10-question check.'
                : 'Trainer View override active — all 9 modules visible for review.'}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 w-full lg:w-auto lg:min-w-[440px]">
            <RadioDropdown
              label="Filter by Week"
              value={weekFilter}
              onChange={setWeekFilter}
              options={[
                { value: 'all', label: 'All Weeks (Weeks 1–3)' },
                { value: '1', label: 'Week 1 · Foundations (Modules 1–4)' },
                { value: '2', label: 'Week 2 · Real Platforms (Modules 5–7)' },
                { value: '3', label: 'Week 3 · CX & Cert (Modules 8–9)' },
              ]}
            />
            <RadioDropdown
              label="Module State"
              value={stateFilter}
              onChange={setStateFilter}
              options={[
                { value: 'all', label: 'All States' },
                { value: 'unlocked', label: 'Current / Unlocked' },
                { value: 'completed', label: 'Completed' },
                { value: 'locked', label: 'Locked' },
              ]}
            />
          </div>
        </div>

        <div className="space-y-6">
          {filteredModules.map((mod, idx) => {
            const completed = isModuleCompleted(mod);
            const unlocked = isModuleUnlocked(mod.number);
            const prevWeek = idx > 0 ? filteredModules[idx - 1].week : null;
            const showWeekHeader = prevWeek !== mod.week;
            const thumbKey = mod.thumbnailImageKey || MODULE_THUMBNAIL_KEYS[mod.number] || 'heroLobby';
            const thumbAsset = MEDIA_ASSETS[thumbKey] || MEDIA_ASSETS.heroLobby;
            const thumbUrlOverride = mod.thumbnailImageUrl || imageUrlOverrides[thumbKey];

            const cardContent = !unlocked ? (
              <div
                aria-disabled="true"
                className="rounded-2xl border border-brand-border bg-brand-blue-tint/40 p-5 flex flex-wrap items-center justify-between gap-4 opacity-85"
              >
                <div className="flex items-center gap-4">
                  <div className="w-24 h-16 rounded-xl overflow-hidden relative shrink-0 border border-brand-border opacity-60 hidden sm:block">
                    <MediaPhoto
                      asset={thumbAsset}
                      urlOverride={thumbUrlOverride}
                      aspectClass="w-full h-full"
                    />
                    <div className="absolute inset-0 bg-[#1E1C67]/45 flex items-center justify-center">
                      <Lock className="w-5 h-5 text-white" strokeWidth={2} />
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl border border-brand-border bg-white flex items-center justify-center text-brand-muted sm:hidden">
                    <Lock className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-brand-muted">
                      Week {mod.week} · Module {mod.number} ({mod.daysLabel})
                    </div>
                    <div className="text-[18px] font-bold text-brand-muted">
                      {mod.title}
                    </div>
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-full border border-brand-border bg-white text-xs font-semibold text-brand-muted inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Finish Module {mod.number - 1} to unlock
                </span>
              </div>
            ) : (
              (() => {
                const doneCount = mod.pages.filter((p) => isPagePassed(mod.id, p.id)).length;
                const pct = Math.round((doneCount / mod.pages.length) * 100);
                const nextStep =
                  mod.pages.find((p) => !isPagePassed(mod.id, p.id)) || mod.pages[0];

                return (
                  <div
                    className={`rounded-2xl bg-white overflow-hidden shadow-card transition-all border-2 ${
                      completed ? 'border-brand-border' : 'border-brand-yellow'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-stretch">
                      {/* Distinct Module Visual Header Thumbnail with subtle #1E1C67 bottom gradient */}
                      <div className="md:w-56 shrink-0 relative bg-brand-blue-tint">
                        <MediaPhoto
                          asset={thumbAsset}
                          urlOverride={thumbUrlOverride}
                          aspectClass="aspect-[16/10] md:aspect-auto md:h-full"
                          className="rounded-none border-0"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1E1C67]/85 via-[#1E1C67]/20 to-transparent flex items-end p-4">
                          <span className="text-xs font-bold text-[#EFC61D]">
                            Module {mod.number} · {mod.daysLabel}
                          </span>
                        </div>
                      </div>

                      <div className="p-6 flex-1 flex flex-col md:flex-row md:items-center justify-between gap-5">
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-blue-tint text-brand-blue">
                              Week {mod.week} · {mod.pages.length} Pages
                            </span>
                            {completed ? (
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue text-white inline-flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-brand-yellow" />
                                Completed
                              </span>
                            ) : (
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-yellow text-brand-blue inline-flex items-center gap-1">
                                <Award className="w-3.5 h-3.5" />
                                Active · Unlocked
                              </span>
                            )}
                            <span className="text-sm text-brand-muted">
                              {doneCount}/{mod.pages.length} pages ({pct}%)
                            </span>
                          </div>

                          <h3>{mod.title}</h3>
                          <p className="text-[16px] text-brand-muted leading-relaxed">
                            {mod.subtitle}
                          </p>

                          <div className="w-full max-w-md h-2 rounded-full bg-brand-blue-tint overflow-hidden">
                            <div
                              className="h-full bg-brand-yellow transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openLessonPage(mod.id, nextStep.id)}
                          className={`px-5 py-3 rounded-xl text-[15px] font-bold inline-flex items-center justify-center gap-2 shrink-0 min-h-[48px] transition-all ${
                            completed
                              ? 'bg-brand-blue text-white hover:bg-brand-blue-dark'
                              : 'bg-brand-yellow text-brand-blue hover:brightness-95'
                          }`}
                        >
                          <span>{completed ? 'Review Module' : 'Open Module'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()
            );

            const weekMeta = WEEK_HEADINGS[mod.week];
            const isEndOfWeek =
              (mod.week === 1 && mod.number === 4) || (mod.week === 2 && mod.number === 7);

            return (
              <React.Fragment key={mod.id}>
                {showWeekHeader && weekMeta && (
                  <div className="rounded-2xl border border-brand-border bg-brand-blue-tint p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5 mt-2">
                    <div className="space-y-1">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue text-brand-yellow">
                        Week {mod.week} Milestone Track
                      </span>
                      <h3 className="text-[20px] font-bold text-brand-blue">{weekMeta.label}</h3>
                      <p className="text-[15px] text-brand-muted">{weekMeta.subtitle}</p>
                    </div>
                    <WeekHeroIllustration week={mod.week} className="w-44 h-auto shrink-0" />
                  </div>
                )}

                {cardContent}

                {isEndOfWeek && weekMeta && (
                  <CourseBridgeBanner
                    nextTitle={weekMeta.bridgeTitle}
                    nextSubtitle={weekMeta.bridgeSub}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>
    </div>
  );
};
