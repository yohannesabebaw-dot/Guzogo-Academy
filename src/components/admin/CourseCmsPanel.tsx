import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Image as ImageIcon,
  List,
  MessageSquare,
  Plus,
  RotateCcw,
  Save,
  Table as TableIcon,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { MEDIA_ASSETS } from '../../data/media';
import { REAL_PLATFORMS } from '../../data/platforms';
import {
  deepClone,
  extractEditableBlocksFromPage,
  extractYouTubeVideoId,
  resolvePageHeroMedia,
  uploadCourseImageAsset,
} from '../../services/cmsHelpers';
import {
  CourseModule,
  LessonContentBlock,
  LessonPage,
  LessonType,
  VideoResource,
  WeekNumber,
} from '../../types/lms';
import { CalloutCard } from '../course/CourseWidgets';
import { LessonTypeBadge } from '../ui/LucideIconMap';
import { RadioDropdown } from '../ui/RadioDropdown';
import { CourseBridgeBanner, MediaPhoto } from '../visuals/EditorialIllustrations';
import {
  DIAGRAM_ASSET_REGISTRY,
  LessonInfographicSlots,
} from '../visuals/VisualDiagramBlock';

export const CourseCmsPanel: React.FC = () => {
  const {
    liveModules,
    liveQuestionBanks,
    liveVideos,
    privateVideoUrls,
    setPrivateVideoUrl,
    imageUrlOverrides,
    platformUrlOverrides,
    hasCmsCourseOverrides,
    saveCmsModules,
    resetCmsPageToDefault,
    resetAllCmsModulesToDefault,
    upsertVideoResource,
    setPlatformUrlOverride,
    setImageUrlOverride,
    enterTrainerPreview,
  } = useLms();

  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    () => liveModules[0]?.id || 'm1'
  );
  const [selectedPageId, setSelectedPageId] = useState<string>(
    () => liveModules[0]?.pages[0]?.id || 'm1-p1'
  );

  // Draft working state inside Edit / Preview
  const [draftModules, setDraftModules] = useState<CourseModule[]>(() =>
    deepClone(liveModules)
  );
  const [draftVideos, setDraftVideos] = useState<Record<string, VideoResource>>(() =>
    deepClone(liveVideos)
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [showGlobalSettings, setShowGlobalSettings] = useState(false);

  // Sync draft with live store whenever there are no pending unsaved edits
  useEffect(() => {
    if (!hasUnsavedChanges) {
      setDraftModules(deepClone(liveModules));
      setDraftVideos(deepClone(liveVideos));
    }
  }, [liveModules, liveVideos, hasUnsavedChanges]);

  const activeModule = useMemo(
    () => draftModules.find((m) => m.id === selectedModuleId) || draftModules[0],
    [draftModules, selectedModuleId]
  );

  const activePage = useMemo(() => {
    if (!activeModule) return undefined;
    return (
      activeModule.pages.find((p) => p.id === selectedPageId) || activeModule.pages[0]
    );
  }, [activeModule, selectedPageId]);

  useEffect(() => {
    if (activeModule && activeModule.pages.length > 0) {
      if (!activeModule.pages.some((p) => p.id === selectedPageId)) {
        setSelectedPageId(activeModule.pages[0].id);
      }
    }
  }, [activeModule, selectedPageId]);

  const activeBlocks = useMemo(() => {
    if (!activePage) return [];
    return extractEditableBlocksFromPage(activePage);
  }, [activePage]);

  const markDirty = () => {
    setHasUnsavedChanges(true);
    setSaveToast(null);
  };

  const mutateModules = (updater: (prev: CourseModule[]) => CourseModule[]) => {
    setDraftModules((prev) => updater(deepClone(prev)));
    markDirty();
  };

  const mutateCurrentModule = (updater: (mod: CourseModule) => void) => {
    if (!activeModule) return;
    mutateModules((prev) => {
      const target = prev.find((m) => m.id === activeModule.id);
      if (target) updater(target);
      return prev;
    });
  };

  const mutateCurrentPage = (updater: (page: LessonPage) => void) => {
    if (!activeModule || !activePage) return;
    mutateModules((prev) => {
      const mod = prev.find((m) => m.id === activeModule.id);
      const pg = mod?.pages.find((p) => p.id === activePage.id);
      if (pg) updater(pg);
      return prev;
    });
  };

  const mutateCurrentPageBlocks = (
    updater: (blocks: LessonContentBlock[]) => LessonContentBlock[]
  ) => {
    if (!activePage) return;
    const base = extractEditableBlocksFromPage(activePage);
    const nextBlocks = updater(base);
    mutateCurrentPage((pg) => {
      pg.blocks = nextBlocks;
      pg.videoIds = nextBlocks
        .filter((b): b is Extract<LessonContentBlock, { kind: 'video' }> => b.kind === 'video')
        .map((b) => b.videoId);
    });
  };

  const handleSaveChanges = () => {
    // Normalize module numbers and page numbers before persisting
    const normalized = deepClone(draftModules).map((m, mi) => ({
      ...m,
      number: mi + 1,
      pages: m.pages.map((p, pi) => ({
        ...p,
        moduleId: m.id,
        pageNumber: pi + 1,
      })),
    }));

    Object.values(draftVideos).forEach((v) => {
      const original = liveVideos[v.id];
      if (!original || JSON.stringify(original) !== JSON.stringify(v)) {
        upsertVideoResource(v);
      }
    });

    saveCmsModules(normalized);
    setHasUnsavedChanges(false);
    setSaveToast('Saved! Changes are now live in Preview, Students, and Trainee View.');
  };

  const handleDiscardChanges = () => {
    setDraftModules(deepClone(liveModules));
    setDraftVideos(deepClone(liveVideos));
    setHasUnsavedChanges(false);
    setSaveToast('Unsaved draft changes discarded.');
  };

  const handleResetPageToDefault = () => {
    if (!activeModule || !activePage) return;
    resetCmsPageToDefault(activeModule.id, activePage.id);
    setHasUnsavedChanges(false);
    setSaveToast(`Reset "${activePage.title}" back to default seed content.`);
  };

  // Module Management
  const handleAddModule = () => {
    const num = draftModules.length + 1;
    const newModId = `m${Date.now()}`;
    const newPageId = `${newModId}-p1`;
    const newMod: CourseModule = {
      id: newModId,
      number: num,
      week: 3,
      daysLabel: `Day ${14 + num}`,
      title: `New Custom Module ${num}`,
      subtitle: 'Describe what specialists master in this module.',
      unlocksLabel: 'Next Onboarding Step',
      pages: [
        {
          id: newPageId,
          moduleId: newModId,
          pageNumber: 1,
          title: 'Lesson 1: Introduction',
          type: 'Concept',
          estimatedMinutes: 10,
          summary: 'Introduce the core workflow, checklist, and service standard.',
          blocks: [
            {
              id: `${newPageId}-sec-1`,
              kind: 'section',
              headingLevel: 'h2',
              heading: 'Overview',
              paragraphs: ['Edit this paragraph in Trainer Edit mode to add training copy.'],
              listStyle: 'bullet',
              bullets: ['Key checkpoint 1', 'Key checkpoint 2'],
            },
          ],
        },
      ],
    };
    mutateModules((prev) => [...prev, newMod]);
    setSelectedModuleId(newModId);
    setSelectedPageId(newPageId);
    setMode('edit');
  };

  const handleMoveModule = (dir: -1 | 1) => {
    if (!activeModule) return;
    const idx = draftModules.findIndex((m) => m.id === activeModule.id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= draftModules.length) return;
    mutateModules((prev) => {
      const [item] = prev.splice(idx, 1);
      prev.splice(targetIdx, 0, item);
      return prev.map((m, i) => ({ ...m, number: i + 1 }));
    });
  };

  const handleDeleteModule = () => {
    if (!activeModule || draftModules.length <= 1) return;
    const remaining = draftModules.filter((m) => m.id !== activeModule.id);
    mutateModules(() => remaining.map((m, i) => ({ ...m, number: i + 1 })));
    setSelectedModuleId(remaining[0].id);
    setSelectedPageId(remaining[0].pages[0]?.id || '');
  };

  // Lesson Page Management
  const handleAddLessonPage = () => {
    if (!activeModule) return;
    const nextNum = activeModule.pages.length + 1;
    const newPageId = `${activeModule.id}-p${Date.now()}`;
    const newPage: LessonPage = {
      id: newPageId,
      moduleId: activeModule.id,
      pageNumber: nextNum,
      title: `New Lesson Page ${nextNum}`,
      type: 'Concept',
      estimatedMinutes: 10,
      summary: 'Lesson overview displayed below the H1 heading.',
      blocks: [
        {
          id: `${newPageId}-sec-1`,
          kind: 'section',
          headingLevel: 'h2',
          heading: 'Key Standard',
          paragraphs: ['Write detailed guidance for booking and CX specialists here.'],
          listStyle: 'bullet',
          bullets: [],
        },
      ],
    };
    mutateCurrentModule((mod) => {
      mod.pages.push(newPage);
    });
    setSelectedPageId(newPageId);
    setMode('edit');
  };

  const handleMovePage = (dir: -1 | 1) => {
    if (!activeModule || !activePage) return;
    const idx = activeModule.pages.findIndex((p) => p.id === activePage.id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= activeModule.pages.length) return;
    mutateCurrentModule((mod) => {
      const [item] = mod.pages.splice(idx, 1);
      mod.pages.splice(targetIdx, 0, item);
      mod.pages.forEach((p, i) => {
        p.pageNumber = i + 1;
      });
    });
  };

  const handleDeletePage = () => {
    if (!activeModule || !activePage || activeModule.pages.length <= 1) return;
    const remaining = activeModule.pages.filter((p) => p.id !== activePage.id);
    mutateCurrentModule((mod) => {
      mod.pages = remaining.map((p, i) => ({ ...p, pageNumber: i + 1 }));
    });
    setSelectedPageId(remaining[0].id);
  };

  // Block Management
  const handleAddBlock = (kind: LessonContentBlock['kind']) => {
    if (!activePage) return;
    const id = `${activePage.id}-${kind}-${Date.now()}`;

    if (kind === 'section') {
      mutateCurrentPageBlocks((blocks) => [
        ...blocks,
        {
          id,
          kind: 'section',
          headingLevel: 'h2',
          heading: 'New Content Section',
          paragraphs: ['Write clear, practical specialist instructions here.'],
          listStyle: 'bullet',
          bullets: ['Actionable point one'],
        },
      ]);
      return;
    }

    if (kind === 'table') {
      mutateCurrentPageBlocks((blocks) => [
        ...blocks,
        {
          id,
          kind: 'table',
          title: 'Comparison Table',
          headers: ['Term', 'Rule / Definition', 'GuzoGo Action'],
          rows: [['Sample Code', 'Explain how this works', 'Confirm on booking voucher']],
        },
      ]);
      return;
    }

    if (kind === 'callout') {
      mutateCurrentPageBlocks((blocks) => [
        ...blocks,
        {
          id,
          kind: 'callout',
          calloutType: 'tip',
          title: 'Specialist Tip',
          body: 'Write an important operational note or policy reminder here.',
        },
      ]);
      return;
    }

    if (kind === 'image') {
      mutateCurrentPageBlocks((blocks) => [
        ...blocks,
        {
          id,
          kind: 'image',
          url: '/images/hero-hotel-lobby.jpg',
          alt: 'Hospitality reference photo',
          caption: 'Optional caption shown below the image.',
        },
      ]);
      return;
    }

    if (kind === 'video') {
      const newVideoId = `custom-vid-${Date.now()}`;
      const newVideo: VideoResource = {
        id: newVideoId,
        kind: 'youtube',
        youtubeId: 'er_aoy4zeTg',
        title: 'New Video Walkthrough',
        creator: 'GuzoGo Academy',
        duration: '5:00',
        takeaways: ['Key learning takeaway 1'],
        chapters: [{ time: '00:00', label: 'Introduction' }],
      };
      setDraftVideos((prev) => ({ ...prev, [newVideoId]: newVideo }));
      mutateCurrentPageBlocks((blocks) => [
        ...blocks,
        { id, kind: 'video', videoId: newVideoId },
      ]);
    }
  };

  const handleMoveBlock = (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= activeBlocks.length) return;
    mutateCurrentPageBlocks((blocks) => {
      const [item] = blocks.splice(index, 1);
      blocks.splice(targetIdx, 0, item);
      return blocks;
    });
  };

  const handleDeleteBlock = (index: number) => {
    mutateCurrentPageBlocks((blocks) => blocks.filter((_, i) => i !== index));
  };

  const handleUpdateBlock = (index: number, updated: LessonContentBlock) => {
    mutateCurrentPageBlocks((blocks) =>
      blocks.map((b, i) => (i === index ? updated : b))
    );
  };

  const handleUploadImageFile = async (
    file: File | undefined,
    onResult: (dataUrl: string) => void
  ) => {
    if (!file) return;
    const urlOrDataUrl = await uploadCourseImageAsset(file);
    onResult(urlOrDataUrl);
  };

  if (!activeModule || !activePage) return null;

  const heroMedia = resolvePageHeroMedia(activePage, imageUrlOverrides);
  const quizBankCount = (liveQuestionBanks[activePage.id] || []).length;

  return (
    <div className="space-y-6">
      {/* Top Bar: Title + Prominent Preview / Edit Toggle Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue text-brand-yellow">
            Live Curriculum CMS · {draftModules.length} Modules
          </span>
          <h1 className="mt-1.5">Course Content &amp; Live Editor</h1>
          <p className="text-[16px] text-brand-muted">
            Switch between <strong>Preview</strong> (exact Trainee View layout) and{' '}
            <strong>Edit</strong> (full word-by-word content, media, video, and structure editing).
          </p>
        </div>

        {/* Two Prominent Mode Toggle Buttons */}
        <div className="inline-flex items-center p-1.5 rounded-2xl border border-brand-border bg-brand-blue-tint gap-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-all min-h-[44px] ${
              mode === 'preview'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'text-brand-blue hover:bg-white/70'
            }`}
          >
            <Eye className={`w-4 h-4 ${mode === 'preview' ? 'text-brand-yellow' : ''}`} />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('edit')}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-all min-h-[44px] ${
              mode === 'edit'
                ? 'bg-brand-yellow text-brand-blue shadow-sm'
                : 'text-brand-blue hover:bg-white/70'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit</span>
          </button>
        </div>
      </div>

      {/* Saved / Unsaved Status Bar */}
      {(mode === 'edit' || hasUnsavedChanges || saveToast) && (
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            hasUnsavedChanges
              ? 'bg-brand-yellow-soft border-brand-yellow text-brand-blue'
              : 'bg-brand-blue-tint border-brand-border text-brand-blue'
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm font-bold">
            {hasUnsavedChanges ? (
              <>
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  Unsaved edits in draft — click Save Changes to publish to Preview, Students, and
                  Trainee View.
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {saveToast || 'All course edits are saved and synced live across the LMS.'}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={handleDiscardChanges}
                className="px-4 py-2 rounded-xl bg-white border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue-tint"
              >
                Discard Changes
              </button>
            )}
            <button
              type="button"
              onClick={handleResetPageToDefault}
              className="px-4 py-2 rounded-xl bg-white border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue-tint inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Page to Default</span>
            </button>
            <button
              type="button"
              onClick={handleSaveChanges}
              disabled={!hasUnsavedChanges}
              className={`px-5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                hasUnsavedChanges
                  ? 'bg-brand-blue text-white hover:bg-brand-blue-dark shadow-sm'
                  : 'bg-white/70 text-brand-muted border border-brand-border cursor-not-allowed'
              }`}
            >
              <Save className="w-3.5 h-3.5 text-brand-yellow" />
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      )}

      {/* Module & Lesson Page Picker Bar */}
      <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card space-y-4">
        <div className="grid md:grid-cols-2 gap-4 items-end">
          <div className="space-y-2">
            <RadioDropdown
              label="Select Module"
              value={activeModule.id}
              onChange={(id) => {
                setSelectedModuleId(id);
                const found = draftModules.find((m) => m.id === id);
                if (found?.pages[0]) setSelectedPageId(found.pages[0].id);
              }}
              options={draftModules.map((m) => ({
                value: m.id,
                label: `Module ${m.number}: ${m.title} (${m.pages.length} pages)`,
              }))}
            />
            {mode === 'edit' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddModule}
                  className="px-3 py-1.5 rounded-lg bg-brand-blue-tint text-brand-blue text-xs font-bold hover:bg-brand-yellow inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Module</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveModule(-1)}
                  className="p-1.5 rounded-lg border border-brand-border text-brand-blue hover:bg-brand-blue-tint"
                  title="Move module up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveModule(1)}
                  className="p-1.5 rounded-lg border border-brand-border text-brand-blue hover:bg-brand-blue-tint"
                  title="Move module down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                {draftModules.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDeleteModule}
                    className="p-1.5 rounded-lg border border-brand-border text-brand-blue hover:bg-brand-blue hover:text-white"
                    title="Delete module"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <RadioDropdown
              label="Select Lesson Page"
              value={activePage.id}
              onChange={setSelectedPageId}
              options={activeModule.pages.map((p) => ({
                value: p.id,
                label: `Page ${p.pageNumber}: ${p.title} (${p.type})`,
              }))}
            />
            {mode === 'edit' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddLessonPage}
                  className="px-3 py-1.5 rounded-lg bg-brand-blue-tint text-brand-blue text-xs font-bold hover:bg-brand-yellow inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Page</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMovePage(-1)}
                  className="p-1.5 rounded-lg border border-brand-border text-brand-blue hover:bg-brand-blue-tint"
                  title="Move page up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMovePage(1)}
                  className="p-1.5 rounded-lg border border-brand-border text-brand-blue hover:bg-brand-blue-tint"
                  title="Move page down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                {activeModule.pages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDeletePage}
                    className="p-1.5 rounded-lg border border-brand-border text-brand-blue hover:bg-brand-blue hover:text-white"
                    title="Delete page"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-brand-border flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-brand-muted">
            Selected: <strong className="text-brand-blue">Module {activeModule.number}</strong> ·{' '}
            Page {activePage.pageNumber} of {activeModule.pages.length} ·{' '}
            <span className="font-mono">{activePage.id}</span>
            {activePage.quiz && ` · Quiz Bank: ${quizBankCount} Qs (Pass ${activePage.quiz.passingScore}%)`}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {hasCmsCourseOverrides && (
              <button
                type="button"
                onClick={() => {
                  resetAllCmsModulesToDefault();
                  setHasUnsavedChanges(false);
                  setSaveToast('Entire curriculum restored to default seed data.');
                }}
                className="text-brand-blue font-bold hover:underline"
              >
                Reset Full Curriculum to Default
              </button>
            )}
            <button
              type="button"
              onClick={() => enterTrainerPreview('course', activeModule.id, activePage.id)}
              className="px-3.5 py-1.5 rounded-xl bg-brand-blue-tint text-brand-blue font-bold inline-flex items-center gap-1.5 hover:bg-brand-yellow"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Open Full Trainee Preview</span>
            </button>
          </div>
        </div>
      </div>

      {/* ===================== PREVIEW MODE ===================== */}
      {mode === 'preview' && (
        <div className="max-w-4xl space-y-8">
          {/* Page Title Card (matches Trainee CoursePageView) */}
          <div className="rounded-2xl border border-brand-border bg-white p-7 sm:p-9 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-blue-tint text-brand-blue">
                  Week {activeModule.week} · Module {activeModule.number} ({activeModule.daysLabel})
                </span>
                <LessonTypeBadge type={activePage.type} />
                <span className="text-sm text-brand-muted inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" strokeWidth={1.85} />
                  {activePage.estimatedMinutes} min
                </span>
              </div>
              <span className="px-3 py-1 rounded-full bg-brand-yellow text-brand-blue text-xs font-bold">
                Read-Only Preview
              </span>
            </div>
            <h1>{activePage.title}</h1>
            <p className="text-[18px] text-brand-muted leading-[1.75] max-w-3xl">
              {activePage.summary}
            </p>
          </div>

          {/* Hero Banner */}
          {heroMedia && (
            <figure className="rounded-2xl border border-brand-border bg-white p-4 shadow-card space-y-2.5">
              <MediaPhoto
                asset={{
                  key: activePage.heroImageKey || 'preview-hero',
                  label: activePage.title,
                  category: 'property',
                  url: heroMedia.url,
                  alt: heroMedia.alt,
                  caption: heroMedia.caption || '',
                }}
                urlOverride={heroMedia.url}
                aspectClass="aspect-[16/8]"
                badge={activeModule.daysLabel}
              />
              {heroMedia.caption && (
                <figcaption className="text-sm text-brand-muted px-2 font-medium">
                  {heroMedia.caption}
                </figcaption>
              )}
            </figure>
          )}

          {/* Ordered Content Blocks */}
          {activeBlocks.map((blk, bIdx) => {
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
                activeBlocks.findIndex((b) => b.kind === 'table') === bIdx;
              return (
                <React.Fragment key={blk.id}>
                  {isFirstTable && (
                    <LessonInfographicSlots
                      pageId={activePage.id}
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
                      label: blk.alt || activePage.title,
                      category: 'property',
                      url: blk.url,
                      alt: blk.alt || activePage.title,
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
              const vid = draftVideos[blk.videoId];
              if (!vid) return null;
              return (
                <article
                  key={blk.id}
                  className="rounded-2xl border border-brand-border bg-white shadow-card overflow-hidden"
                >
                  <div className="p-6 border-b border-brand-border space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className="px-3 py-1 rounded-full bg-brand-blue-tint text-brand-blue">
                        {vid.creator}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-brand-yellow-soft border border-brand-yellow text-brand-blue">
                        {vid.duration}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-brand-blue-tint text-brand-blue inline-flex items-center gap-1">
                        <Globe className="w-3 h-3" />
                        Language: English
                      </span>
                    </div>
                    <h3>{vid.title}</h3>
                  </div>
                  {vid.kind === 'youtube' && vid.youtubeId ? (
                    <div className="aspect-video w-full bg-brand-blue-dark">
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${vid.youtubeId}?rel=0&hl=en&cc_lang_pref=en`}
                        title={vid.title}
                        allowFullScreen
                      />
                    </div>
                  ) : vid.privateUrl ? (
                    <div className="aspect-video w-full bg-black">
                      <video src={vid.privateUrl} controls className="w-full h-full" />
                    </div>
                  ) : (
                    <div className="p-8 bg-brand-blue text-white text-center text-sm">
                      Internal Video Slot ({vid.id}) — Switch to Edit mode to paste URL.
                    </div>
                  )}
                  {vid.takeaways?.length ? (
                    <div className="p-6 space-y-4">
                      <ul className="space-y-1.5 text-[15px] text-brand-ink">
                        {vid.takeaways.map((t, idx) => (
                          <li key={idx}>• {t}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </article>
              );
            }

            return null;
          })}

          <LessonInfographicSlots pageId={activePage.id} position="inside" />
          <LessonInfographicSlots pageId={activePage.id} position="transition" />

          {(() => {
            const modIdx = draftModules.findIndex((m) => m.id === activeModule.id);
            const nextMod =
              modIdx >= 0 && modIdx < draftModules.length - 1
                ? draftModules[modIdx + 1]
                : null;
            const pIdx = activeModule.pages.findIndex((p) => p.id === activePage.id);
            if (!nextMod || (pIdx !== activeModule.pages.length - 1 && !activePage.courseBridgeText)) {
              return null;
            }
            const thumbKey = nextMod.thumbnailImageKey || 'heroLobby';
            return (
              <CourseBridgeBanner
                nextTitle={
                  activePage.courseBridgeText?.nextTitle ||
                  `Up Next: Module ${nextMod.number} — ${nextMod.title}`
                }
                nextSubtitle={
                  activePage.courseBridgeText?.nextSubtitle ||
                  `Pass this module gate to unlock ${activeModule.unlocksLabel}.`
                }
                imageUrl={
                  nextMod.thumbnailImageUrl ||
                  imageUrlOverrides[thumbKey] ||
                  MEDIA_ASSETS[thumbKey]?.url
                }
              />
            );
          })()}
        </div>
      )}

      {/* ===================== EDIT MODE (Full Word-by-Word CMS) ===================== */}
      {mode === 'edit' && (
        <div className="space-y-6">
          {/* 1. Module Metadata & Thumbnail Editor */}
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-3">
              <h2 className="text-[20px] font-bold text-brand-blue">
                Module {activeModule.number} Settings &amp; Dashboard Thumbnail
              </h2>
              <span className="text-xs font-mono text-brand-muted">{activeModule.id}</span>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                  Module Title
                </label>
                <input
                  type="text"
                  value={activeModule.title}
                  onChange={(e) =>
                    mutateCurrentModule((m) => {
                      m.title = e.target.value;
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px] font-semibold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                    Week
                  </label>
                  <select
                    value={activeModule.week}
                    onChange={(e) =>
                      mutateCurrentModule((m) => {
                        m.week = Number(e.target.value) as WeekNumber;
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-brand-border text-[15px] bg-white"
                  >
                    <option value={1}>Week 1</option>
                    <option value={2}>Week 2</option>
                    <option value={3}>Week 3</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                    Days Label
                  </label>
                  <input
                    type="text"
                    value={activeModule.daysLabel}
                    onChange={(e) =>
                      mutateCurrentModule((m) => {
                        m.daysLabel = e.target.value;
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px]"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                  Module Description
                </label>
                <textarea
                  rows={2}
                  value={activeModule.subtitle}
                  onChange={(e) =>
                    mutateCurrentModule((m) => {
                      m.subtitle = e.target.value;
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px]"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                  Unlocks Next Label
                </label>
                <input
                  type="text"
                  value={activeModule.unlocksLabel}
                  onChange={(e) =>
                    mutateCurrentModule((m) => {
                      m.unlocksLabel = e.target.value;
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px]"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                  Module Thumbnail URL or Upload Image
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activeModule.thumbnailImageUrl || ''}
                    onChange={(e) =>
                      mutateCurrentModule((m) => {
                        m.thumbnailImageUrl = e.target.value || undefined;
                      })
                    }
                    placeholder="Paste image URL or upload file..."
                    className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-brand-border text-xs font-mono"
                  />
                  <label className="px-3 py-2 rounded-xl bg-brand-blue-tint text-brand-blue text-xs font-bold cursor-pointer hover:bg-brand-yellow inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImageFile(e.target.files?.[0], (url) =>
                          mutateCurrentModule((m) => {
                            m.thumbnailImageUrl = url;
                          })
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Lesson Page Metadata & Pass Threshold */}
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-3">
              <h2 className="text-[20px] font-bold text-brand-blue">
                Lesson Page Settings (Page {activePage.pageNumber})
              </h2>
              <span className="text-xs font-mono text-brand-muted">{activePage.id}</span>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                  Lesson Page Title (H1)
                </label>
                <input
                  type="text"
                  value={activePage.title}
                  onChange={(e) =>
                    mutateCurrentPage((p) => {
                      p.title = e.target.value;
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px] font-bold"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                    Type
                  </label>
                  <select
                    value={activePage.type}
                    onChange={(e) =>
                      mutateCurrentPage((p) => {
                        p.type = e.target.value as LessonType;
                      })
                    }
                    className="w-full px-2.5 py-2.5 rounded-xl border border-brand-border text-sm bg-white"
                  >
                    <option value="Concept">Concept</option>
                    <option value="Video">Video</option>
                    <option value="Reference">Reference</option>
                    <option value="Platform Lab">Platform Lab</option>
                    <option value="Gate Quiz">Gate Quiz</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                    Minutes
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={activePage.estimatedMinutes}
                    onChange={(e) =>
                      mutateCurrentPage((p) => {
                        p.estimatedMinutes = Math.max(1, Number(e.target.value) || 5);
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-brand-border text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                    Pass % Gate
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={!activePage.quiz}
                    value={activePage.quiz?.passingScore ?? 80}
                    onChange={(e) =>
                      mutateCurrentPage((p) => {
                        if (p.quiz) {
                          p.quiz.passingScore = Math.max(
                            0,
                            Math.min(100, Number(e.target.value) || 80)
                          );
                        }
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-brand-border text-sm disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                  Lesson Subtitle / Summary
                </label>
                <textarea
                  rows={2}
                  value={activePage.summary}
                  onChange={(e) =>
                    mutateCurrentPage((p) => {
                      p.summary = e.target.value;
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px]"
                />
              </div>

              <div className="md:col-span-2 flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2.5 text-sm font-bold text-brand-blue cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activePage.quiz)}
                    onChange={(e) =>
                      mutateCurrentPage((p) => {
                        if (e.target.checked) {
                          p.quiz = { passingScore: 80 };
                        } else {
                          p.quiz = undefined;
                        }
                      })
                    }
                    className="w-4 h-4 accent-brand-blue"
                  />
                  <span>Enable Knowledge-Check Quiz Gate on this Lesson Page</span>
                </label>
              </div>
            </div>
          </div>

          {/* 3. Hero Banner Image Editor (URL or File Upload + Alt + Caption) */}
          <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[19px] font-bold text-brand-blue flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                <span>Lesson Hero Banner Image</span>
              </h2>
              {heroMedia && (
                <button
                  type="button"
                  onClick={() =>
                    mutateCurrentPage((p) => {
                      p.heroImageKey = undefined;
                      p.heroImageUrl = undefined;
                      p.heroCaption = undefined;
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue hover:text-white inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove Hero Image</span>
                </button>
              )}
            </div>

            <div className="grid md:grid-cols-3 gap-4 items-start">
              <div className="rounded-xl border border-brand-border bg-brand-blue-tint overflow-hidden aspect-[16/10] flex items-center justify-center">
                {heroMedia ? (
                  <img
                    src={heroMedia.url}
                    alt={heroMedia.alt}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-brand-muted px-4 text-center">
                    No hero banner configured
                  </span>
                )}
              </div>

              <div className="md:col-span-2 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activePage.heroImageUrl || heroMedia?.url || ''}
                    onChange={(e) =>
                      mutateCurrentPage((p) => {
                        p.heroImageUrl = e.target.value || undefined;
                      })
                    }
                    placeholder="Paste image URL or upload replacement..."
                    className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-brand-border text-xs font-mono"
                  />
                  <label className="px-3.5 py-2 rounded-xl bg-brand-yellow text-brand-blue text-xs font-bold cursor-pointer hover:brightness-95 inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImageFile(e.target.files?.[0], (url) =>
                          mutateCurrentPage((p) => {
                            p.heroImageUrl = url;
                          })
                        )
                      }
                    />
                  </label>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-brand-muted block mb-1">
                      Alt Text
                    </label>
                    <input
                      type="text"
                      value={activePage.heroImageAlt || heroMedia?.alt || ''}
                      onChange={(e) =>
                        mutateCurrentPage((p) => {
                          p.heroImageAlt = e.target.value;
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-brand-muted block mb-1">
                      Caption
                    </label>
                    <input
                      type="text"
                      value={activePage.heroCaption ?? heroMedia?.caption ?? ''}
                      onChange={(e) =>
                        mutateCurrentPage((p) => {
                          p.heroCaption = e.target.value;
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Ordered Content Blocks Editor */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[20px] font-bold text-brand-blue">
                Lesson Content Blocks ({activeBlocks.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleAddBlock('section')}
                  className="px-3 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-brand-yellow" />
                  <span>+ Text / List</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddBlock('table')}
                  className="px-3 py-2 rounded-xl border border-brand-border bg-white text-brand-blue text-xs font-bold inline-flex items-center gap-1.5 hover:bg-brand-blue-tint"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span>+ Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddBlock('callout')}
                  className="px-3 py-2 rounded-xl border border-brand-border bg-white text-brand-blue text-xs font-bold inline-flex items-center gap-1.5 hover:bg-brand-blue-tint"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>+ Callout</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddBlock('image')}
                  className="px-3 py-2 rounded-xl border border-brand-border bg-white text-brand-blue text-xs font-bold inline-flex items-center gap-1.5 hover:bg-brand-blue-tint"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>+ Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddBlock('video')}
                  className="px-3 py-2 rounded-xl border border-brand-border bg-white text-brand-blue text-xs font-bold inline-flex items-center gap-1.5 hover:bg-brand-blue-tint"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>+ Video</span>
                </button>
              </div>
            </div>

            {activeBlocks.map((blk, bIdx) => (
              <div
                key={blk.id}
                className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-4"
              >
                {/* Block Controls Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border pb-3">
                  <span className="px-2.5 py-1 rounded-lg bg-brand-blue-tint text-brand-blue text-xs font-bold uppercase">
                    Block #{bIdx + 1} · {blk.kind}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={bIdx === 0}
                      onClick={() => handleMoveBlock(bIdx, -1)}
                      className="p-1.5 rounded-lg border border-brand-border text-brand-blue disabled:opacity-40 hover:bg-brand-blue-tint"
                      title="Move block up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={bIdx === activeBlocks.length - 1}
                      onClick={() => handleMoveBlock(bIdx, 1)}
                      className="p-1.5 rounded-lg border border-brand-border text-brand-blue disabled:opacity-40 hover:bg-brand-blue-tint"
                      title="Move block down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBlock(bIdx)}
                      className="p-1.5 rounded-lg border border-brand-border text-brand-blue hover:bg-brand-blue hover:text-white"
                      title="Delete block"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* SECTION EDITOR (Heading H2/H3 + Paragraphs + Bullet/Numbered List) */}
                {blk.kind === 'section' && (
                  <div className="space-y-4">
                    <div className="grid sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-3">
                        <label className="text-xs font-bold text-brand-muted block mb-1">
                          Section Heading
                        </label>
                        <input
                          type="text"
                          value={blk.heading}
                          onChange={(e) =>
                            handleUpdateBlock(bIdx, { ...blk, heading: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-brand-border text-[15px] font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-brand-muted block mb-1">
                          Heading Level
                        </label>
                        <select
                          value={blk.headingLevel || 'h2'}
                          onChange={(e) =>
                            handleUpdateBlock(bIdx, {
                              ...blk,
                              headingLevel: e.target.value as 'h2' | 'h3',
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm bg-white"
                        >
                          <option value="h2">H2 (Section)</option>
                          <option value="h3">H3 (Subheading)</option>
                        </select>
                      </div>
                    </div>

                    {/* Paragraphs */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase text-brand-blue">
                          Paragraphs
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateBlock(bIdx, {
                              ...blk,
                              paragraphs: [...blk.paragraphs, 'New paragraph text...'],
                            })
                          }
                          className="text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Paragraph
                        </button>
                      </div>
                      {blk.paragraphs.map((pText, pi) => (
                        <div key={pi} className="flex items-start gap-2">
                          <textarea
                            rows={3}
                            value={pText}
                            onChange={(e) => {
                              const next = [...blk.paragraphs];
                              next[pi] = e.target.value;
                              handleUpdateBlock(bIdx, { ...blk, paragraphs: next });
                            }}
                            className="flex-1 px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px] leading-relaxed"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateBlock(bIdx, {
                                ...blk,
                                paragraphs: blk.paragraphs.filter((_, idx) => idx !== pi),
                              })
                            }
                            className="p-2 rounded-lg border border-brand-border text-brand-muted hover:text-brand-blue"
                            title="Remove paragraph"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Bullet / Numbered List Items */}
                    <div className="space-y-2.5 pt-2 border-t border-brand-border">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold uppercase text-brand-blue flex items-center gap-1">
                            <List className="w-3.5 h-3.5" />
                            List Items
                          </span>
                          <select
                            value={blk.listStyle || 'bullet'}
                            onChange={(e) =>
                              handleUpdateBlock(bIdx, {
                                ...blk,
                                listStyle: e.target.value as 'bullet' | 'numbered',
                              })
                            }
                            className="px-2.5 py-1 rounded-lg border border-brand-border text-xs bg-white font-semibold"
                          >
                            <option value="bullet">Bulleted List</option>
                            <option value="numbered">Numbered List</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateBlock(bIdx, {
                              ...blk,
                              bullets: [...(blk.bullets || []), 'New list item...'],
                            })
                          }
                          className="text-xs font-bold text-brand-blue hover:underline inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add List Item
                        </button>
                      </div>
                      {(blk.bullets || []).map((bText, bi) => (
                        <div key={bi} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={bText}
                            onChange={(e) => {
                              const next = [...(blk.bullets || [])];
                              next[bi] = e.target.value;
                              handleUpdateBlock(bIdx, { ...blk, bullets: next });
                            }}
                            className="flex-1 px-3 py-2 rounded-xl border border-brand-border text-sm"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateBlock(bIdx, {
                                ...blk,
                                bullets: (blk.bullets || []).filter((_, idx) => idx !== bi),
                              })
                            }
                            className="p-2 rounded-lg border border-brand-border text-brand-muted hover:text-brand-blue"
                            title="Remove list item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TABLE EDITOR (Headers + Individual Cell Text + Add/Remove Row & Column) */}
                {blk.kind === 'table' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="flex-1 min-w-[220px]">
                        <label className="text-xs font-bold text-brand-muted block mb-1">
                          Table Title
                        </label>
                        <input
                          type="text"
                          value={blk.title}
                          onChange={(e) =>
                            handleUpdateBlock(bIdx, { ...blk, title: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-xl border border-brand-border text-sm font-bold"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateBlock(bIdx, {
                              ...blk,
                              headers: [...blk.headers, `Column ${blk.headers.length + 1}`],
                              rows: blk.rows.map((r) => [...r, '']),
                            })
                          }
                          className="px-3 py-2 rounded-lg bg-brand-blue-tint text-brand-blue text-xs font-bold"
                        >
                          + Add Column
                        </button>
                        {blk.headers.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateBlock(bIdx, {
                                ...blk,
                                headers: blk.headers.slice(0, -1),
                                rows: blk.rows.map((r) => r.slice(0, -1)),
                              })
                            }
                            className="px-3 py-2 rounded-lg border border-brand-border text-brand-blue text-xs font-bold"
                          >
                            - Remove Last Col
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateBlock(bIdx, {
                              ...blk,
                              rows: [...blk.rows, blk.headers.map(() => '')],
                            })
                          }
                          className="px-3 py-2 rounded-lg bg-brand-yellow text-brand-blue text-xs font-bold"
                        >
                          + Add Row
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto border border-brand-border rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-brand-blue-tint border-b border-brand-border">
                          <tr>
                            {blk.headers.map((h, hi) => (
                              <th key={hi} className="p-2">
                                <input
                                  type="text"
                                  value={h}
                                  onChange={(e) => {
                                    const nextH = [...blk.headers];
                                    nextH[hi] = e.target.value;
                                    handleUpdateBlock(bIdx, { ...blk, headers: nextH });
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white font-bold text-brand-blue"
                                />
                              </th>
                            ))}
                            <th className="p-2 w-12" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brand-border">
                          {blk.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} className="p-2 align-top">
                                  <textarea
                                    rows={2}
                                    value={cell}
                                    onChange={(e) => {
                                      const nextRows = blk.rows.map((r, rIdx) =>
                                        rIdx === ri
                                          ? r.map((c, cIdx) =>
                                              cIdx === ci ? e.target.value : c
                                            )
                                          : r
                                      );
                                      handleUpdateBlock(bIdx, { ...blk, rows: nextRows });
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-brand-border text-xs"
                                  />
                                </td>
                              ))}
                              <td className="p-2 text-center align-middle">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateBlock(bIdx, {
                                      ...blk,
                                      rows: blk.rows.filter((_, idx) => idx !== ri),
                                    })
                                  }
                                  className="p-1.5 rounded-lg border border-brand-border text-brand-muted hover:text-brand-blue"
                                  title="Remove row"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* CALLOUT EDITOR */}
                {blk.kind === 'callout' && (
                  <div className="space-y-3">
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs font-bold text-brand-muted block mb-1">
                          Callout Style
                        </label>
                        <select
                          value={blk.calloutType}
                          onChange={(e) =>
                            handleUpdateBlock(bIdx, {
                              ...blk,
                              calloutType: e.target.value as 'tip' | 'warning' | 'policy',
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm bg-white"
                        >
                          <option value="tip">Tip</option>
                          <option value="warning">Warning</option>
                          <option value="policy">Policy</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-xs font-bold text-brand-muted block mb-1">
                          Callout Title
                        </label>
                        <input
                          type="text"
                          value={blk.title}
                          onChange={(e) =>
                            handleUpdateBlock(bIdx, { ...blk, title: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm font-bold"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-brand-muted block mb-1">
                        Callout Body Text
                      </label>
                      <textarea
                        rows={3}
                        value={blk.body}
                        onChange={(e) =>
                          handleUpdateBlock(bIdx, { ...blk, body: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-sm"
                      />
                    </div>
                  </div>
                )}

                {/* IMAGE BLOCK EDITOR (URL or Upload File + Preview + Alt + Caption) */}
                {blk.kind === 'image' && (
                  <div className="grid md:grid-cols-3 gap-4 items-start">
                    <div className="rounded-xl border border-brand-border bg-brand-blue-tint overflow-hidden aspect-[16/10]">
                      <img
                        src={blk.url}
                        alt={blk.alt}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="md:col-span-2 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={blk.url}
                          onChange={(e) =>
                            handleUpdateBlock(bIdx, { ...blk, url: e.target.value })
                          }
                          placeholder="Paste image URL or upload replacement..."
                          className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-brand-border text-xs font-mono"
                        />
                        <label className="px-3.5 py-2 rounded-xl bg-brand-yellow text-brand-blue text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleUploadImageFile(e.target.files?.[0], (url) =>
                                handleUpdateBlock(bIdx, { ...blk, url })
                              )
                            }
                          />
                        </label>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-bold text-brand-muted block mb-1">
                            Alt Text
                          </label>
                          <input
                            type="text"
                            value={blk.alt}
                            onChange={(e) =>
                              handleUpdateBlock(bIdx, { ...blk, alt: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-brand-muted block mb-1">
                            Caption
                          </label>
                          <input
                            type="text"
                            value={blk.caption || ''}
                            onChange={(e) =>
                              handleUpdateBlock(bIdx, { ...blk, caption: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* VIDEO BLOCK EDITOR (YouTube URL/ID or Private Link + Metadata + Takeaways + Chapters) */}
                {blk.kind === 'video' && (() => {
                  const vid = draftVideos[blk.videoId] || {
                    id: blk.videoId,
                    kind: 'youtube' as const,
                    youtubeId: '',
                    title: 'Untitled Video',
                    creator: 'GuzoGo Academy',
                    duration: '5:00',
                    takeaways: [],
                    chapters: [],
                  };
                  const updateVid = (patch: Partial<VideoResource>) => {
                    setDraftVideos((prev) => ({
                      ...prev,
                      [vid.id]: { ...vid, ...patch },
                    }));
                    markDirty();
                  };

                  return (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-brand-blue/25 bg-brand-blue-tint px-4 py-3 flex items-start gap-2.5 text-xs text-brand-blue font-semibold">
                        <Globe className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          <strong>Language: English Only</strong> — All spoken audio, on-screen
                          slides, and captions for embedded YouTube and GuzoGo portal recordings
                          must strictly be in English.
                        </span>
                      </div>
                      <div className="grid md:grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-bold text-brand-muted block mb-1">
                            Video Title
                          </label>
                          <input
                            type="text"
                            value={vid.title}
                            onChange={(e) => updateVid({ title: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm font-bold"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-xs font-bold text-brand-muted block mb-1">
                              Creator / Channel
                            </label>
                            <input
                              type="text"
                              value={vid.creator}
                              onChange={(e) => updateVid({ creator: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-bold text-brand-muted block mb-1">
                              Duration
                            </label>
                            <input
                              type="text"
                              value={vid.duration}
                              onChange={(e) => updateVid({ duration: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-brand-muted block mb-1">
                            Source Type
                          </label>
                          <select
                            value={vid.kind}
                            onChange={(e) =>
                              updateVid({ kind: e.target.value as 'youtube' | 'internal' })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm bg-white"
                          >
                            <option value="youtube">YouTube Embed (URL or ID)</option>
                            <option value="internal">Private Video Link (Loom / Unlisted / MP4)</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-xs font-bold text-brand-muted block mb-1">
                            {vid.kind === 'youtube'
                              ? 'YouTube URL or Video ID'
                              : 'Private Video URL'}
                          </label>
                          <input
                            type="text"
                            value={
                              vid.kind === 'youtube'
                                ? vid.youtubeId || ''
                                : vid.privateUrl || ''
                            }
                            onChange={(e) =>
                              vid.kind === 'youtube'
                                ? updateVid({ youtubeId: extractYouTubeVideoId(e.target.value) })
                                : updateVid({ privateUrl: e.target.value })
                            }
                            placeholder={
                              vid.kind === 'youtube'
                                ? 'Paste youtube.com/watch?v=... or ID'
                                : 'Paste MP4 / Loom / unlisted YouTube embed URL'
                            }
                            className="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-mono"
                          />
                        </div>
                      </div>

                      {/* Key Takeaways */}
                      <div className="space-y-2 border-t border-brand-border pt-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase text-brand-blue">
                            Key Takeaways
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateVid({
                                takeaways: [...vid.takeaways, 'New takeaway point'],
                              })
                            }
                            className="text-xs font-bold text-brand-blue hover:underline"
                          >
                            + Add Takeaway
                          </button>
                        </div>
                        {vid.takeaways.map((t, ti) => (
                          <div key={ti} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={t}
                              onChange={(e) => {
                                const next = [...vid.takeaways];
                                next[ti] = e.target.value;
                                updateVid({ takeaways: next });
                              }}
                              className="flex-1 px-3 py-1.5 rounded-lg border border-brand-border text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateVid({
                                  takeaways: vid.takeaways.filter((_, idx) => idx !== ti),
                                })
                              }
                              className="p-1.5 rounded-lg border border-brand-border text-brand-muted"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Chapter Timestamps */}
                      <div className="space-y-2 border-t border-brand-border pt-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase text-brand-blue">
                            Chapter Timestamps
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateVid({
                                chapters: [
                                  ...(vid.chapters || []),
                                  { time: '00:00', label: 'New chapter' },
                                ],
                              })
                            }
                            className="text-xs font-bold text-brand-blue hover:underline"
                          >
                            + Add Chapter
                          </button>
                        </div>
                        {(vid.chapters || []).map((ch, ci) => (
                          <div key={ci} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={ch.time}
                              onChange={(e) => {
                                const next = [...(vid.chapters || [])];
                                next[ci] = { ...ch, time: e.target.value };
                                updateVid({ chapters: next });
                              }}
                              placeholder="MM:SS"
                              className="w-24 px-2.5 py-1.5 rounded-lg border border-brand-border text-xs font-mono"
                            />
                            <input
                              type="text"
                              value={ch.label}
                              onChange={(e) => {
                                const next = [...(vid.chapters || [])];
                                next[ci] = { ...ch, label: e.target.value };
                                updateVid({ chapters: next });
                              }}
                              placeholder="Chapter title"
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-brand-border text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateVid({
                                  chapters: (vid.chapters || []).filter((_, idx) => idx !== ci),
                                })
                              }
                              className="p-1.5 rounded-lg border border-brand-border text-brand-muted"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Global Portal Links & Media Registry */}
      <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[19px] flex items-center gap-2">
            <ExternalLink className="w-5 h-5 text-brand-blue" />
            <span>Global Platform Links &amp; Media Asset Registry</span>
          </h2>
          <button
            type="button"
            onClick={() => setShowGlobalSettings((v) => !v)}
            className="px-3.5 py-2 rounded-xl border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue-tint"
          >
            {showGlobalSettings ? 'Hide Links & Assets' : 'Configure Portal Links & Assets'}
          </button>
        </div>

        {showGlobalSettings && (
          <div className="grid lg:grid-cols-2 gap-6 pt-3 border-t border-brand-border">
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase text-brand-blue">
                Real Portal Links &amp; Private GuzoGo Recordings
              </div>
              {REAL_PLATFORMS.map((p) => (
                <div key={p.id} className="space-y-1">
                  <label className="text-xs font-bold text-brand-blue">{p.name}</label>
                  <input
                    type="url"
                    value={platformUrlOverrides[p.id]}
                    onChange={(e) => setPlatformUrlOverride(p.id, e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-mono"
                  />
                </div>
              ))}

              <div className="pt-3 border-t border-brand-border space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-brand-blue">
                    Private Portal Recordings (4 Slots)
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-brand-yellow text-brand-blue text-[11px] font-bold inline-flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    Language: English Only
                  </span>
                </div>
                <p className="text-[11px] text-brand-muted leading-snug">
                  Recordings uploaded or linked here must use English spoken audio, captions, and on-screen text only.
                </p>
                {Object.values(liveVideos)
                  .filter((v) => v.kind === 'internal')
                  .map((v) => (
                    <div key={v.id} className="space-y-1">
                      <label className="text-xs font-bold text-brand-blue">{v.title}</label>
                      <input
                        type="url"
                        value={privateVideoUrls[v.id] || ''}
                        onChange={(e) => setPrivateVideoUrl(v.id, e.target.value)}
                        placeholder="Paste English-only YouTube unlisted / Loom / MP4 URL..."
                        className="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-mono"
                      />
                    </div>
                  ))}
              </div>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              <div className="text-xs font-bold uppercase text-brand-blue">
                Visual Infographics &amp; Diagrams (Replace via URL or File Upload)
              </div>
              {DIAGRAM_ASSET_REGISTRY.map((d) => {
                const customUrl = imageUrlOverrides[d.key] || '';
                return (
                  <div
                    key={d.key}
                    className="p-3 rounded-xl border border-brand-border bg-brand-blue-tint/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <strong className="text-brand-blue">{d.label}</strong>
                      <span className="text-[11px] text-brand-muted">{d.lessonHint}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="url"
                        value={customUrl}
                        onChange={(e) => setImageUrlOverride(d.key, e.target.value)}
                        placeholder="Default infographic active (or paste custom URL)"
                        className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-brand-border text-xs font-mono bg-white"
                      />
                      <label className="px-2.5 py-1.5 rounded-lg bg-brand-yellow text-brand-blue text-xs font-bold cursor-pointer inline-flex items-center gap-1">
                        <Upload className="w-3 h-3" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadImageFile(e.target.files?.[0], (url) =>
                              setImageUrlOverride(d.key, url)
                            )
                          }
                        />
                      </label>
                      {customUrl && (
                        <button
                          type="button"
                          onClick={() => setImageUrlOverride(d.key, '')}
                          className="px-2 py-1.5 rounded-lg border border-brand-border text-[11px] font-bold text-brand-blue bg-white"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="text-xs font-bold uppercase text-brand-blue pt-3 border-t border-brand-border">
                Media Asset Registry ({Object.keys(MEDIA_ASSETS).length})
              </div>
              {Object.values(MEDIA_ASSETS).map((asset) => (
                <div key={asset.key} className="space-y-1">
                  <label className="text-xs font-bold text-brand-blue flex items-center justify-between gap-2">
                    <span>{asset.label}</span>
                    <span className="font-normal text-brand-muted uppercase">
                      {asset.category}
                    </span>
                  </label>
                  <input
                    type="url"
                    value={imageUrlOverrides[asset.key] ?? asset.url}
                    onChange={(e) => setImageUrlOverride(asset.key, e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border border-brand-border text-xs font-mono"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
