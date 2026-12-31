import { getSupabaseClient } from '../lib/supabase';
import { MEDIA_ASSETS } from '../data/media';
import { COURSE_MODULES } from '../data/modules';
import { QUESTION_BANKS } from '../data/questions';
import { VIDEO_RESOURCES } from '../data/videos';
import {
  AdminSharedState,
  BankQuestion,
  CourseModule,
  LessonContentBlock,
  LessonPage,
  VideoResource,
} from '../types/lms';

export function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function extractYouTubeVideoId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const urlMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (urlMatch?.[1]) return urlMatch[1];
  return trimmed;
}

export function resolveLiveModules(cmsModules?: CourseModule[]): CourseModule[] {
  if (cmsModules && Array.isArray(cmsModules) && cmsModules.length > 0) {
    return cmsModules;
  }
  return COURSE_MODULES;
}

export function resolveLiveQuestionBanks(
  overrides?: Record<string, BankQuestion[]>
): Record<string, BankQuestion[]> {
  const merged: Record<string, BankQuestion[]> = { ...QUESTION_BANKS };
  if (overrides) {
    Object.entries(overrides).forEach(([bankId, list]) => {
      if (Array.isArray(list)) {
        merged[bankId] = list;
      }
    });
  }
  return merged;
}

export function resolveLiveVideos(
  adminState?: Pick<AdminSharedState, 'videoOverrides' | 'privateVideoUrls'>
): Record<string, VideoResource> {
  const merged: Record<string, VideoResource> = { ...VIDEO_RESOURCES };
  if (adminState?.videoOverrides) {
    Object.entries(adminState.videoOverrides).forEach(([id, v]) => {
      merged[id] = v;
    });
  }
  if (adminState?.privateVideoUrls) {
    Object.entries(adminState.privateVideoUrls).forEach(([id, url]) => {
      const existing = merged[id];
      if (existing && existing.kind === 'internal' && url) {
        merged[id] = { ...existing, privateUrl: url };
      }
    });
  }
  return merged;
}

/**
 * Converts a LessonPage into an ordered list of LessonContentBlock items for the inline CMS Editor
 * (or preserves the trainer's custom-ordered page.blocks when already edited).
 */
export function extractEditableBlocksFromPage(page: LessonPage): LessonContentBlock[] {
  if (page.blocks) {
    return deepClone(page.blocks);
  }

  const blocks: LessonContentBlock[] = [];
  let seq = 1;

  page.sections?.forEach((sec) => {
    blocks.push({
      id: `${page.id}-sec-${seq++}`,
      kind: 'section',
      headingLevel: 'h2',
      heading: sec.heading,
      paragraphs: [...sec.paragraphs],
      listStyle: 'bullet',
      bullets: sec.bullets ? [...sec.bullets] : [],
    });
  });

  page.tables?.forEach((tbl) => {
    blocks.push({
      id: `${page.id}-tbl-${seq++}`,
      kind: 'table',
      title: tbl.title,
      headers: [...tbl.headers],
      rows: tbl.rows.map((r) => [...r]),
    });
  });

  page.callouts?.forEach((c) => {
    blocks.push({
      id: `${page.id}-cal-${seq++}`,
      kind: 'callout',
      calloutType: c.type,
      title: c.title,
      body: c.body,
    });
  });

  page.videoIds?.forEach((vid) => {
    blocks.push({
      id: `${page.id}-vid-${seq++}`,
      kind: 'video',
      videoId: vid,
    });
  });

  return blocks;
}

export function resolvePageHeroMedia(
  page: LessonPage,
  imageUrlOverrides: Record<string, string>
): { url: string; alt: string; caption?: string } | null {
  if (page.heroImageUrl) {
    return {
      url: page.heroImageUrl,
      alt: page.heroImageAlt || page.title,
      caption: page.heroCaption,
    };
  }
  if (page.heroImageKey && MEDIA_ASSETS[page.heroImageKey]) {
    const asset = MEDIA_ASSETS[page.heroImageKey];
    return {
      url: imageUrlOverrides[asset.key] ?? asset.url,
      alt: page.heroImageAlt || asset.alt,
      caption: page.heroCaption || asset.caption,
    };
  }
  return null;
}

export async function readImageFileAsDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  // Skip canvas downscaling for SVGs or compact files under 220 KB
  if (file.type === 'image/svg+xml' || file.size <= 220 * 1024) {
    return rawUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 1400;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

async function downscaleImageToBlob(file: File): Promise<{ blob: Blob; contentType: string; ext: string }> {
  if (file.type === 'image/svg+xml' || file.size <= 220 * 1024) {
    const ext = file.name.split('.').pop()?.toLowerCase() || (file.type === 'image/svg+xml' ? 'svg' : 'png');
    return { blob: file, contentType: file.type || 'image/png', ext };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1400;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ blob: file, contentType: file.type || 'image/jpeg', ext: 'jpg' });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, contentType: 'image/jpeg', ext: 'jpg' });
            } else {
              resolve({ blob: file, contentType: file.type || 'image/jpeg', ext: 'jpg' });
            }
          },
          'image/jpeg',
          0.85
        );
      };
      img.onerror = () => resolve({ blob: file, contentType: file.type || 'image/jpeg', ext: 'jpg' });
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve({ blob: file, contentType: file.type || 'image/jpeg', ext: 'jpg' });
    reader.readAsDataURL(file);
  });
}

export async function uploadCourseImageAsset(file: File): Promise<string> {
  const sb = getSupabaseClient();
  if (sb) {
    try {
      const { blob, contentType, ext } = await downscaleImageToBlob(file);
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 48);
      const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}.${ext}`;
      const { data, error } = await sb.storage
        .from('course-media')
        .upload(path, blob, { upsert: false, contentType });

      if (!error && data?.path) {
        const { data: pub } = sb.storage.from('course-media').getPublicUrl(data.path);
        if (pub?.publicUrl) {
          return pub.publicUrl;
        }
      } else if (error) {
        console.warn('[CMS Image] Supabase Storage upload unavailable, falling back to data URL:', error.message);
      }
    } catch (err) {
      console.warn('[CMS Image] Storage upload error, falling back to data URL:', err);
    }
  }
  return readImageFileAsDataUrl(file);
}
