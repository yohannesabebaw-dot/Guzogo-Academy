import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Copy,
  Lightbulb,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { MEDIA_ASSETS } from '../../data/media';
import {
  BILINGUAL_QUOTE_TEMPLATES,
  DESTINATION_GUIDES,
} from '../../data/referenceLibrary';
import { MediaPhoto } from '../visuals/EditorialIllustrations';

export const BilingualTemplatesBox: React.FC = () => {
  const [lang, setLang] = useState<'en' | 'am'>('en');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = (id: string, txt: string) => {
    navigator.clipboard?.writeText(txt);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="rounded-2xl border border-brand-border bg-brand-blue-tint p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-[20px] font-bold text-brand-blue">
            CX Chat / Telegram Quote &amp; Policy Templates
          </h3>
          <p className="text-[16px] text-brand-muted mt-1">
            Toggle between English and Amharic (አማርኛ) to practice bilingual specialist replies.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-white border border-brand-border">
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-4 py-2 rounded-lg text-sm font-bold min-h-[42px] ${
              lang === 'en' ? 'bg-brand-blue text-white' : 'text-brand-muted'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLang('am')}
            className={`px-4 py-2 rounded-lg text-sm font-bold min-h-[42px] ${
              lang === 'am' ? 'bg-brand-blue text-white' : 'text-brand-muted'
            }`}
          >
            አማርኛ (Amharic)
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {BILINGUAL_QUOTE_TEMPLATES.map((tpl) => {
          const text = lang === 'en' ? tpl.english : tpl.amharic;
          return (
            <div key={tpl.id} className="rounded-2xl border border-brand-border bg-white p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[17px] font-bold text-brand-blue">{tpl.title}</div>
                  <div className="text-sm text-brand-muted">{tpl.context}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(tpl.id, text)}
                  className="px-4 py-2 rounded-xl bg-brand-yellow text-brand-blue text-sm font-bold inline-flex items-center gap-1.5 min-h-[42px]"
                >
                  <Copy className="w-4 h-4" />
                  <span>{copiedId === tpl.id ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-[16px] leading-[1.7] bg-brand-blue-tint/70 p-5 rounded-xl text-brand-ink">
                {text}
              </pre>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const DestinationsCheatSheetDeck: React.FC = () => {
  const { imageUrlOverrides } = useLms();
  const [query, setQuery] = useState('');
  const filtered = DESTINATION_GUIDES.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.city.toLowerCase().includes(q) ||
      c.country.toLowerCase().includes(q) ||
      c.keyDistricts.some((d) => d.toLowerCase().includes(q)) ||
      c.preferredHotels.some((h) => h.name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-[16px] text-brand-muted">
          Showing {filtered.length} of 12 priority GuzoGo corridors
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by city, district, or hotel..."
          className="px-4 py-2.5 rounded-xl border border-brand-border text-[16px] bg-white min-w-[260px]"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {filtered.map((city) => {
          const cityMedia = city.imageKey ? MEDIA_ASSETS[city.imageKey] : undefined;
          return (
            <div key={city.id} className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-4">
              {cityMedia && (
                <MediaPhoto
                  asset={cityMedia}
                  urlOverride={imageUrlOverrides[cityMedia.key]}
                  aspectClass="aspect-[16/9]"
                  badge={city.airportCode}
                />
              )}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[20px] font-bold text-brand-blue flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-brand-blue" strokeWidth={1.85} />
                    {city.city}, {city.country}
                  </h3>
                  <div className="text-sm text-brand-muted mt-0.5">
                    Airports: {city.airportCode} · {city.timezoneLabel}
                  </div>
                </div>
              </div>
              <p className="text-[16px] text-brand-ink leading-relaxed">{city.proximityNotes}</p>
              <div className="text-sm text-brand-muted">
                <strong>Peak Seasonality:</strong> {city.peakSeasonality}
              </div>
              <div className="space-y-3">
                {city.preferredHotels.map((h) => (
                  <div key={h.name} className="rounded-xl bg-brand-blue-tint p-4 space-y-1.5 text-[15px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-brand-blue">
                        {h.name} ({h.stars}★ · {h.district})
                      </strong>
                      <span className="px-3 py-0.5 rounded-full bg-brand-yellow text-brand-blue font-bold text-xs">
                        {h.etbRangePerNight}
                      </span>
                    </div>
                    <div className="text-brand-ink">
                      Shuttle: {h.shuttlePolicy} · Breakfast: {h.breakfastIncluded ? 'Included' : 'Extra'} · Visa Letter: {h.visaLetterFriendly ? 'Yes' : 'Check'}
                    </div>
                    <div className="text-sm text-brand-muted">
                      Quirk: {h.checkInQuirk} · Backup: <strong>{h.backupHotel}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ShadowingLogSection: React.FC = () => {
  const { state, addShadowingLog } = useLms();
  const [channel, setChannel] = useState('Phone Call');
  const [platform, setPlatform] = useState('Call Center Portal');
  const [bookingRef, setBookingRef] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingRef.trim() || !notes.trim()) return;
    addShadowingLog({
      date: new Date().toISOString().slice(0, 10),
      channel,
      platform,
      bookingRef: bookingRef.trim().toUpperCase(),
      notes: notes.trim(),
      supervisorFeedback: 'Pending Trainer Review',
      approved: false,
    });
    setBookingRef('');
    setNotes('');
  };

  return (
    <div className="rounded-2xl border border-brand-border bg-white p-6 sm:p-8 shadow-card space-y-6">
      <h3 className="text-[20px] font-bold text-brand-blue flex items-center gap-2">
        <BookOpen className="w-5 h-5" />
        <span>Day 13 Real-World Shadowing Log</span>
      </h3>

      <form onSubmit={handleSubmit} className="grid sm:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs font-bold uppercase text-brand-muted mb-1.5">
            Channel
          </label>
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px] bg-white min-h-[48px]"
          >
            <option>Phone Call</option>
            <option>Telegram / WhatsApp</option>
            <option>Partner Agency Ticket</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-brand-muted mb-1.5">
            Real Platform Used
          </label>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px] bg-white min-h-[48px]"
          >
            <option>Call Center Portal</option>
            <option>Partner Portal</option>
            <option>Amadeus Selling Platform Connect</option>
            <option>Amadeus + Call Center Portal</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-brand-muted mb-1.5">
            Booking / PNR Ref
          </label>
          <input
            type="text"
            value={bookingRef}
            onChange={(e) => setBookingRef(e.target.value)}
            placeholder="e.g. GZG-HTL-88412"
            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px] font-mono min-h-[48px]"
          />
        </div>
        <div className="sm:col-span-2">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Observed actions, guest readback, or escalation takeaway..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px] min-h-[48px]"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-brand-blue text-white text-[15px] font-bold min-h-[48px]"
        >
          Log Observation
        </button>
      </form>

      <div className="space-y-3">
        {state.shadowingLogs.map((log) => (
          <div key={log.id} className="rounded-xl bg-brand-blue-tint p-4 space-y-1 text-[15px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="font-mono text-brand-blue">
                {log.bookingRef} · {log.platform}
              </strong>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  log.approved
                    ? 'bg-brand-yellow text-brand-blue'
                    : 'bg-white text-brand-muted border border-brand-border'
                }`}
              >
                {log.approved ? 'Trainer Approved ✓' : 'Pending Trainer Approval'}
              </span>
            </div>
            <p className="text-brand-ink">{log.notes}</p>
            <div className="text-sm text-brand-muted">
              {log.date} · {log.channel} · Supervisor: {log.supervisorFeedback}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReverseShadowingChecklistSection: React.FC = () => {
  const { state, toggleReverseShadowingCheck, setActivePage } = useLms();

  const items = [
    { key: 'passport-spelling', label: 'Exact passport spelling verified for all travelers' },
    { key: 'occupancy-bed', label: 'Adult/Child count & bed configuration (Twin vs. Double) confirmed' },
    { key: 'eat-buffer-cutoff', label: 'Cancellation cutoff converted to EAT with 24h safety buffer' },
    { key: 'payment-verified', label: 'ETB payment settled & verified (not Payment Code alone)' },
    { key: 'hcn-present', label: 'Real Hotel Confirmation Number (HCN) verified before voucher release' },
    { key: 'local-tax-disclosed', label: 'Local city/tourism taxes & card-deposit policies disclosed' },
  ];

  const allChecked = items.every((i) => state.reverseShadowingChecks[i.key]);

  return (
    <div className="rounded-2xl border-2 border-brand-blue bg-white p-6 sm:p-8 shadow-card space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[20px] font-bold text-brand-blue flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" />
            Day 14 Reverse Shadowing Pre-Release Sign-Off
          </h3>
          <p className="text-[16px] text-brand-muted mt-1">
            Trainee drives live bookings under senior specialist review before releasing payments or vouchers.
          </p>
        </div>
        {state.reverseShadowingTrainerApproved && (
          <span className="px-3 py-1.5 rounded-full bg-brand-yellow text-brand-blue text-xs font-bold inline-flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" />
            Trainer Signed Off
          </span>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {items.map((it) => {
          const checked = !!state.reverseShadowingChecks[it.key];
          return (
            <label
              key={it.key}
              className={`flex items-start gap-3 p-4 rounded-xl border text-[16px] cursor-pointer min-h-[52px] ${
                checked
                  ? 'bg-brand-yellow-soft border-brand-yellow text-brand-blue font-semibold'
                  : 'border-brand-border text-brand-ink'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleReverseShadowingCheck(it.key)}
                className="w-5 h-5 mt-0.5 accent-brand-blue shrink-0"
              />
              <span>{it.label}</span>
            </label>
          );
        })}
      </div>

      {allChecked && (
        <button
          type="button"
          onClick={() => setActivePage('certification')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-yellow text-brand-blue font-bold text-[15px]"
        >
          <span>Continue to Day 15 Final Certification</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export const CalloutCard: React.FC<{
  type: 'tip' | 'warning' | 'policy';
  title: string;
  body: string;
}> = ({ type, title, body }) => (
  <div
    className={`rounded-2xl border p-6 sm:p-7 flex items-start gap-3.5 text-[17px] leading-[1.75] ${
      type === 'warning'
        ? 'bg-brand-yellow-soft border-brand-yellow text-brand-blue'
        : 'bg-brand-blue-tint border-brand-border text-brand-ink'
    }`}
  >
    {type === 'warning' ? (
      <AlertTriangle className="w-5 h-5 text-brand-blue shrink-0 mt-1" strokeWidth={1.85} />
    ) : (
      <Lightbulb className="w-5 h-5 text-brand-blue shrink-0 mt-1" strokeWidth={1.85} />
    )}
    <div>
      <div className="font-bold text-brand-blue">{title}</div>
      <p className="mt-1">{body}</p>
    </div>
  </div>
);
