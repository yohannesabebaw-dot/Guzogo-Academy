import React, { useState } from 'react';
import { Clock, FileText, Globe, Headphones, Lock, Printer, Terminal } from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import {
  AMADEUS_COMMANDS_REFERENCE,
  TIMEZONE_CONVERSION_TABLE,
} from '../../data/referenceLibrary';
import {
  BilingualTemplatesBox,
  DestinationsCheatSheetDeck,
} from '../course/CourseWidgets';
import { RadioDropdown } from '../ui/RadioDropdown';
import { ProportionalBedSizesDiagram } from '../visuals/EditorialIllustrations';

const LockedGuideRow: React.FC<{ title: string; requiredModule: number }> = ({
  title,
  requiredModule,
}) => (
  <section className="rounded-2xl border border-brand-border bg-brand-blue-tint/40 p-6 flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-3.5">
      <div className="w-10 h-10 rounded-xl bg-white border border-brand-border flex items-center justify-center text-brand-muted">
        <Lock className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-[18px] font-bold text-brand-muted">{title}</h3>
        <p className="text-sm text-brand-muted">
          Locked Reference Guide — unlocks when you reach Module {requiredModule}.
        </p>
      </div>
    </div>
    <span className="px-3 py-1 rounded-full bg-white border border-brand-border text-xs font-semibold text-brand-muted inline-flex items-center gap-1.5">
      <Lock className="w-3.5 h-3.5" />
      Module {requiredModule}
    </span>
  </section>
);

