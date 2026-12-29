import React from 'react';
import { Clock, ExternalLink, Globe, User, Video } from 'lucide-react';
import { useLms } from '../../context/LmsContext';

export const VideoLessonCard: React.FC<{ videoId: string }> = ({ videoId }) => {
  const { privateVideoUrls, liveVideos } = useLms();
  const video = liveVideos[videoId];

  if (!video) return null;

  const resolvedPrivateUrl =
    video.kind === 'internal' ? privateVideoUrls[video.id] || video.privateUrl || '' : '';

  const externalWatchUrl = video.youtubeId
    ? `https://www.youtube.com/watch?v=${video.youtubeId}`
    : resolvedPrivateUrl;

  return (
    <article className="rounded-2xl border border-brand-border bg-white shadow-card overflow-hidden">
      {/* Header Metadata */}
      <div className="p-6 sm:p-8 border-b border-brand-border space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-blue-tint text-brand-blue text-xs font-semibold">
              <User className="w-3.5 h-3.5" strokeWidth={1.85} />
              {video.creator}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-yellow-soft border border-brand-yellow text-brand-blue text-xs font-bold">
              <Clock className="w-3.5 h-3.5" strokeWidth={1.85} />
              {video.duration}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-blue-tint text-brand-blue text-xs font-bold">
              <Globe className="w-3.5 h-3.5" strokeWidth={1.85} />
              Language: English
            </span>
          </div>

          {externalWatchUrl && (
            <a
              href={externalWatchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-brand-border text-xs font-bold text-brand-blue hover:border-brand-blue hover:bg-brand-blue-tint transition-colors"
            >
              <span>{video.kind === 'youtube' ? 'Open on YouTube' : 'Open Video Link'}</span>
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.85} />
            </a>
          )}
        </div>

        <h3 className="text-[20px] font-bold text-brand-blue leading-snug">
          {video.title}
        </h3>
      </div>

      {/* 16:9 Responsive Video Embed */}
      {video.kind === 'youtube' && video.youtubeId ? (
        <div className="aspect-video w-full bg-brand-blue-dark">
          <iframe
            className="w-full h-full"
            src={`https://www.youtube.com/embed/${video.youtubeId}?rel=0&hl=en&cc_lang_pref=en`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : resolvedPrivateUrl ? (
        <div className="aspect-video w-full bg-black">
          {resolvedPrivateUrl.includes('youtube.com') ||
          resolvedPrivateUrl.includes('youtu.be') ||
          resolvedPrivateUrl.includes('loom.com') ? (
            <iframe
              className="w-full h-full"
              src={resolvedPrivateUrl}
              title={video.title}
              allowFullScreen
            />
          ) : (
            <video src={resolvedPrivateUrl} controls className="w-full h-full" />
          )}
        </div>
      ) : (
        <div className="aspect-video w-full bg-brand-blue text-white p-8 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
            <Video className="w-7 h-7 text-brand-yellow" strokeWidth={1.85} />
          </div>
          <div className="max-w-lg space-y-1.5">
            <span className="inline-block px-3 py-1 rounded-full bg-brand-yellow text-brand-blue text-xs font-bold">
              Internal GuzoGo Video Slot ({video.id})
            </span>
            <p className="text-base font-semibold text-white">
              Private screen-recording slot ready for your internal link
            </p>
            <p className="text-sm text-white/75">
              Paste an unlisted YouTube, Loom, or MP4 URL inside{' '}
              <code className="font-mono text-brand-yellow">src/data/videos.ts</code> or Trainer View.
            </p>
          </div>
        </div>
      )}

      {/* Key Takeaways */}
      <div className="p-6 sm:p-8 space-y-6">
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-brand-muted">
            Key Takeaways
          </div>
          <ul className="space-y-2 text-[16px] text-brand-ink leading-relaxed">
            {video.takeaways.map((t, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-brand-yellow mt-2.5 shrink-0" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
};
