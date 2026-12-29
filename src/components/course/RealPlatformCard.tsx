import React from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { REAL_PLATFORMS } from '../../data/platforms';
import { PlatformId } from '../../types/lms';
import { WeekHeroIllustration } from '../visuals/EditorialIllustrations';

interface RealPlatformCardProps {
  platformId: PlatformId;
  mode?: 'setup' | 'tasks' | 'both';
}

export const RealPlatformCard: React.FC<RealPlatformCardProps> = ({
  platformId,
  mode = 'both',
}) => {
  const {
    state,
    platformUrlOverrides,
    isPlatformUnlocked,
    togglePlatformSetupCheck,
    togglePlatformPracticalCheck,
    openCurrentActiveStep,
  } = useLms();

  const cfg = REAL_PLATFORMS.find((p) => p.id === platformId);
  if (!cfg) return null;

  const unlocked = isPlatformUnlocked(platformId);
  const account = state.platformAccounts[platformId];
  const liveUrl = platformUrlOverrides[platformId] || cfg.url;

  if (!unlocked) {
    return (
      <div className="rounded-2xl border border-brand-border bg-brand-blue-tint/40 p-7 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white border border-brand-border flex items-center justify-center text-brand-muted">
              <Lock className="w-5 h-5" strokeWidth={1.85} />
            </div>
            <div>
              <div className="text-xs font-semibold text-brand-muted">
                Unlocks at Module {cfg.requiredModule}
              </div>
              <h3 className="text-[20px] font-bold text-brand-muted">{cfg.name}</h3>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-white border border-brand-border text-xs font-semibold text-brand-muted inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            Locked
          </span>
        </div>
        <p className="text-[16px] text-brand-muted">
          Complete Modules 1–{cfg.requiredModule - 1} to unlock direct access and onboarding
          checklists for {cfg.shortName}.
        </p>
        <button
          type="button"
          onClick={openCurrentActiveStep}
          className="px-4 py-2.5 rounded-xl border border-brand-border bg-white text-sm font-bold text-brand-blue hover:border-brand-blue"
        >
          Return to Current Active Step
        </button>
      </div>
    );
  }

  const statusStyle =
    account.status === 'Verified'
      ? 'bg-brand-blue text-white'
      : account.status === 'Account Created'
      ? 'bg-brand-yellow text-brand-blue'
      : 'bg-brand-blue-tint text-brand-blue border border-brand-border';

  return (
    <div className="rounded-2xl border-2 border-brand-blue bg-white p-6 sm:p-8 shadow-card space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-border pb-6">
        <div className="flex items-start gap-4 flex-1">
          <WeekHeroIllustration week={2} className="w-28 h-20 rounded-xl shrink-0 hidden sm:block" />
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${statusStyle}`}>
                {account.status === 'Verified' ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-yellow" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                Account Status: {account.status}
              </span>
              {account.trainerVerified && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-yellow-soft border border-brand-yellow text-brand-blue inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Trainer Practical Verified
                </span>
              )}
            </div>
            <h3 className="text-[22px] font-bold text-brand-blue">{cfg.name}</h3>
            <p className="text-[16px] text-brand-ink leading-relaxed">{cfg.description}</p>
          </div>
        </div>

        <a
          href={liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-yellow text-brand-blue font-bold text-[15px] hover:brightness-95 transition-all shrink-0 min-h-[46px]"
        >
          <span>Launch Real Platform</span>
          <ExternalLink className="w-4 h-4" strokeWidth={2} />
        </a>
      </div>

      {/* Login Email Display */}
      <div className="rounded-xl bg-brand-blue-tint p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-[15px]">
          <KeyRound className="w-4 h-4 text-brand-blue shrink-0" strokeWidth={1.85} />
          <span className="text-brand-muted font-medium">Assigned Login / Office ID:</span>
          <strong className="font-mono text-brand-blue">
            {account.loginEmail || cfg.defaultLoginHint}
          </strong>
        </div>
        <span className="text-xs font-mono text-brand-muted break-all">{liveUrl}</span>
      </div>

      {/* Account Setup Checklist */}
      {(mode === 'setup' || mode === 'both') && (
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-brand-blue">
            Account Provisioning &amp; Sign-In Checklist
          </div>
          <div className="space-y-2.5">
            {cfg.accountChecklist.map((item, idx) => {
              const key = `setup-${idx}`;
              const checked = !!account.setupChecks[key];
              return (
                <label
                  key={key}
                  className={`flex items-start gap-3 p-4 rounded-xl border text-[16px] cursor-pointer transition-all min-h-[46px] ${
                    checked
                      ? 'bg-brand-yellow-soft border-brand-yellow text-brand-blue font-semibold'
                      : 'border-brand-border bg-white hover:border-brand-blue/50 text-brand-ink'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePlatformSetupCheck(platformId, key)}
                    className="w-5 h-5 mt-0.5 accent-brand-blue shrink-0"
                  />
                  <span>{item}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Practical Live Platform Tasks Checklist */}
      {(mode === 'tasks' || mode === 'both') && (
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-brand-blue">
            Live Platform Practical Tasks (Complete in Real Account)
          </div>
          <div className="space-y-2.5">
            {cfg.practicalTasksChecklist.map((item, idx) => {
              const key = `task-${idx}`;
              const checked = !!account.practicalChecks[key];
              return (
                <label
                  key={key}
                  className={`flex items-start gap-3 p-4 rounded-xl border text-[16px] cursor-pointer transition-all min-h-[46px] ${
                    checked
                      ? 'bg-brand-yellow-soft border-brand-yellow text-brand-blue font-semibold'
                      : 'border-brand-border bg-white hover:border-brand-blue/50 text-brand-ink'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePlatformPracticalCheck(platformId, key)}
                    className="w-5 h-5 mt-0.5 accent-brand-blue shrink-0"
                  />
                  <span>{item}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