export const SopLibraryView: React.FC = () => {
  const { isModuleUnlocked } = useLms();
  const [section, setSection] = useState('all');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
        <div className="space-y-1.5">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-yellow text-brand-blue">
            Progressive Desk Reference
          </span>
          <h1>SOP &amp; Reference Library</h1>
          <p className="text-[17px] text-brand-muted leading-[1.7] max-w-2xl">
            Printable cheat sheets, time-zone conversion math, 12-city guides, Amadeus
            commands, and bilingual EN/AM quote templates unlocked per module.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[240px]">
            <RadioDropdown
              label="Reference Section"
              value={section}
              onChange={setSection}
              options={[
                { value: 'all', label: 'All Reference Guides' },
                { value: 'rooms', label: 'M1 · Property, Bed Size & Meal Sheet' },
                { value: 'timezone', label: 'M2 · Time-Zone Conversion Table' },
                { value: 'support', label: 'M3 · Support Scripts & Follow-Up Cadence' },
                { value: 'cities', label: 'M3 · Top 12 Cities & Hotels' },
                { value: 'amadeus', label: 'M7 · Amadeus Command Card' },
                { value: 'templates', label: 'M8 · EN / AM CX Templates' },
              ]}
            />
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-3 rounded-xl bg-brand-blue text-white text-sm font-bold inline-flex items-center gap-2 min-h-[46px]"
          >
            <Printer className="w-4 h-4 text-brand-yellow" />
            <span>Print Reference</span>
          </button>
        </div>
      </div>

      {/* M1: Room, Bed & Meal Cheat Sheet */}
      {(section === 'all' || section === 'rooms') &&
        (isModuleUnlocked(1) ? (
          <section className="rounded-2xl border border-brand-border bg-white p-6 sm:p-8 shadow-card space-y-5 print-sheet">
            <h2 className="flex items-center gap-2.5">
              <FileText className="w-5 h-5" />
              <span>Module 1 · Room, Bed &amp; Meal Plan Cheat Sheet</span>
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-[15px]">
              {[
                { code: 'RO / EP', name: 'Room Only', desc: 'No meals included.' },
                { code: 'BB / CP', name: 'Bed & Breakfast', desc: 'Daily breakfast for registered guests.' },
                { code: 'HB / MAP', name: 'Half Board', desc: 'Breakfast + Dinner (or Lunch).' },
                { code: 'FB / AP', name: 'Full Board', desc: 'Breakfast + Lunch + Dinner.' },
                { code: 'AI', name: 'All-Inclusive', desc: 'Meals, snacks & house drinks.' },
              ].map((m) => (
                <div key={m.code} className="rounded-xl border border-brand-border bg-brand-blue-tint p-4">
                  <span className="px-2.5 py-0.5 rounded bg-brand-blue text-brand-yellow font-mono text-xs font-bold">
                    {m.code}
                  </span>
                  <div className="font-bold text-brand-blue mt-2">{m.name}</div>
                  <p className="text-brand-muted text-sm mt-1">{m.desc}</p>
                </div>
              ))}
            </div>
            <div className="grid md:grid-cols-3 gap-4 text-[16px]">
              <div className="rounded-xl border border-brand-border p-4">
                <strong className="text-brand-blue block">Single vs. Double vs. Twin</strong>
                <p className="text-brand-muted text-[15px] mt-1">
                  SGL = 1 bed / 1 adult. DBL = 1 large bed (watch 1 vs. 2 adult occupancy!). TWN = 2 separate beds.
                </p>
              </div>
              <div className="rounded-xl border border-brand-border p-4">
                <strong className="text-brand-blue block">Connecting vs. Adjoining</strong>
                <p className="text-brand-muted text-[15px] mt-1">
                  Connecting = shared internal door. Adjoining = side-by-side along hallway only.
                </p>
              </div>
              <div className="rounded-xl border border-brand-border p-4">
                <strong className="text-brand-blue block">City Tax &amp; Card Holds</strong>
                <p className="text-brand-muted text-[15px] mt-1">
                  Disclose Dubai Tourism Dirham, Paris city tax, and physical Visa/Mastercard deposit rules before payment.
                </p>
              </div>
            </div>
            <ProportionalBedSizesDiagram />
          </section>
        ) : (
          <LockedGuideRow title="Module 1 · Room, Bed & Meal Cheat Sheet" requiredModule={1} />
        ))}

      {/* M2: Time-Zone Conversion Table */}
      {(section === 'all' || section === 'timezone') &&
        (isModuleUnlocked(2) ? (
          <section className="rounded-2xl border border-brand-border bg-white overflow-hidden shadow-card print-sheet">
            <div className="px-6 py-4 border-b border-brand-border bg-brand-blue-tint flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-brand-blue" />
              <h2 className="text-[20px]">
                Module 2 · Global Time-Zone to EAT (UTC+3) Conversion Table (+ 24h Buffer)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[16px]">
                <thead className="border-b border-brand-border text-brand-blue">
                  <tr>
                    <th className="py-4 px-5 font-bold">Supplier Zone</th>
                    <th className="py-4 px-5 font-bold">UTC Offset</th>
                    <th className="py-4 px-5 font-bold">Conversion to EAT</th>
                    <th className="py-4 px-5 font-bold">Worked Example</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {TIMEZONE_CONVERSION_TABLE.map((row) => (
                    <tr key={row.zone}>
                      <td className="py-4 px-5 font-bold text-brand-blue">{row.zone}</td>
                      <td className="py-4 px-5 font-mono">{row.offset}</td>
                      <td className="py-4 px-5">{row.diffToEat}</td>
                      <td className="py-4 px-5 text-brand-muted">{row.example}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <LockedGuideRow title="Module 2 · Time-Zone Conversion Table" requiredModule={2} />
        ))}

      {/* M3: Customer Support Scripts & Follow-Up Cadence Sheet */}
      {(section === 'all' || section === 'support') &&
        (isModuleUnlocked(3) ? (
          <section className="rounded-2xl border border-brand-border bg-white p-6 sm:p-8 shadow-card space-y-5 print-sheet">
            <h2 className="flex items-center gap-2.5">
              <Headphones className="w-5 h-5" />
              <span>Module 3 · Customer Support Scripts, Follow-Up Cadence &amp; L.E.C.N.</span>
            </h2>
            <div className="rounded-xl bg-brand-yellow-soft border border-brand-yellow p-4 text-[15px] text-brand-blue">
              <strong>Pending Booking Follow-Up Script (30–60 min):</strong> &ldquo;Hello [Guest Name], this is [Agent] calling from GuzoGo. I see you booked at [Hotel Name] for [Dates] — do you need any help completing your payment, or have any questions about the room, cancellation deadline, or anything else?&rdquo;
            </div>
            <div className="grid md:grid-cols-2 gap-4 text-[15px]">
              <div className="rounded-xl bg-brand-blue-tint p-4 space-y-1.5">
                <strong className="text-brand-blue block">7-Moment Follow-Up Cadence</strong>
                <ul className="space-y-1 text-brand-ink">
                  <li>• Right After Quote: ~2–4h chat/phone check</li>
                  <li>• New Unpaid / Pending: 30–60 min Phone Call</li>
                  <li>• Expiring Payment Code: 4–6h before cutoff</li>
                  <li>• Verified &amp; Issued: Immediate PDF voucher</li>
                  <li>• Pre-Arrival Check: 24–72h before check-in</li>
                  <li>• Arrival Evening (Key/Group) &amp; Post-Stay (1–2d)</li>
                </ul>
              </div>
              <div className="rounded-xl bg-brand-blue-tint p-4 space-y-1.5">
                <strong className="text-brand-blue block">4-Step L.E.C.N. De-Escalation</strong>
                <ul className="space-y-1 text-brand-ink">
                  <li><strong>L — Listen:</strong> Never interrupt or blame mid-sentence.</li>
                  <li><strong>E — Empathize:</strong> Validate urgency calmly.</li>
                  <li><strong>C — Clarify:</strong> Check portal, EAT cutoff &amp; telebirr facts first.</li>
                  <li><strong>N — Next Action:</strong> Concrete path + exact callback time.</li>
                </ul>
              </div>
            </div>
          </section>
        ) : (
          <LockedGuideRow title="Module 3 · Customer Support Scripts & Follow-Up Cadence" requiredModule={3} />
        ))}

      {/* M3: Top 12 Cities & Preferred Hotels */}
      {(section === 'all' || section === 'cities') &&
        (isModuleUnlocked(3) ? (
          <section className="space-y-4">
            <h2 className="flex items-center gap-2.5">
              <Globe className="w-5 h-5" />
              <span>Module 3 · Top Booked Cities &amp; Preferred Hotels Guide</span>
            </h2>
            <DestinationsCheatSheetDeck />
          </section>
        ) : (
          <LockedGuideRow title="Module 3 · Top Booked Cities & Preferred Hotels" requiredModule={3} />
        ))}

      {/* M7: Amadeus Command Card */}
      {(section === 'all' || section === 'amadeus') &&
        (isModuleUnlocked(7) ? (
          <section className="rounded-2xl border-2 border-brand-blue bg-white p-6 sm:p-8 shadow-card space-y-4 print-sheet">
            <h2 className="flex items-center gap-2.5">
              <Terminal className="w-5 h-5" />
              <span>Module 7 · Amadeus Hotel Quick-Command Card</span>
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {AMADEUS_COMMANDS_REFERENCE.map((c) => (
                <div key={c.cmd} className="rounded-xl bg-brand-blue-tint p-4 text-[15px]">
                  <div className="font-mono font-bold text-brand-blue">{c.cmd}</div>
                  <p className="text-brand-muted mt-1">{c.desc}</p>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <LockedGuideRow title="Module 7 · Amadeus Hotel Quick-Command Card" requiredModule={7} />
        ))}

      {/* M8: Bilingual EN/AM CX Templates */}
      {(section === 'all' || section === 'templates') &&
        (isModuleUnlocked(8) ? (
          <BilingualTemplatesBox />
        ) : (
          <LockedGuideRow title="Module 8 · Bilingual English & Amharic CX Templates" requiredModule={8} />
        ))}
    </div>
  );
};
