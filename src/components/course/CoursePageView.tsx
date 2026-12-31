import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CloudUpload,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { MEDIA_ASSETS } from '../../data/media';
import { resolvePageHeroMedia } from '../../services/cmsHelpers';
import { IconBadge, LessonTypeBadge } from '../ui/LucideIconMap';
import {
  CourseBridgeBanner,
  CustomerJourneyStrip,
  HotelDepartmentsDiagram,
  MediaPhoto,
  ProportionalBedSizesDiagram,
  SupplierConnectivityDiagram,
} from '../visuals/EditorialIllustrations';
import { LessonInfographicSlots } from '../visuals/VisualDiagramBlock';
import {
  BilingualTemplatesBox,
  CalloutCard,
  DestinationsCheatSheetDeck,
  ReverseShadowingChecklistSection,
  ShadowingLogSection,
} from './CourseWidgets';
import { LessonQuizGate } from './LessonQuizGate';
import { RealPlatformCard } from './RealPlatformCard';
import { VideoLessonCard } from './VideoLessonCard';

export const CoursePageView: React.FC = () => {
  const {
    state,
    isSavingProgress,
    hasPendingOutbox,
    lastSavedAt,
    saveProgressNow,
    liveModules,
    imageUrlOverrides,
    isStrictLockedView,
    isModuleUnlocked,
    isModuleCompleted,
    isPageUnlocked,
    isPagePassed,
    blockedRouteReason,
    openLessonPage,
    openCurrentActiveStep,
    markNonQuizPageCompleteAndContinue,
    setActivePage,
    unlockBanner,
    dismissUnlockBanner,
  } = useLms();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [flippedCardId, setFlippedCardId] = useState<string | null>(null);
  const [manualSaveLabel, setManualSaveLabel] = useState<string | null>(null);
  const [advanceSaveState, setAdvanceSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    setAdvanceSaveState('idle');
    setManualSaveLabel(null);
  }, [state.activePageId]);

  const handleManualSave = async () => {
    setManualSaveLabel('Saving to cloud...');
    const res = await saveProgressNow();
    if (res.ok) {
      setManualSaveLabel('Saved just now');
    } else if (res.queuedOffline) {
      setManualSaveLabel('Offline — queued for sync');
    } else {
      setManualSaveLabel('Save failed — retry above');
    }
  };

  // HARD ROUTE GUARD: Locked Module / Page Gate Screen (zero locked content leaked in DOM)
  if (blockedRouteReason && isStrictLockedView) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-2xl border-2 border-brand-border bg-white p-8 shadow-elevated text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-brand-blue-tint border border-brand-border mx-auto flex items-center justify-center text-brand-blue">
            <Lock className="w-7 h-7" strokeWidth={1.85} />
          </div>
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-brand-blue-tint text-brand-blue text-xs font-bold">
              Locked Gate
            </span>
            <h1>Access Restricted</h1>
            <p className="text-[17px] text-brand-muted leading-[1.7]">{blockedRouteReason}</p>
          </div>
          <button
            type="button"
            onClick={openCurrentActiveStep}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-yellow text-brand-blue font-bold text-[16px] hover:brightness-95 min-h-[48px]"
          >
            <span>Return to Current Active Page</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const mod =
    liveModules.find(
      (m) => m.id === state.activeModuleId && (!isStrictLockedView || isModuleUnlocked(m.number))
    ) || liveModules[0];

  const page =
    mod.pages.find(
      (p) => p.id === state.activePageId && (!isStrictLockedView || isPageUnlocked(mod.id, p.id))
    ) || mod.pages[0];

  const pageIdx = mod.pages.findIndex((p) => p.id === page.id);
  const prevPage = pageIdx > 0 ? mod.pages[pageIdx - 1] : null;
  const nextPage = pageIdx < mod.pages.length - 1 ? mod.pages[pageIdx + 1] : null;

  const modDoneCount = mod.pages.filter((p) => isPagePassed(mod.id, p.id)).length;
  const modPct = Math.round((modDoneCount / mod.pages.length) * 100);
  const isCompleted = isPagePassed(mod.id, page.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-start gap-8">
        {/* Sticky Collapsible Left Course Sidebar */}
        {sidebarOpen && (
          <aside className="w-80 shrink-0 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-brand-border bg-white shadow-card p-3.5 space-y-3 hidden lg:block no-print">
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">
                Modules 1–9
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 rounded-lg hover:bg-brand-blue-tint text-brand-muted"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {liveModules.map((m) => {
                const unlocked = isModuleUnlocked(m.number);
                const completed = isModuleCompleted(m);

                // STRICT HIDING: Locked modules NEVER render or leak pages/quizzes in DOM
                if (!unlocked) {
                  return (
                    <div
                      key={m.id}
                      aria-disabled="true"
                      className="rounded-xl border border-brand-border bg-brand-blue-tint/40 p-3.5 flex items-start justify-between gap-2 opacity-75"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-brand-muted">
                          Module {m.number} · {m.daysLabel}
                        </div>
                        <div className="text-[15px] font-bold text-brand-muted truncate">
                          {m.title}
                        </div>
                        <div className="text-xs text-brand-muted mt-0.5">
                          Finish Module {m.number - 1} to unlock
                        </div>
                      </div>
                      <Lock className="w-4 h-4 text-brand-muted shrink-0 mt-0.5" strokeWidth={1.85} />
                    </div>
                  );
                }

                const mDone = m.pages.filter((p) => isPagePassed(m.id, p.id)).length;
                const isCurrentMod = m.id === mod.id;

                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3 space-y-2 ${
                      isCurrentMod
                        ? 'border-brand-yellow bg-brand-yellow-soft/30'
                        : 'border-brand-border bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span className="text-xs font-bold text-brand-blue">
                        Module {m.number} · {m.daysLabel}
                      </span>
                      {completed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Done
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-brand-muted">
                          {mDone}/{m.pages.length}
                        </span>
                      )}
                    </div>
                    <div className="text-[15px] font-bold text-brand-blue px-1 leading-snug">
                      {m.title}
                    </div>

                    <div className="space-y-1 pt-1">
                      {m.pages.map((p) => {
                        const active = p.id === page.id;
                        const done = isPagePassed(m.id, p.id);
                        const pageOpen = isPageUnlocked(m.id, p.id);

                        return (
                          <button
                            key={p.id}
                            type="button"
                            disabled={!pageOpen}
                            onClick={() => pageOpen && openLessonPage(m.id, p.id)}
                            className={`w-full text-left px-3 py-2.5 rounded-xl text-[15px] flex items-center justify-between gap-2 transition-all min-h-[48px] ${
                              active
                                ? 'bg-brand-blue text-white font-semibold'
                                : pageOpen
                                ? 'text-brand-ink hover:bg-brand-blue-tint'
                                : 'text-brand-muted/60 cursor-not-allowed'
                            }`}
                          >
                            <span className="truncate">
                              {p.pageNumber}. {p.title}
                            </span>
                            {done ? (
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${
                                  active ? 'text-brand-yellow' : 'text-brand-blue'
                                }`}
                              />
                            ) : !pageOpen ? (
                              <Lock className="w-3.5 h-3.5 shrink-0 opacity-60" />
                            ) : (
                              <span className="w-2.5 h-2.5 rounded-full bg-brand-yellow shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {isStrictLockedView && (
              <div className="pt-3 border-t border-brand-border space-y-2">
                <button
                  type="button"
                  disabled={isSavingProgress}
                  onClick={() => void handleManualSave()}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border bg-brand-blue-tint text-brand-blue text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-brand-blue-soft/60 disabled:opacity-60"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>{isSavingProgress ? 'Saving to cloud...' : 'Save Progress'}</span>
                </button>
                {(manualSaveLabel || hasPendingOutbox || lastSavedAt) && (
                  <div className="text-[11px] text-center font-semibold text-brand-muted">
                    {manualSaveLabel ||
                      (hasPendingOutbox
                        ? 'Save pending — offline queue'
                        : 'Saved just now')}
                  </div>
                )}
              </div>
            )}
          </aside>
        )}

        {/* Spacious Single-Page Reading Stage */}
        <main className="flex-1 min-w-0 max-w-4xl space-y-9">
          {unlockBanner && (
            <div className="rounded-2xl border-2 border-brand-yellow bg-brand-yellow-soft p-5 flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex items-center gap-3 text-brand-blue">
                <Sparkles className="w-5 h-5 shrink-0" />
                <div>
                  <div className="text-[16px] font-bold">
                    Module {unlockBanner.moduleNumber} Unlocked: {unlockBanner.title}
                  </div>
                  <div className="text-sm">Unlocked: {unlockBanner.unlocksLabel}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissUnlockBanner}
                className="px-4 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Top Sub-Page Progress Bar */}
          <div className="space-y-2.5 no-print">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {!sidebarOpen && (
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    className="hidden lg:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-brand-border bg-white text-sm font-bold text-brand-blue hover:border-brand-blue min-h-[48px]"
                  >
                    <PanelLeftOpen className="w-4 h-4" />
                    <span>Show Modules</span>
                  </button>
                )}

                <select
                  value={page.id}
                  onChange={(e) => {
                    const found = mod.pages.find((p) => p.id === e.target.value);
                    if (found && isPageUnlocked(mod.id, found.id)) {
                      openLessonPage(mod.id, found.id);
                    }
                  }}
                  className="lg:hidden px-3.5 py-2.5 rounded-xl border border-brand-border bg-white text-sm font-bold text-brand-blue min-h-[48px]"
                >
                  {mod.pages.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      disabled={!isPageUnlocked(mod.id, p.id)}
                    >
                      {isPageUnlocked(mod.id, p.id) ? '' : '[Locked] '}
                      Page {p.pageNumber}: {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-sm font-bold text-brand-blue ml-auto">
                Module {mod.number} · Page {page.pageNumber} of {mod.pages.length} ({modPct}% passed)
              </div>
            </div>

            <div className="w-full h-2.5 rounded-full bg-brand-blue-tint overflow-hidden">
              <div
                className="h-full bg-brand-yellow transition-all duration-300"
                style={{ width: `${Math.round((page.pageNumber / mod.pages.length) * 100)}%` }}
              />
            </div>
          </div>

          {/* Page Title Card */}
          <div className="rounded-2xl border border-brand-border bg-white p-7 sm:p-9 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-blue-tint text-brand-blue">
                  Week {mod.week} · Module {mod.number} ({mod.daysLabel})
                </span>
                <LessonTypeBadge type={page.type} />
                <span className="text-sm text-brand-muted inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" strokeWidth={1.85} />
                  {page.estimatedMinutes} min
                </span>
              </div>
              {isCompleted && (
                <span className="px-3 py-1 rounded-full bg-brand-blue text-white text-xs font-bold inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-brand-yellow" />
                  Passed
                </span>
              )}
            </div>

            <h1>{page.title}</h1>
            <p className="text-[18px] text-brand-muted leading-[1.75] max-w-3xl">
              {page.summary}
            </p>
          </div>

          {/* Full-Width Hero Photograph Banner (when configured via key or CMS upload/URL) */}
          {(() => {
            const heroMedia = resolvePageHeroMedia(page, imageUrlOverrides);
            if (!heroMedia) return null;
            return (
              <figure className="rounded-2xl border border-brand-border bg-white p-4 shadow-card space-y-2.5">
                <MediaPhoto
                  asset={{
                    key: page.heroImageKey || `${page.id}-hero`,
                    label: page.title,
                    category: 'property',
                    url: heroMedia.url,
                    alt: heroMedia.alt,
                    caption: heroMedia.caption || '',
                  }}
                  urlOverride={heroMedia.url}
                  aspectClass="aspect-[16/8]"
                  badge={mod.daysLabel}
                />
                {heroMedia.caption && (
                  <figcaption className="text-sm text-brand-muted px-2 font-medium">
                    {heroMedia.caption}
                  </figcaption>
                )}
              </figure>
            );
          })()}

          {/* Custom Visual Diagrams Inside Lessons */}
          {page.showHotelDepartmentsDiagram && <HotelDepartmentsDiagram />}
          {page.showBedSizeComparisonDiagram && <ProportionalBedSizesDiagram />}
          {page.showCustomerJourneyIllustration && <CustomerJourneyStrip />}
          {page.showSupplierArchitectureDiagram && <SupplierConnectivityDiagram />}

          {/* Ordered CMS Content Blocks (when customized in Trainer Course Edit mode) */}
          {page.blocks ? (
            page.blocks.map((blk, bIdx) => {
              if (blk.kind === 'section') {
                return (
                  <section
                    key={blk.id}
                    className="rounded-2xl border border-brand-border bg-white p-7 sm:p-9 shadow-card space-y-5"
                  >
                    {blk.heading &&
                      (blk.headingLevel === 'h3' ? (
                        <h3>{blk.heading}</h3>
                      ) : (
                        <h2>{blk.heading}</h2>
                      ))}
                    {blk.paragraphs.map((p, i) => (
                      <p
                        key={i}
                        className="text-[17px] text-brand-ink leading-[1.75] max-w-3xl"
                      >
                        {p}
                      </p>
                    ))}
                    {blk.bullets && blk.bullets.length > 0 &&
                      (blk.listStyle === 'numbered' ? (
                        <ol className="space-y-3 pt-2">
                          {blk.bullets.map((b, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-3 text-[16px] text-brand-ink bg-brand-blue-tint/60 px-5 py-4 rounded-xl leading-[1.7]"
                            >
                              <span className="w-6 h-6 rounded-full bg-brand-blue text-brand-yellow text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {i + 1}
                              </span>
                              <span>{b}</span>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <ul className="space-y-3 pt-2">
                          {blk.bullets.map((b, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-3 text-[16px] text-brand-ink bg-brand-blue-tint/60 px-5 py-4 rounded-xl leading-[1.7]"
                            >
                              <span className="w-2.5 h-2.5 rounded-full bg-brand-yellow mt-2.5 shrink-0" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      ))}
                  </section>
                );
              }

              if (blk.kind === 'table') {
                const isFirstTable =
                  page.blocks?.findIndex((b) => b.kind === 'table') === bIdx;
                return (
                  <React.Fragment key={blk.id}>
                    {isFirstTable && (
                      <LessonInfographicSlots
                        pageId={page.id}
                        position="above-tables"
                      />
                    )}
                    <div
                      className="rounded-2xl border border-brand-border bg-white overflow-hidden shadow-card"
                    >
                      <div className="px-6 py-4 border-b border-brand-border bg-brand-blue-tint font-bold text-[19px] text-brand-blue">
                        {blk.title}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[16px]">
                          <thead className="border-b border-brand-border text-brand-blue bg-white">
                            <tr>
                              {blk.headers.map((h, hi) => (
                                <th key={hi} className="py-4 px-5 font-bold">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-brand-border">
                            {blk.rows.map((row, ri) => (
                              <tr key={ri}>
                                {row.map((cell, ci) => (
                                  <td
                                    key={ci}
                                    className={`py-4 px-5 leading-[1.65] ${
                                      ci === 0 ? 'font-bold text-brand-blue' : 'text-brand-ink'
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </React.Fragment>
                );
              }

              if (blk.kind === 'callout') {
                return (
                  <CalloutCard
                    key={blk.id}
                    type={blk.calloutType}
                    title={blk.title}
                    body={blk.body}
                  />
                );
              }

              if (blk.kind === 'image') {
                return (
                  <figure
                    key={blk.id}
                    className="rounded-2xl border border-brand-border bg-white p-4 shadow-card space-y-2.5"
                  >
                    <MediaPhoto
                      asset={{
                        key: blk.imageKey || blk.id,
                        label: blk.alt || page.title,
                        category: 'property',
                        url: blk.url,
                        alt: blk.alt || page.title,
                        caption: blk.caption || '',
                      }}
                      urlOverride={blk.url}
                      aspectClass="aspect-[16/9]"
                    />
                    {blk.caption && (
                      <figcaption className="text-sm text-brand-muted px-2 font-medium">
                        {blk.caption}
                      </figcaption>
                    )}
                  </figure>
                );
              }

              if (blk.kind === 'video') {
                return <VideoLessonCard key={blk.id} videoId={blk.videoId} />;
              }

              return null;
            })
          ) : (
            <>
              {/* Default Seed Rendering (sections -> tables) */}
              {page.sections?.map((sec) => (
                <section
                  key={sec.heading}
                  className="rounded-2xl border border-brand-border bg-white p-7 sm:p-9 shadow-card space-y-5"
                >
                  <h2>{sec.heading}</h2>
                  {sec.paragraphs.map((p, i) => (
                    <p key={i} className="text-[17px] text-brand-ink leading-[1.75] max-w-3xl">
                      {p}
                    </p>
                  ))}
                  {sec.bullets && (
                    <ul className="space-y-3 pt-2">
                      {sec.bullets.map((b, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-[16px] text-brand-ink bg-brand-blue-tint/60 px-5 py-4 rounded-xl leading-[1.7]"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-brand-yellow mt-2.5 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              {page.tables && page.tables.length > 0 && (
                <LessonInfographicSlots pageId={page.id} position="above-tables" />
              )}

              {page.tables?.map((tbl) => (
                <div
                  key={tbl.title}
                  className="rounded-2xl border border-brand-border bg-white overflow-hidden shadow-card"
                >
                  <div className="px-6 py-4 border-b border-brand-border bg-brand-blue-tint font-bold text-[19px] text-brand-blue">
                    {tbl.title}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[16px]">
                      <thead className="border-b border-brand-border text-brand-blue bg-white">
                        <tr>
                          {tbl.headers.map((h) => (
                            <th key={h} className="py-4 px-5 font-bold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border">
                        {tbl.rows.map((row, ri) => (
                          <tr key={ri}>
                            {row.map((cell, ci) => (
                              <td
                                key={ci}
                                className={`py-4 px-5 leading-[1.65] ${
                                  ci === 0 ? 'font-bold text-brand-blue' : 'text-brand-ink'
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Spacious 2-Column Icon + Photography Cards */}
          {page.iconCards && (
            <section className="space-y-5">
              {page.iconCardsTitle && <h2>{page.iconCardsTitle}</h2>}
              <div className="grid sm:grid-cols-2 gap-6">
                {page.iconCards.map((c) => {
                  const mediaAsset = c.imageKey ? MEDIA_ASSETS[c.imageKey] : undefined;
                  return (
                    <div
                      key={c.title}
                      className="rounded-2xl border border-brand-border bg-white p-6 sm:p-7 shadow-card space-y-3"
                    >
                      {mediaAsset && (
                        <MediaPhoto
                          asset={mediaAsset}
                          urlOverride={imageUrlOverrides[mediaAsset.key]}
                          aspectClass="aspect-[16/10]"
                          className="mb-1"
                        />
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-11 h-11 rounded-xl bg-brand-blue-tint flex items-center justify-center">
                          <IconBadge name={c.iconName} className="w-5 h-5 text-brand-blue" />
                        </div>
                        {c.code && (
                          <span className="px-3 py-1 rounded-lg bg-brand-blue text-brand-yellow font-mono text-xs font-bold">
                            {c.code}
                          </span>
                        )}
                      </div>
                      <h3>{c.title}</h3>
                      {c.subtitle && (
                        <div className="text-sm font-semibold text-brand-muted">{c.subtitle}</div>
                      )}
                      <ul className="space-y-2 text-[16px] text-brand-ink pt-1 leading-relaxed">
                        {c.details.map((d, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-blue mt-2.5 shrink-0" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                      {c.warning && (
                        <div className="rounded-xl bg-brand-yellow-soft border border-brand-yellow p-4 text-[15px] font-semibold text-brand-blue">
                          {c.warning}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 10-Step Lifecycle Cards */}
          {page.lifecycleSteps && (
            <div className="grid sm:grid-cols-2 gap-5">
              {page.lifecycleSteps.map((st) => (
                <div
                  key={st.step}
                  className="rounded-2xl border border-brand-border bg-white p-6 shadow-card flex items-start gap-4"
                >
                  <div className="w-11 h-11 rounded-xl bg-brand-blue text-brand-yellow flex items-center justify-center shrink-0">
                    <IconBadge name={st.iconName} className="w-5 h-5 text-brand-yellow" />
                  </div>
                  <div>
                    <h3 className="text-[19px] font-bold text-brand-blue">{st.title}</h3>
                    <p className="text-[16px] text-brand-ink mt-1 leading-relaxed">{st.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Meal Plan Flashcards */}
          {page.flashcards && (
            <div className="space-y-4">
              <h2>Meal Plan Flashcards (Click to Flip)</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {page.flashcards.map((fc) => {
                  const flipped = flippedCardId === fc.id;
                  return (
                    <button
                      key={fc.id}
                      type="button"
                      onClick={() => setFlippedCardId(flipped ? null : fc.id)}
                      className={`text-left rounded-2xl border p-6 shadow-card min-h-[195px] flex flex-col justify-between transition-all ${
                        flipped
                          ? 'bg-brand-blue text-white border-brand-blue'
                          : 'bg-white text-brand-ink border-brand-border hover:border-brand-blue'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`px-3 py-1 rounded-lg font-mono text-xs font-bold ${
                            flipped
                              ? 'bg-brand-yellow text-brand-blue'
                              : 'bg-brand-blue-tint text-brand-blue'
                          }`}
                        >
                          {fc.code}
                        </span>
                        <RotateCw className="w-4 h-4 opacity-60" />
                      </div>
                      {!flipped ? (
                        <div>
                          <div className="text-[19px] font-bold text-brand-blue">{fc.front}</div>
                          <div className="text-sm text-brand-muted mt-1">
                            Click to flip &amp; view rule
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2 text-[15px] leading-relaxed">
                          <p>{fc.back}</p>
                          <p className="text-brand-yellow font-semibold">Tip: {fc.guzogoTip}</p>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!page.blocks && page.callouts?.map((c, idx) => (
            <CalloutCard key={idx} {...c} />
          ))}

          {page.showDestinationsGuide && <DestinationsCheatSheetDeck />}
          {page.showBilingualTemplates && <BilingualTemplatesBox />}

          <LessonInfographicSlots pageId={page.id} position="inside" />

          {!page.blocks && page.videoIds?.map((vid) => (
            <VideoLessonCard key={vid} videoId={vid} />
          ))}

          {page.platformId && (
            <RealPlatformCard
              platformId={page.platformId}
              mode={page.platformMode || 'both'}
            />
          )}

          {page.showShadowingLog && <ShadowingLogSection />}
          {page.showReverseShadowing && <ReverseShadowingChecklistSection />}

          {page.showFinalExamEntry && (
            <div className="rounded-2xl border-2 border-brand-yellow bg-brand-yellow-soft p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-[22px] font-bold text-brand-blue">
                  Day 15 Certification Exam &amp; Branded Certificate
                </h2>
                <p className="text-[16px] text-brand-ink">
                  Written &amp; Policy (30%) + Real-Platform Practical Verification (50%) + Live CX Rubric (20%).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('certification')}
                className="px-6 py-3 rounded-xl bg-brand-blue text-white text-[16px] font-bold inline-flex items-center gap-2 min-h-[48px]"
              >
                <span>Open Final Certification Exam</span>
                <ArrowRight className="w-4 h-4 text-brand-yellow" />
              </button>
            </div>
          )}

          <LessonInfographicSlots pageId={page.id} position="transition" />

          {(() => {
            const modIdx = liveModules.findIndex((m) => m.id === mod.id);
            const nextMod =
              modIdx >= 0 && modIdx < liveModules.length - 1
                ? liveModules[modIdx + 1]
                : null;
            const showEndOfModuleBridge =
              Boolean(page.courseBridgeText) ||
              (pageIdx === mod.pages.length - 1 && Boolean(nextMod));
            if (!showEndOfModuleBridge) return null;

            const thumbKey =
              nextMod?.thumbnailImageKey ||
              (nextMod?.number === 2
                ? 'roomSuite'
                : nextMod?.number === 3
                ? 'cxSpecialist'
                : nextMod?.number === 4
                ? 'cityBusinessHotel'
                : nextMod?.number === 5
                ? 'cityDubai'
                : nextMod?.number === 6
                ? 'cityIstanbul'
                : nextMod?.number === 7
                ? 'cityLondon'
                : nextMod?.number === 8
                ? 'cityAddis'
                : 'luxuryHotel');
            const thumbAsset = MEDIA_ASSETS[thumbKey];
            const bridgeImg =
              nextMod?.thumbnailImageUrl ||
              imageUrlOverrides[thumbKey] ||
              thumbAsset?.url;

            return (
              <CourseBridgeBanner
                nextTitle={
                  page.courseBridgeText?.nextTitle ||
                  `Up Next: Module ${nextMod?.number} — ${nextMod?.title}`
                }
                nextSubtitle={
                  page.courseBridgeText?.nextSubtitle ||
                  `Pass this module gate to unlock ${mod.unlocksLabel}.`
                }
                imageUrl={bridgeImg}
                imageAlt={thumbAsset?.alt || nextMod?.title}
              />
            );
          })()}

          {/* Mandatory Per-Page Completion & 10-Question Non-Repeating Accordion Flow */}
          {page.quiz && (
            <>
              <LessonQuizGate moduleId={mod.id} pageId={page.id} />
              {isStrictLockedView && (
                <div className="rounded-2xl border border-brand-border bg-brand-blue-tint/50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
                  <span className="text-xs text-brand-muted font-medium">
                    {manualSaveLabel
                      ? manualSaveLabel
                      : hasPendingOutbox
                      ? 'Offline / Save pending — will auto-sync when connected.'
                      : lastSavedAt
                      ? 'Cloud progress synced · Saved just now'
                      : 'Progress automatically backs up to GuzoGo Cloud.'}
                  </span>
                  <button
                    type="button"
                    disabled={isSavingProgress}
                    onClick={() => void handleManualSave()}
                    className="px-4 py-2 rounded-xl border border-brand-border bg-white text-brand-blue text-xs font-bold inline-flex items-center gap-1.5 hover:bg-brand-blue-tint disabled:opacity-60"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>{isSavingProgress ? 'Saving to cloud...' : 'Save Progress'}</span>
                  </button>
                </div>
              )}
            </>
          )}

          {/* Non-quiz Module 9 navigation footer */}
          {!page.quiz && (
            <div className="rounded-2xl border border-brand-border bg-white p-5 flex flex-wrap items-center justify-between gap-4 no-print">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!prevPage}
                  onClick={() => prevPage && openLessonPage(mod.id, prevPage.id)}
                  className="px-5 py-3 rounded-xl border border-brand-border text-[15px] font-bold text-brand-blue disabled:opacity-40 inline-flex items-center gap-2 min-h-[48px]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
                {isStrictLockedView && (
                  <button
                    type="button"
                    disabled={isSavingProgress}
                    onClick={() => void handleManualSave()}
                    className="px-4 py-3 rounded-xl border border-brand-border bg-brand-blue-tint text-brand-blue text-xs font-bold inline-flex items-center gap-1.5 hover:bg-brand-blue-soft/60 disabled:opacity-60 min-h-[48px]"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>{manualSaveLabel || 'Save Progress'}</span>
                  </button>
                )}
              </div>

              {!page.showFinalExamEntry && (
                <button
                  type="button"
                  disabled={isSavingProgress || advanceSaveState === 'saving'}
                  onClick={async () => {
                    setAdvanceSaveState('saving');
                    const ok = await markNonQuizPageCompleteAndContinue(mod.id, page.id);
                    setAdvanceSaveState(ok ? 'saved' : 'idle');
                  }}
                  className="px-6 py-3 rounded-xl bg-brand-yellow text-brand-blue text-[16px] font-bold inline-flex items-center gap-2 min-h-[48px] disabled:opacity-60"
                >
                  <span>
                    {isSavingProgress || advanceSaveState === 'saving'
                      ? 'Saving to cloud...'
                      : advanceSaveState === 'saved'
                      ? 'Saved ✓'
                      : nextPage
                      ? 'Save & Continue to Next Page →'
                      : mod.number < liveModules.length
                      ? 'Save & Go to Next Module →'
                      : 'Save & Open Certification →'}
                  </span>
                  {advanceSaveState === 'idle' && !isSavingProgress && (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
