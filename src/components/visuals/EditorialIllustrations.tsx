import React, { useState } from 'react';
import {
  Award,
  BedDouble,
  BedSingle,
  Building2,
  Compass,
  Headphones,
  Image as ImageIcon,
  Plane,
  Server,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { MediaAsset } from '../../data/media';

interface MediaPhotoProps {
  asset?: MediaAsset;
  urlOverride?: string;
  alt?: string;
  aspectClass?: string;
  className?: string;
  badge?: string;
}

/**
 * Renders verified hospitality/city photography with a seamless #1E1C67 / #EFC61D
 * branded travel-motif fallback so zero broken image icons ever appear.
 */
export const MediaPhoto: React.FC<MediaPhotoProps> = ({
  asset,
  urlOverride,
  alt,
  aspectClass = 'aspect-[16/10]',
  className = '',
  badge,
}) => {
  const [errored, setErrored] = useState(false);
  const src = urlOverride || asset?.url || '';
  const finalAlt = alt || asset?.alt || 'GuzoGo Academy hospitality visual';

  if (!src || errored) {
    return (
      <div
        className={`${aspectClass} ${className} relative rounded-xl overflow-hidden bg-gradient-to-br from-[#F6F6FB] to-[#EAE9F6] border border-[#E1E0EE] flex flex-col items-center justify-center p-4 text-center`}
      >
        <svg
          viewBox="0 0 180 90"
          className="w-36 h-20 opacity-90"
          aria-hidden="true"
        >
          <rect x="28" y="28" width="46" height="46" rx="6" fill="#1E1C67" />
          <rect x="38" y="38" width="8" height="8" rx="1.5" fill="#FFFFFF" />
          <rect x="54" y="38" width="8" height="8" rx="1.5" fill="#FFFFFF" />
          <rect x="38" y="52" width="8" height="8" rx="1.5" fill="#FFFFFF" />
          <rect x="54" y="52" width="8" height="8" rx="1.5" fill="#FFFFFF" />
          <path
            d="M84 56 Q116 26 150 40"
            fill="none"
            stroke="#1E1C67"
            strokeWidth="2.5"
            strokeDasharray="4 4"
          />
          <circle cx="150" cy="40" r="10" fill="#EFC61D" />
          <path d="M145 40 L155 40 M150 35 L150 45" stroke="#1E1C67" strokeWidth="2" />
        </svg>
        <span className="text-xs font-bold text-[#1E1C67] inline-flex items-center gap-1.5 mt-1">
          <ImageIcon className="w-3.5 h-3.5" />
          {asset?.caption || finalAlt}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${aspectClass} ${className} relative rounded-xl overflow-hidden bg-[#F6F6FB] border border-[#E1E0EE]`}
    >
      <img
        src={src}
        alt={finalAlt}
        loading="lazy"
        onError={() => setErrored(true)}
        className="w-full h-full object-cover"
      />
      {badge && (
        <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#1E1C67]/90 text-[#EFC61D] text-xs font-bold backdrop-blur-sm">
          {badge}
        </span>
      )}
    </div>
  );
};

export const WeekHeroIllustration: React.FC<{
  week: 1 | 2 | 3;
  className?: string;
}> = ({ week, className = 'w-full max-w-[260px] h-auto' }) => {
  if (week === 1) {
    // Suitcase, Hotel Facade & Globe
    return (
      <svg viewBox="0 0 280 180" className={className} aria-label="Week 1 Travel & Hospitality Illustration">
        <rect x="0" y="0" width="280" height="180" rx="18" fill="#F6F6FB" />
        <circle cx="215" cy="58" r="34" fill="#EAE9F6" stroke="#1E1C67" strokeWidth="2.5" />
        <ellipse cx="215" cy="58" rx="15" ry="34" fill="none" stroke="#1E1C67" strokeWidth="2" />
        <line x1="181" y1="58" x2="249" y2="58" stroke="#1E1C67" strokeWidth="2" />
        <circle cx="236" cy="34" r="9" fill="#EFC61D" />
        {/* Hotel Facade */}
        <rect x="64" y="42" width="84" height="106" rx="8" fill="#FFFFFF" stroke="#1E1C67" strokeWidth="2.5" />
        <rect x="82" y="28" width="48" height="14" rx="4" fill="#1E1C67" />
        <rect x="80" y="58" width="14" height="14" rx="2" fill="#EAE9F6" stroke="#1E1C67" strokeWidth="1.5" />
        <rect x="102" y="58" width="14" height="14" rx="2" fill="#EAE9F6" stroke="#1E1C67" strokeWidth="1.5" />
        <rect x="122" y="58" width="14" height="14" rx="2" fill="#EFC61D" stroke="#1E1C67" strokeWidth="1.5" />
        <rect x="80" y="82" width="14" height="14" rx="2" fill="#EFC61D" stroke="#1E1C67" strokeWidth="1.5" />
        <rect x="102" y="82" width="14" height="14" rx="2" fill="#EAE9F6" stroke="#1E1C67" strokeWidth="1.5" />
        <rect x="122" y="82" width="14" height="14" rx="2" fill="#EAE9F6" stroke="#1E1C67" strokeWidth="1.5" />
        <rect x="96" y="114" width="22" height="34" rx="3" fill="#1E1C67" />
        {/* Suitcase */}
        <rect x="24" y="96" width="52" height="52" rx="8" fill="#EFC61D" stroke="#1E1C67" strokeWidth="2.5" />
        <path d="M40 96 V84 H60 V96" fill="none" stroke="#1E1C67" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="38" y1="96" x2="38" y2="148" stroke="#1E1C67" strokeWidth="2" />
        <line x1="62" y1="96" x2="62" y2="148" stroke="#1E1C67" strokeWidth="2" />
      </svg>
    );
  }
  if (week === 2) {
    // Specialist Headset, Laptop Dashboard & Flight Map
    return (
      <svg viewBox="0 0 280 180" className={className} aria-label="Week 2 Real Portals & GDS Illustration">
        <rect x="0" y="0" width="280" height="180" rx="18" fill="#F6F6FB" />
        {/* Flight route arc */}
        <path d="M36 52 Q138 14 238 56" fill="none" stroke="#1E1C67" strokeWidth="2" strokeDasharray="5 5" />
        <circle cx="36" cy="52" r="6" fill="#EFC61D" stroke="#1E1C67" strokeWidth="2" />
        <circle cx="238" cy="56" r="6" fill="#EFC61D" stroke="#1E1C67" strokeWidth="2" />
        {/* Laptop Portal Screen */}
        <rect x="58" y="64" width="144" height="84" rx="8" fill="#FFFFFF" stroke="#1E1C67" strokeWidth="2.5" />
        <rect x="58" y="64" width="144" height="18" rx="6" fill="#1E1C67" />
        <rect x="70" y="92" width="52" height="40" rx="6" fill="#EAE9F6" />
        <rect x="130" y="92" width="58" height="16" rx="4" fill="#EFC61D" />
        <rect x="130" y="114" width="44" height="8" rx="3" fill="#1E1C67" />
        <rect x="40" y="148" width="180" height="10" rx="5" fill="#1E1C67" />
        {/* Specialist Headset badge */}
        <circle cx="222" cy="112" r="28" fill="#FFFFFF" stroke="#1E1C67" strokeWidth="2.5" />
        <path d="M206 114 A16 16 0 0 1 238 114" fill="none" stroke="#1E1C67" strokeWidth="3" />
        <rect x="201" y="111" width="8" height="14" rx="4" fill="#EFC61D" stroke="#1E1C67" strokeWidth="2" />
        <rect x="235" y="111" width="8" height="14" rx="4" fill="#EFC61D" stroke="#1E1C67" strokeWidth="2" />
      </svg>
    );
  }
  // Week 3: Happy Travelers, Call Bubble & Graduation Badge
  return (
    <svg viewBox="0 0 280 180" className={className} aria-label="Week 3 CX & Final Certification Illustration">
      <rect x="0" y="0" width="280" height="180" rx="18" fill="#F6F6FB" />
      {/* Chat Bubble */}
      <rect x="26" y="34" width="108" height="58" rx="12" fill="#FFFFFF" stroke="#1E1C67" strokeWidth="2.5" />
      <line x1="42" y1="54" x2="112" y2="54" stroke="#1E1C67" strokeWidth="3" strokeLinecap="round" />
      <line x1="42" y1="68" x2="90" y2="68" stroke="#EFC61D" strokeWidth="4" strokeLinecap="round" />
      {/* Traveler silhouettes */}
      <circle cx="84" cy="118" r="14" fill="#1E1C67" />
      <path d="M60 156 C60 138 108 138 108 156" fill="#EFC61D" stroke="#1E1C67" strokeWidth="2.5" />
      <circle cx="132" cy="122" r="12" fill="#1E1C67" />
      <path d="M112 156 C112 140 152 140 152 156" fill="#FFFFFF" stroke="#1E1C67" strokeWidth="2.5" />
      {/* Graduation Seal */}
      <circle cx="212" cy="96" r="40" fill="#1E1C67" />
      <circle cx="212" cy="96" r="28" fill="#EFC61D" />
      <path d="M200 96 L209 105 L226 86" fill="none" stroke="#1E1C67" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const CourseBridgeBanner: React.FC<{
  nextTitle: string;
  nextSubtitle: string;
  imageUrl?: string;
  imageAlt?: string;
  onAction?: () => void;
  actionLabel?: string;
}> = ({ nextTitle, nextSubtitle, imageUrl, imageAlt, onAction, actionLabel }) => (
  <div className="rounded-2xl border border-[#E1E0EE] bg-gradient-to-r from-[#F6F6FB] via-white to-[#FDF8DF]/60 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
    <div className="flex items-center gap-4">
      {imageUrl ? (
        <div className="w-24 h-16 rounded-xl overflow-hidden border border-[#E1E0EE] bg-white shrink-0">
          <img
            src={imageUrl}
            alt={imageAlt || nextTitle}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="w-16 h-12 rounded-xl bg-white border border-[#E1E0EE] flex items-center justify-center shrink-0">
          <svg viewBox="0 0 64 40" className="w-12 h-8" aria-hidden="true">
            <circle cx="10" cy="28" r="4" fill="#1E1C67" />
            <path d="M14 27 Q32 8 52 14" fill="none" stroke="#1E1C67" strokeWidth="2" strokeDasharray="3 3" />
            <circle cx="53" cy="14" r="5" fill="#EFC61D" stroke="#1E1C67" strokeWidth="1.5" />
          </svg>
        </div>
      )}
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-[#1E1C67]">
          Course Progression Bridge
        </div>
        <div className="text-[17px] font-bold text-[#1E1C67]">{nextTitle}</div>
        <div className="text-sm text-[#55547A]">{nextSubtitle}</div>
      </div>
    </div>
    {onAction && actionLabel && (
      <button
        type="button"
        onClick={onAction}
        className="px-4 py-2.5 rounded-xl bg-[#1E1C67] text-white text-sm font-bold shrink-0 hover:bg-[#14124A]"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const HotelDepartmentsDiagram: React.FC = () => (
  <section className="rounded-2xl border border-[#E1E0EE] bg-white p-6 sm:p-8 shadow-card space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FDF8DF] text-[#1E1C67] border border-[#EFC61D]">
          Visual Architecture · Module 1
        </span>
        <h2 className="mt-2">Inside a Hotel: Front-of-House vs. Back-of-House</h2>
        <p className="text-[16px] text-[#55547A] mt-1">
          Why booking specialists coordinate across both guest-facing desks and support teams behind the scenes.
        </p>
      </div>
    </div>

    <div className="grid md:grid-cols-2 gap-6">
      <div className="rounded-2xl border-2 border-[#1E1C67] bg-[#F6F6FB] p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1E1C67] text-[#EFC61D] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase text-[#55547A]">Guest-Facing</div>
            <h3 className="text-[19px]">Front-of-House Departments</h3>
          </div>
        </div>
        <div className="space-y-3 text-[15px]">
          <div className="rounded-xl bg-white border border-[#E1E0EE] p-4">
            <strong className="text-[#1E1C67]">Front Office &amp; Reservations</strong>
            <p className="text-[#55547A] mt-1">
              Receives GuzoGo vouchers/HCNs, checks passports, handles keycards, deposits &amp; late arrivals.
            </p>
          </div>
          <div className="rounded-xl bg-white border border-[#E1E0EE] p-4">
            <strong className="text-[#1E1C67]">Housekeeping</strong>
            <p className="text-[#55547A] mt-1">
              Prepares Twin vs. Double beds, baby cots, rollaways &amp; turnover cleanliness by 14:00–15:00 check-in.
            </p>
          </div>
          <div className="rounded-xl bg-white border border-[#E1E0EE] p-4">
            <strong className="text-[#1E1C67]">Food &amp; Beverage (F&amp;B)</strong>
            <p className="text-[#55547A] mt-1">
              Delivers RO / BB / HB / FB / AI meal plans, packed early-flight boxes &amp; restaurant dining.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-[#EFC61D] bg-[#FDF8DF]/40 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EFC61D] text-[#1E1C67] flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase text-[#55547A]">Operational Engine</div>
            <h3 className="text-[19px]">Back-of-House Support Teams</h3>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[15px]">
          {[
            ['Finance & Accounting', 'Tracks prepaid supplier invoices, city taxes & agency/corporate refunds.'],
            ['Sales & Contracting', 'Negotiates bedbank allotments, B2B rates & conference group room blocks.'],
            ['Security', 'Manages passport/ID gate checks, guest safes & embassy delegation safety.'],
            ['IT & Channel Sync', 'Maintains PMS, Amadeus GDS connectivity & online availability feeds.'],
            ['Engineering', 'Maintains HVAC cooling, elevators, backup generators & quiet room maintenance.'],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-xl bg-white border border-[#E1E0EE] p-4">
              <strong className="text-[#1E1C67] block">{title}</strong>
              <p className="text-[#55547A] text-sm mt-1">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

const BED_SCALES = [
  { name: 'Single / EU Single', cm: '~90 × 190–200 cm', inches: '~35" × 75–79"', widthPct: 45, note: '1 adult or child (EU/budget)' },
  { name: 'Twin (US Twin)', cm: '~96 × 191 cm', inches: '~38" × 75"', widthPct: 48, note: '1 guest per bed; 2 = Twin Room' },
  { name: 'Twin XL', cm: '~96 × 203 cm', inches: '~38" × 80"', widthPct: 50, note: 'Extra length; 2 pushed = King' },
  { name: 'Small Double / 3/4', cm: '~120 × 190–200 cm', inches: '~48" × 75"', widthPct: 60, note: 'Cozy for 2 in historic UK/EU' },
  { name: 'Double / Full', cm: '~135–140 × 190–200 cm', inches: '~54" × 75"', widthPct: 70, note: '1 spacious or 2 cozy adults' },
  { name: 'Queen', cm: '~150–160 × 200–203 cm', inches: '~60" × 80"', widthPct: 80, note: 'Global standard for 2 adults' },
  { name: 'King (US / UK Super)', cm: '~180–193 × 200–203 cm', inches: '~76" × 80"', widthPct: 92, note: 'Generous 4–5★ & GCC standard' },
  { name: 'California King', cm: '~183 × 213 cm', inches: '~72" × 84"', widthPct: 94, note: '+4 inches longer for tall guests' },
  { name: 'Emperor / Grand King', cm: '~200 × 200–215 cm', inches: '~79" × 79–85"', widthPct: 100, note: 'Ultra-luxury suites & villas' },
];

export const ProportionalBedSizesDiagram: React.FC = () => (
  <div className="space-y-8">
    {/* Proportional Scale Bars */}
    <section className="rounded-2xl border border-[#E1E0EE] bg-white p-6 sm:p-8 shadow-card space-y-5">
      <div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FDF8DF] text-[#1E1C67] border border-[#EFC61D]">
          Proportional Mattress Width Scale (Approximate International Ranges)
        </span>
        <h2 className="mt-2">Visual Bed-Size Comparison Chart</h2>
        <p className="text-[16px] text-[#55547A] mt-1">
          Measurements vary slightly between US, UK/European, and Middle Eastern standards—use these bars to visualize sleeping width before quoting.
        </p>
      </div>

      <div className="space-y-3">
        {BED_SCALES.map((b) => (
          <div key={b.name} className="rounded-xl border border-[#E1E0EE] bg-[#F6F6FB]/70 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[15px]">
              <strong className="text-[#1E1C67]">{b.name}</strong>
              <span className="font-mono text-xs sm:text-sm font-bold text-[#1E1C67]">
                {b.cm} <span className="text-[#55547A] font-normal">({b.inches})</span>
              </span>
            </div>
            <div className="w-full h-5 rounded-lg bg-white border border-[#E1E0EE] overflow-hidden flex items-center p-0.5">
              <div
                className="h-full rounded bg-gradient-to-r from-[#1E1C67] to-[#2c298d] flex items-center justify-end pr-2"
                style={{ width: `${b.widthPct}%` }}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#EFC61D]" />
              </div>
            </div>
            <div className="text-xs text-[#55547A]">{b.note}</div>
          </div>
        ))}
      </div>
    </section>

    {/* Side-by-Side Room Setup Diagrams */}
    <section className="rounded-2xl border border-[#E1E0EE] bg-white p-6 sm:p-8 shadow-card space-y-5">
      <div>
        <h2>Room-Setup Diagrams: Bed Count vs. Guest Occupancy</h2>
        <p className="text-[16px] text-[#55547A] mt-1">
          Verify exact bed count rather than relying on ambiguous room titles—some European hotels label any 2-guest room "Double" even when twin mattresses vary.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { title: 'Single Room', beds: [1], guests: '1 Adult', note: '1 Single bed (1 guest)' },
          { title: 'Twin Room', beds: [1, 1], guests: '2 Adults', note: '2 separate beds (colleagues)' },
          { title: 'Double Room', beds: [2], guests: '2 Adults*', note: '1 shared bed (*watch 1-Adult traps!)' },
          { title: 'Triple Room', beds: [2, 1], guests: '3 Guests', note: '1 Double + 1 Single / Rollaway' },
          { title: 'Quad Room', beds: [2, 2], guests: '4 Guests', note: '2 Queens/Doubles or bunk mix' },
        ].map((room) => (
          <div key={room.title} className="rounded-xl border border-[#E1E0EE] bg-[#F6F6FB] p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="text-xs font-bold uppercase text-[#55547A]">{room.guests}</div>
              <div className="text-[17px] font-bold text-[#1E1C67]">{room.title}</div>
            </div>
            <div className="h-16 rounded-lg bg-white border border-[#E1E0EE] flex items-center justify-center gap-2 p-2">
              {room.beds.map((size, i) => (
                <div
                  key={i}
                  className={`h-10 rounded-md border-2 border-[#1E1C67] flex flex-col items-center justify-start pt-1 ${
                    size === 2 ? 'w-14 bg-[#FDF8DF]' : 'w-8 bg-[#EAE9F6]'
                  }`}
                >
                  <div className="flex gap-1">
                    <span className="w-2.5 h-1.5 rounded-sm bg-[#1E1C67]" />
                    {size === 2 && <span className="w-2.5 h-1.5 rounded-sm bg-[#1E1C67]" />}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#55547A] leading-snug">{room.note}</p>
          </div>
        ))}
      </div>

      {/* Specialty Bed Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
        {[
          ['Hollywood Twin', 'Two single beds sharing one wide headboard; can stand apart or join.', BedDouble],
          ['Zip-and-Link Beds', 'Common in UK/Europe—beds zip securely into a King or separate into Twins.', BedSingle],
          ['Rollaway & Sofa Bed', 'Used for 3rd guest/child; verify extra nightly charge & fire-code max occupancy.', Users],
          ['Baby Cot / Crib', 'Designed for infants (usually ages 0–2); always request upfront & confirm fee.', ShieldCheck],
        ].map(([title, desc, IconComp]) => {
          const Icon = IconComp as React.ComponentType<{ className?: string }>;
          return (
            <div key={title as string} className="rounded-xl border border-[#E1E0EE] bg-white p-4 space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#EAE9F6] flex items-center justify-center text-[#1E1C67]">
                <Icon className="w-4 h-4" />
              </div>
              <div className="text-[16px] font-bold text-[#1E1C67]">{title as string}</div>
              <p className="text-sm text-[#55547A] leading-relaxed">{desc as string}</p>
            </div>
          );
        })}
      </div>
    </section>
  </div>
);

export const CustomerJourneyStrip: React.FC = () => {
  const steps = [
    ['1. First Contact', 'Greet warmly, verify destination & passport spelling'],
    ['2. Discovery', 'Check dates, bed split, ETB budget & card hold'],
    ['3. Structured Quote', 'Compare district options & EAT cutoff +24h'],
    ['4. Booking & PAY Code', 'Clarify Payment Code ≠ Confirmation'],
    ['5. Follow-Up Call', 'Proactive help 30–60m on pending bookings'],
    ['6. Check-In Support', '24–72h reconfirmation, flight # & late alerts'],
    ['7. Post-Stay Check', 'Gather stay feedback for preferred hotel notes'],
  ];

  return (
    <section className="rounded-2xl border border-[#E1E0EE] bg-white p-6 sm:p-8 shadow-card space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-[#E1E0EE] pb-6">
        <div className="space-y-2 max-w-2xl">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFC61D] text-[#1E1C67]">
            End-to-End Specialist Ownership
          </span>
          <h2>The 7-Stage GuzoGo Customer Journey</h2>
          <p className="text-[16px] text-[#55547A]">
            Great customer support doesn’t stop when the invoice goes out—our specialists stay connected from discovery through post-stay follow-up.
          </p>
        </div>

        {/* Support Specialist Headset Vector Card */}
        <div className="rounded-2xl bg-[#F6F6FB] border border-[#E1E0EE] p-4 flex items-center gap-4 shrink-0">
          <div className="w-14 h-14 rounded-2xl bg-[#1E1C67] text-[#EFC61D] flex items-center justify-center">
            <Headphones className="w-7 h-7" />
          </div>
          <div className="text-sm">
            <div className="font-bold text-[#1E1C67]">Addis Ababa CX Desk</div>
            <div className="text-[#55547A]">Voice · Telegram · WhatsApp</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {steps.map(([title, desc]) => (
          <div key={title} className="rounded-xl border border-[#E1E0EE] bg-[#F6F6FB] p-3.5 space-y-1.5">
            <div className="text-xs font-bold text-[#1E1C67]">{title}</div>
            <p className="text-xs text-[#55547A] leading-snug">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export const SupplierConnectivityDiagram: React.FC = () => (
  <section className="rounded-2xl border border-[#E1E0EE] bg-white p-6 sm:p-8 shadow-card space-y-6">
    <div>
      <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FDF8DF] text-[#1E1C67] border border-[#EFC61D]">
        Technical Architecture · Module 4
      </span>
      <h2 className="mt-2">How GuzoGo Bridges Ethiopian ETB Payments to Global Inventory</h2>
      <p className="text-[16px] text-[#55547A] mt-1">
        Local ETB payment settlement and international supplier commit operate as two linked stages across three supply pipes.
      </p>
    </div>

    <div className="grid lg:grid-cols-3 gap-5 items-stretch">
      <div className="rounded-2xl border-2 border-[#EFC61D] bg-[#FDF8DF]/50 p-5 space-y-3">
        <div className="text-xs font-bold uppercase text-[#1E1C67]">1. Local Ethiopia Layer</div>
        <h3 className="text-[18px]">Traveler &amp; Partner Payments (ETB)</h3>
        <ul className="text-sm text-[#191847] space-y-1.5">
          <li>• Telebirr &amp; CBE Birr</li>
          <li>• Local Bank Transfer</li>
          <li>• B2B Prepaid Agency Wallet</li>
        </ul>
        <div className="rounded-lg bg-white p-3 text-xs font-bold text-[#1E1C67] border border-[#E1E0EE]">
          Output: Payment Code (PAY-ETB-*) ≠ Confirmed Room
        </div>
      </div>

      <div className="rounded-2xl border-2 border-[#1E1C67] bg-[#1E1C67] text-white p-5 space-y-3 flex flex-col justify-between">
        <div>
          <div className="text-xs font-bold uppercase text-[#EFC61D]">2. GuzoGo Core Engine</div>
          <h3 className="text-[18px] text-white mt-1 flex items-center gap-2">
            <Server className="w-5 h-5 text-[#EFC61D]" />
            <span>Solget Gateway &amp; Portals</span>
          </h3>
          <p className="text-sm text-white/80 mt-2">
            Applies FX/markup, tracks Call Center &amp; Partner bookings, audits ledger settlement, and fires live supplier API commits.
          </p>
        </div>
        <div className="rounded-lg bg-white/10 p-3 text-xs font-semibold text-[#EFC61D]">
          Timeouts trigger "Paid ETB / Failed Sync Error"
        </div>
      </div>

      <div className="rounded-2xl border border-[#E1E0EE] bg-[#F6F6FB] p-5 space-y-3">
        <div className="text-xs font-bold uppercase text-[#55547A]">3. Global Supply Pipes</div>
        <div className="space-y-2 text-sm">
          <div className="rounded-lg bg-white border border-[#E1E0EE] p-3">
            <strong className="text-[#1E1C67]">Amadeus GDS (+)</strong> — Live chains, `HP` rules, `ER` PNR
          </div>
          <div className="rounded-lg bg-white border border-[#E1E0EE] p-3">
            <strong className="text-[#1E1C67]">Bedbank APIs</strong> — Net wholesale rates (watch cache!)
          </div>
          <div className="rounded-lg bg-white border border-[#E1E0EE] p-3">
            <strong className="text-[#1E1C67]">Direct Extranets</strong> — Local allotments (`On Request`)
          </div>
        </div>
      </div>
    </div>
  </section>
);

export const MilestoneCelebrationArt: React.FC<{ passed: boolean }> = ({ passed }) => (
  <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
    {passed ? (
      <Award className="w-8 h-8 text-[#EFC61D]" />
    ) : (
      <Compass className="w-8 h-8 text-[#1E1C67]" />
    )}
  </div>
);

export const CertificateRibbonArt: React.FC = () => (
  <div className="flex items-center justify-center gap-3 py-1" aria-hidden="true">
    <span className="h-[2px] w-16 bg-[#EFC61D]" />
    <span className="w-9 h-9 rounded-full bg-[#1E1C67] text-[#EFC61D] flex items-center justify-center border-2 border-[#EFC61D]">
      <Plane className="w-4 h-4" />
    </span>
    <span className="h-[2px] w-16 bg-[#EFC61D]" />
  </div>
);
