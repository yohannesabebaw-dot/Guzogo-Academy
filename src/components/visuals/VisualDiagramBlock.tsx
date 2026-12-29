import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Clock,
  Coffee,
  DoorOpen,
  Expand,
  HeartHandshake,
  Headphones,
  HelpCircle,
  MessageSquare,
  PhoneCall,
  SearchCheck,
  Server,
  ShieldAlert,
  TicketCheck,
  User,
  Users,
  Utensils,
  Wallet,
  Wine,
  X,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';

export interface DiagramRegistryItem {
  key: string;
  label: string;
  lessonHint: string;
}

export const DIAGRAM_ASSET_REGISTRY: DiagramRegistryItem[] = [
  {
    key: 'diagram-room-hierarchy',
    label: 'Room Hierarchy Visual Ladder',
    lessonHint: 'Module 1, Page 2 → Page 3 Transition',
  },
  {
    key: 'diagram-room-layouts',
    label: 'Room Layout Mini-Diagrams (Single to Connecting/Adjoining)',
    lessonHint: 'Module 1, Page 3',
  },
  {
    key: 'diagram-bed-size-comparison',
    label: 'Layered Bed Size Comparison Infographic',
    lessonHint: 'Module 1, Page 4 (Above Bed Table)',
  },
  {
    key: 'diagram-meal-plans',
    label: 'Meal Plan Visual Grid (RO / BB / HB / FB / AI)',
    lessonHint: 'Module 1, Page 4 → Page 5 Transition',
  },
  {
    key: 'diagram-timezone-bar',
    label: 'Time-Zone Cutoff Conversion Visual Bar (EAT + 24h Buffer)',
    lessonHint: 'Module 2, Page 1 → Page 2 Transition',
  },
  {
    key: 'diagram-followup-timeline',
    label: 'Proactive Follow-Up Timeline Graphic',
    lessonHint: 'Module 3, Page 1 → Page 2 Transition',
  },
  {
    key: 'diagram-lecn-flow',
    label: 'L.E.C.N. De-Escalation Visual Flow',
    lessonHint: 'Module 3, Page 2 → Page 3 Transition',
  },
  {
    key: 'diagram-guzogo-connectivity',
    label: 'End-to-End GuzoGo Booking & Supplier Connectivity Visual',
    lessonHint: 'Module 4, Page 2 → Page 3 Transition',
  },
];

interface VisualDiagramBlockProps {
  diagramKey: string;
  badge: string;
  title: string;
  caption?: string;
  children: React.ReactNode;
}

export const VisualDiagramBlock: React.FC<VisualDiagramBlockProps> = ({
  diagramKey,
  badge,
  title,
  caption,
  children,
}) => {
  const { imageUrlOverrides } = useLms();
  const [zoomOpen, setZoomOpen] = useState(false);
  const [overrideErrored, setOverrideErrored] = useState(false);

  const overrideUrl = imageUrlOverrides[diagramKey];

  useEffect(() => {
    setOverrideErrored(false);
  }, [overrideUrl]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen]);

  const visualContent =
    overrideUrl && !overrideErrored ? (
      <img
        src={overrideUrl}
        alt={title}
        onError={() => setOverrideErrored(true)}
        className="w-full h-auto rounded-xl border border-brand-border object-contain mx-auto max-h-[680px]"
      />
    ) : (
      children
    );

  return (
    <>
      <figure className="rounded-2xl border border-brand-border bg-white p-6 sm:p-8 shadow-card space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-yellow-soft text-brand-blue border border-brand-yellow">
              {badge}
            </span>
            <h2 className="mt-2 text-[22px] sm:text-[24px] font-bold text-brand-blue">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-brand-border bg-brand-blue-tint text-xs font-bold text-brand-blue hover:border-brand-blue transition-colors no-print"
          >
            <Expand className="w-3.5 h-3.5" />
            <span>Click to Zoom</span>
          </button>
        </div>

        <div
          onClick={() => setZoomOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setZoomOpen(true);
            }
          }}
          className="cursor-zoom-in rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          aria-label={`Zoom ${title}`}
        >
          {visualContent}
        </div>

        {caption && (
          <figcaption className="text-sm text-brand-muted leading-relaxed pt-1 border-t border-brand-border">
            {caption}
          </figcaption>
        )}
      </figure>

      {/* Lightbox Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-brand-blue/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div
            className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-brand-border shadow-2xl p-6 sm:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-brand-border pb-4">
              <div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-yellow text-brand-blue">
                  {badge}
                </span>
                <h2 className="mt-1.5 text-xl sm:text-2xl font-bold text-brand-blue">{title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="p-2 rounded-xl border border-brand-border text-brand-blue hover:bg-brand-blue-tint"
                aria-label="Close zoom preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>{visualContent}</div>
            {caption && <p className="text-sm text-brand-muted">{caption}</p>}
          </div>
        </div>
      )}
    </>
  );
};

// =========================================================================
// 1. MODULE 1, PAGE 4 — LAYERED BED SIZE COMPARISON INFOGRAPHIC
// =========================================================================
const BED_COMPARISON_SPECS = [
  {
    name: 'TWIN (SINGLE)',
    width: '39 inches (99 cm)',
    length: '75 inches (191 cm)',
    bestFor: 'Children, single sleepers, small bedrooms',
    sleepers: 1,
    color: '#D9EDE3',
    stroke: '#1E1C67',
    wRatio: 51,
    lRatio: 89,
  },
  {
    name: 'FULL (DOUBLE)',
    width: '54 inches (137 cm)',
    length: '75 inches (191 cm)',
    bestFor: 'Single sleepers who want more space, couples in small bedrooms',
    sleepers: 2,
    color: '#FDF3C7',
    stroke: '#1E1C67',
    wRatio: 71,
    lRatio: 89,
  },
  {
    name: 'QUEEN',
    width: '60 inches (152 cm)',
    length: '80 inches (203 cm)',
    bestFor: 'Couples, most common choice',
    sleepers: 2,
    color: '#E1EAFA',
    stroke: '#1E1C67',
    wRatio: 79,
    lRatio: 95,
  },
  {
    name: 'KING',
    width: '76 inches (193 cm)',
    length: '80 inches (203 cm)',
    bestFor: 'Couples who want more space, larger bedrooms',
    sleepers: 2,
    color: '#EAE3F8',
    stroke: '#1E1C67',
    wRatio: 100,
    lRatio: 95,
  },
  {
    name: 'CALIFORNIA KING',
    width: '72 inches (183 cm)',
    length: '84 inches (213 cm)',
    bestFor: 'Tall individuals, extra length for more comfort',
    sleepers: 2,
    color: '#FCE7DC',
    stroke: '#1E1C67',
    wRatio: 95,
    lRatio: 100,
  },
];

export const BedSizeComparisonInfographic: React.FC = () => {
  const [imgErrored, setImgErrored] = useState(false);

  return (
    <VisualDiagramBlock
      diagramKey="diagram-bed-size-comparison"
      badge="Primary Infographic · Module 1, Page 4"
      title="Layered Bed Size Comparison (Standard Mattress Dimensions)"
      caption="Note: Sizes may vary slightly by manufacturer (±1 inch) and region (US vs. UK/EU/GCC). Click to enlarge."
    >
      {!imgErrored ? (
        <div className="rounded-xl overflow-hidden border border-brand-border bg-white flex justify-center p-2">
          <img
            src="/images/bed-size-comparison.jpg"
            alt="Bed Size Comparison — Twin (Single), Full (Double), Queen, King, California King dimensions and best-for guide"
            onError={() => setImgErrored(true)}
            className="w-full max-w-2xl h-auto object-contain rounded-lg"
          />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Coded SVG Proportional Top-Down Overlapping Mattress Graphic */}
          <div className="rounded-xl border border-brand-border bg-[#F8F9FC] p-4 sm:p-6">
            <svg
              viewBox="0 0 700 440"
              className="w-full max-w-2xl mx-auto h-auto"
              role="img"
              aria-label="Overlapping top-down bed size comparison diagram"
            >
              {/* Headboard */}
              <rect x="40" y="18" width="380" height="18" rx="6" fill="#1E1C67" />

              {/* Layered Mattresses from largest back-to-front */}
              <rect x="40" y="36" width="361" height="270" rx="8" fill="#FCE7DC" stroke="#1E1C67" strokeWidth="2" />
              <text x="52" y="297" fill="#1E1C67" fontSize="12" fontWeight="800">CALIFORNIA KING (72&quot; × 84&quot;)</text>

              <rect x="40" y="36" width="380" height="248" rx="8" fill="#EAE3F8" stroke="#1E1C67" strokeWidth="2" />
              <text x="52" y="275" fill="#1E1C67" fontSize="12" fontWeight="800">KING (76&quot; × 80&quot;)</text>

              <rect x="40" y="36" width="300" height="226" rx="8" fill="#E1EAFA" stroke="#1E1C67" strokeWidth="2" />
              <text x="52" y="252" fill="#1E1C67" fontSize="12" fontWeight="800">QUEEN (60&quot; × 80&quot;)</text>

              <rect x="40" y="36" width="270" height="202" rx="8" fill="#FDF3C7" stroke="#1E1C67" strokeWidth="2" />
              <text x="52" y="229" fill="#1E1C67" fontSize="12" fontWeight="800">FULL / DOUBLE (54&quot; × 75&quot;)</text>

              <rect x="40" y="36" width="195" height="176" rx="8" fill="#D9EDE3" stroke="#1E1C67" strokeWidth="2" />
              <rect x="58" y="48" width="68" height="32" rx="5" fill="#FFFFFF" stroke="#1E1C67" strokeWidth="1.5" />
              <rect x="136" y="48" width="68" height="32" rx="5" fill="#FFFFFF" stroke="#1E1C67" strokeWidth="1.5" />
              <text x="52" y="202" fill="#1E1C67" fontSize="12" fontWeight="800">TWIN / SINGLE (39&quot; × 75&quot;)</text>

              {/* Right Side Length Dimension Arrows */}
              <line x1="455" y1="36" x2="455" y2="212" stroke="#1E1C67" strokeWidth="2" />
              <text x="465" y="130" fill="#1E1C67" fontSize="11" fontWeight="700">75&quot; (191 cm) Twin/Full</text>
              <line x1="455" y1="36" x2="455" y2="284" stroke="#EFC61D" strokeWidth="2.5" strokeDasharray="4 3" />
              <text x="465" y="255" fill="#1E1C67" fontSize="11" fontWeight="700">80&quot; (203 cm) Queen/King</text>
              <line x1="455" y1="284" x2="455" y2="306" stroke="#1E1C67" strokeWidth="2" />
              <text x="465" y="302" fill="#1E1C67" fontSize="11" fontWeight="700">84&quot; (213 cm) Cal King</text>

              {/* Bottom Width Dimension Arrows */}
              <line x1="40" y1="334" x2="235" y2="334" stroke="#1E1C67" strokeWidth="2" />
              <text x="245" y="338" fill="#1E1C67" fontSize="11" fontWeight="700">39&quot; (99 cm) Twin</text>

              <line x1="40" y1="356" x2="310" y2="356" stroke="#1E1C67" strokeWidth="2" />
              <text x="320" y="360" fill="#1E1C67" fontSize="11" fontWeight="700">54&quot; (137 cm) Full</text>

              <line x1="40" y1="378" x2="340" y2="378" stroke="#1E1C67" strokeWidth="2" />
              <text x="350" y="382" fill="#1E1C67" fontSize="11" fontWeight="700">60&quot; (152 cm) Queen</text>

              <line x1="40" y1="400" x2="420" y2="400" stroke="#1E1C67" strokeWidth="2" />
              <text x="430" y="404" fill="#1E1C67" fontSize="11" fontWeight="700">76&quot; (193 cm) King</text>

              <line x1="40" y1="422" x2="401" y2="422" stroke="#1E1C67" strokeWidth="2" />
              <text x="412" y="426" fill="#1E1C67" fontSize="11" fontWeight="700">72&quot; (183 cm) Cal King</text>
            </svg>
          </div>

          {/* Coded Companion Table matching the uploaded graphic */}
          <div className="overflow-x-auto rounded-xl border border-brand-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#1E1C67] text-white">
                <tr>
                  <th className="py-3 px-4 font-bold">Bed Size</th>
                  <th className="py-3 px-4 font-bold">Width</th>
                  <th className="py-3 px-4 font-bold">Length</th>
                  <th className="py-3 px-4 font-bold">Best For</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {BED_COMPARISON_SPECS.map((b) => (
                  <tr key={b.name} className="bg-white">
                    <td className="py-3 px-4 font-bold text-[#1E1C67]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center border border-[#1E1C67]/30 shrink-0"
                          style={{ backgroundColor: b.color }}
                        >
                          {b.sleepers === 1 ? (
                            <User className="w-3.5 h-3.5 text-[#1E1C67]" />
                          ) : (
                            <Users className="w-3.5 h-3.5 text-[#1E1C67]" />
                          )}
                        </span>
                        <span>{b.name}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs sm:text-sm text-brand-ink">{b.width}</td>
                    <td className="py-3 px-4 font-mono text-xs sm:text-sm text-brand-ink">{b.length}</td>
                    <td className="py-3 px-4 text-brand-ink">{b.bestFor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </VisualDiagramBlock>
  );
};

// =========================================================================
// 2. BETWEEN M1 PAGES 2 -> 3: ROOM HIERARCHY VISUAL LADDER
// =========================================================================
export const RoomHierarchyLadderDiagram: React.FC = () => {
  const tiers = [
    { step: '1', name: 'Standard', desc: 'Entry room · base floor space & view' },
    { step: '2', name: 'Superior', desc: 'Noticeably larger or better floor/view' },
    { step: '3', name: 'Deluxe', desc: 'Upgraded furnishings, dual vanity / balcony' },
    { step: '4', name: 'Executive / Club', desc: 'High floor + Lounge dining & workspace' },
    { step: '5', name: 'Junior Suite', desc: 'Large open plan + integrated lounge zone' },
    { step: '6', name: 'Suite', desc: 'Separate enclosed bedroom + living room' },
  ];

  return (
    <VisualDiagramBlock
      diagramKey="diagram-room-hierarchy"
      badge="Transition Visual · Up Next: Room Categories"
      title="Hotel Room Hierarchy Visual Ladder"
      caption="Knowing where each room tier sits prevents over-paying or under-delivering space when comparing supplier rates."
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {tiers.map((t, idx) => (
          <div
            key={t.name}
            className="rounded-xl border border-brand-border bg-brand-blue-tint/60 p-4 flex flex-col justify-between space-y-2 relative"
            style={{ borderTopWidth: '4px', borderTopColor: idx >= 3 ? '#EFC61D' : '#1E1C67' }}
          >
            <div className="flex items-center justify-between">
              <span className="w-6 h-6 rounded-full bg-[#1E1C67] text-[#EFC61D] text-xs font-bold flex items-center justify-center">
                {t.step}
              </span>
              {idx < tiers.length - 1 && (
                <ArrowRight className="w-4 h-4 text-[#1E1C67] hidden lg:block" />
              )}
            </div>
            <div>
              <div className="text-[15px] font-bold text-[#1E1C67]">{t.name}</div>
              <p className="text-xs text-brand-muted mt-1 leading-snug">{t.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </VisualDiagramBlock>
  );
};

// =========================================================================
// 3. INSIDE M1 PAGE 3: TOP-DOWN ROOM LAYOUT MINI-DIAGRAMS
// =========================================================================
export const RoomLayoutMiniDiagrams: React.FC = () => {
  const layouts = [
    {
      name: 'Single',
      sub: '1 Guest · 1 Single Bed',
      render: (
        <div className="w-10 h-14 rounded-md border-2 border-[#1E1C67] bg-[#EAE9F6] flex justify-center pt-1.5">
          <span className="w-5 h-2 rounded-sm bg-[#1E1C67]" />
        </div>
      ),
    },
    {
      name: 'Twin (Separate)',
      sub: '2 Guests · Gap Between 2 Beds',
      render: (
        <div className="flex items-center gap-3">
          <div className="w-8 h-14 rounded-md border-2 border-[#1E1C67] bg-[#EAE9F6] flex justify-center pt-1.5">
            <span className="w-4 h-2 rounded-sm bg-[#1E1C67]" />
          </div>
          <div className="w-8 h-14 rounded-md border-2 border-[#1E1C67] bg-[#EAE9F6] flex justify-center pt-1.5">
            <span className="w-4 h-2 rounded-sm bg-[#1E1C67]" />
          </div>
        </div>
      ),
    },
    {
      name: 'Double (Shared)',
      sub: '1–2 Guests · 1 Large Bed',
      render: (
        <div className="w-14 h-14 rounded-md border-2 border-[#1E1C67] bg-[#FDF8DF] flex justify-center gap-1.5 pt-1.5">
          <span className="w-4 h-2 rounded-sm bg-[#1E1C67]" />
          <span className="w-4 h-2 rounded-sm bg-[#1E1C67]" />
        </div>
      ),
    },
    {
      name: 'Hollywood Twin',
      sub: '2 Beds · Shared Headboard',
      render: (
        <div className="flex flex-col items-center">
          <div className="w-18 h-2 rounded-t bg-[#1E1C67]" />
          <div className="flex gap-1">
            <div className="w-8 h-12 rounded-b border-2 border-t-0 border-[#1E1C67] bg-[#EAE9F6] flex justify-center pt-1">
              <span className="w-4 h-1.5 rounded-sm bg-[#1E1C67]" />
            </div>
            <div className="w-8 h-12 rounded-b border-2 border-t-0 border-[#1E1C67] bg-[#EAE9F6] flex justify-center pt-1">
              <span className="w-4 h-1.5 rounded-sm bg-[#1E1C67]" />
            </div>
          </div>
        </div>
      ),
    },
    {
      name: 'Triple',
      sub: '3 Guests · Double + Single',
      render: (
        <div className="flex items-center gap-1.5">
          <div className="w-12 h-14 rounded-md border-2 border-[#1E1C67] bg-[#FDF8DF] flex justify-center gap-1 pt-1.5">
            <span className="w-3.5 h-2 rounded-sm bg-[#1E1C67]" />
            <span className="w-3.5 h-2 rounded-sm bg-[#1E1C67]" />
          </div>
          <div className="w-7 h-14 rounded-md border-2 border-[#1E1C67] bg-[#EAE9F6] flex justify-center pt-1.5">
            <span className="w-3.5 h-2 rounded-sm bg-[#1E1C67]" />
          </div>
        </div>
      ),
    },
    {
      name: 'Quad',
      sub: '4 Guests · 2 Doubles / Queens',
      render: (
        <div className="flex items-center gap-1.5">
          <div className="w-11 h-14 rounded-md border-2 border-[#1E1C67] bg-[#FDF8DF] flex justify-center gap-1 pt-1.5">
            <span className="w-3 h-2 rounded-sm bg-[#1E1C67]" />
            <span className="w-3 h-2 rounded-sm bg-[#1E1C67]" />
          </div>
          <div className="w-11 h-14 rounded-md border-2 border-[#1E1C67] bg-[#FDF8DF] flex justify-center gap-1 pt-1.5">
            <span className="w-3 h-2 rounded-sm bg-[#1E1C67]" />
            <span className="w-3 h-2 rounded-sm bg-[#1E1C67]" />
          </div>
        </div>
      ),
    },
    {
      name: 'Connecting Rooms',
      sub: 'Internal Private Door',
      render: (
        <div className="flex items-center">
          <div className="w-11 h-14 rounded-l-md border-2 border-[#1E1C67] bg-[#EAE9F6] flex items-center justify-center">
            <BedDouble className="w-4 h-4 text-[#1E1C67]" />
          </div>
          <div className="w-5 h-6 bg-[#EFC61D] border-y-2 border-[#1E1C67] flex items-center justify-center">
            <DoorOpen className="w-3.5 h-3.5 text-[#1E1C67]" />
          </div>
          <div className="w-11 h-14 rounded-r-md border-2 border-[#1E1C67] bg-[#EAE9F6] flex items-center justify-center">
            <BedDouble className="w-4 h-4 text-[#1E1C67]" />
          </div>
        </div>
      ),
    },
    {
      name: 'Adjoining Rooms',
      sub: 'Shared Wall · No Door',
      render: (
        <div className="flex items-center">
          <div className="w-11 h-14 rounded-l-md border-2 border-[#1E1C67] bg-[#EAE9F6] flex items-center justify-center">
            <BedDouble className="w-4 h-4 text-[#1E1C67]" />
          </div>
          <div className="w-2 h-14 bg-[#1E1C67]" title="Solid wall (no door)" />
          <div className="w-11 h-14 rounded-r-md border-2 border-[#1E1C67] bg-[#EAE9F6] flex items-center justify-center">
            <BedDouble className="w-4 h-4 text-[#1E1C67]" />
          </div>
        </div>
      ),
    },
  ];

  return (
    <VisualDiagramBlock
      diagramKey="diagram-room-layouts"
      badge="Floor-Plan Visual · Module 1, Page 3"
      title="Top-Down Room Layout Mini-Diagrams"
      caption="Compare bed separation and connecting doorways at a glance before sending supplier requests."
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {layouts.map((item) => (
          <div
            key={item.name}
            className="rounded-xl border border-brand-border bg-brand-blue-tint/50 p-4 flex flex-col items-center text-center justify-between space-y-3"
          >
            <div className="h-16 flex items-center justify-center">{item.render}</div>
            <div>
              <div className="text-sm font-bold text-[#1E1C67]">{item.name}</div>
              <div className="text-xs text-brand-muted mt-0.5">{item.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </VisualDiagramBlock>
  );
};

// =========================================================================
// 4. BETWEEN M1 PAGES 4 -> 5: MEAL PLAN VISUAL GRID (RO/BB/HB/FB/AI)
// =========================================================================
export const MealPlanVisualGrid: React.FC = () => {
  const plans = [
    { code: 'RO', name: 'Room Only', b: false, l: false, d: false, drinks: false },
    { code: 'BB', name: 'Bed & Breakfast', b: true, l: false, d: false, drinks: false },
    { code: 'HB', name: 'Half Board', b: true, l: false, d: true, drinks: false },
    { code: 'FB', name: 'Full Board', b: true, l: true, d: true, drinks: false },
    { code: 'AI', name: 'All-Inclusive', b: true, l: true, d: true, drinks: true },
  ];

  const Pill: React.FC<{ on: boolean; label: string; icon: React.ReactNode }> = ({
    on,
    label,
    icon,
  }) => (
    <div
      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
        on
          ? 'bg-[#1E1C67] text-white'
          : 'bg-white border border-brand-border text-brand-muted/55 line-through'
      }`}
    >
      <span className={on ? 'text-[#EFC61D]' : ''}>{icon}</span>
      <span>{label}</span>
    </div>
  );

  return (
    <VisualDiagramBlock
      diagramKey="diagram-meal-plans"
      badge="Transition Visual · Up Next: Meal Plans (Board Basis)"
      title="Meal Plan Comparison Visual Grid (RO → AI)"
      caption="Spot instantly which meals and drinks are included on the booking voucher—HB covers Breakfast + Dinner (drinks usually billed separately)."
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {plans.map((p) => (
          <div
            key={p.code}
            className="rounded-xl border border-brand-border bg-brand-blue-tint/50 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-[#EFC61D] text-[#1E1C67] font-mono text-xs font-bold">
                {p.code}
              </span>
              <span className="text-xs font-bold text-[#1E1C67]">{p.name}</span>
            </div>
            <div className="space-y-1.5">
              <Pill on={p.b} label="Breakfast" icon={<Coffee className="w-3.5 h-3.5" />} />
              <Pill on={p.l} label="Lunch" icon={<Utensils className="w-3.5 h-3.5" />} />
              <Pill on={p.d} label="Dinner" icon={<Utensils className="w-3.5 h-3.5" />} />
              <Pill on={p.drinks} label="Drinks & Bar" icon={<Wine className="w-3.5 h-3.5" />} />
            </div>
          </div>
        ))}
      </div>
    </VisualDiagramBlock>
  );
};

// =========================================================================
// 5. BETWEEN M2 PAGES 1 -> 2: TIME-ZONE CUTOFF CONVERSION VISUAL BAR
// =========================================================================
export const TimeZoneConversionBar: React.FC = () => {
  const zones = [
    { zone: 'UTC / GMT (London Winter)', offset: '+3h to EAT', ex: '21:00 UTC → 00:00 EAT' },
    { zone: 'CET / Paris / Europe', offset: '+2h (Winter)', ex: '18:00 CET → 20:00 EAT' },
    { zone: 'TRT (Istanbul) / EET', offset: '0h (Same)', ex: '18:00 TRT = 18:00 EAT' },
    { zone: 'GST (Dubai)', offset: '-1h to EAT', ex: '23:59 GST → 22:59 EAT' },
    { zone: 'EST (Washington D.C.)', offset: '+8h to EAT', ex: '18:00 EST → 02:00+1 EAT' },
  ];

  return (
    <VisualDiagramBlock
      diagramKey="diagram-timezone-bar"
      badge="Transition Visual · Up Next: Time-Zone Cutoff Math"
      title="Global Cutoff Conversion → Ethiopian Time (EAT, UTC+3) + 24h Buffer"
      caption="Never quote the supplier's raw UTC or local cutoff hour directly. Convert to EAT first, then subtract 24 hours for GuzoGo's customer safety buffer."
    >
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {zones.map((z) => (
            <div
              key={z.zone}
              className="rounded-xl border border-brand-border bg-brand-blue-tint/60 p-3.5 space-y-1.5"
            >
              <div className="text-xs font-bold text-[#1E1C67]">{z.zone}</div>
              <div className="text-xs font-semibold text-brand-muted">{z.offset}</div>
              <div className="text-xs font-mono font-bold text-[#1E1C67] bg-white px-2 py-1 rounded border border-brand-border">
                {z.ex}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-[#1E1C67] text-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-bold">
            <Clock className="w-5 h-5 text-[#EFC61D] shrink-0" />
            <span>
              Formula: Supplier Cutoff → Convert to EAT (UTC+3) → Minus 24 Hours = Client Quoted Deadline
            </span>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#EFC61D] text-[#1E1C67] text-xs font-bold">
            Zero-Tolerance Rule
          </span>
        </div>
      </div>
    </VisualDiagramBlock>
  );
};

// =========================================================================
// 6. BETWEEN M3 PAGES 1 -> 2: PROACTIVE FOLLOW-UP TIMELINE GRAPHIC
// =========================================================================
export const FollowUpTimelineGraphic: React.FC = () => {
  const milestones = [
    { step: '1. Quote', time: '0 min', icon: MessageSquare, desc: 'Present EAT cutoff & options' },
    { step: '2. Payment Help Call', time: '30–60 min', icon: PhoneCall, desc: 'Call pending unpaid codes' },
    { step: '3. Expiry Alert', time: 'Pre-Cutoff', icon: ShieldAlert, desc: 'Warn before rate locks' },
    { step: '4. Voucher Issued', time: 'Post-ETB + HCN', icon: TicketCheck, desc: '7-point audit complete' },
    { step: '5. Check-In Call', time: '24–72h Prior', icon: Headphones, desc: 'Confirm flight & late arrival' },
    { step: '6. Post-Stay Check', time: 'After Checkout', icon: HeartHandshake, desc: 'Verify stay quality' },
  ];

  return (
    <VisualDiagramBlock
      diagramKey="diagram-followup-timeline"
      badge="Transition Visual · Up Next: Proactive Follow-Up Cadence"
      title="GuzoGo 6-Stage Proactive Follow-Up Timeline"
      caption="Timely 30–60 minute follow-up calls rescue pending bookings before bedbank caches expire or rates rise."
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {milestones.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.step}
              className="rounded-xl border border-brand-border bg-brand-blue-tint/50 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-lg bg-[#1E1C67] text-[#EFC61D] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="px-2 py-0.5 rounded bg-[#EFC61D] text-[#1E1C67] text-[11px] font-bold">
                  {m.time}
                </span>
              </div>
              <div className="text-sm font-bold text-[#1E1C67]">{m.step}</div>
              <p className="text-xs text-brand-muted leading-snug">{m.desc}</p>
            </div>
          );
        })}
      </div>
    </VisualDiagramBlock>
  );
};

// =========================================================================
// 7. BETWEEN M3 PAGES 2 -> 3: L.E.C.N. DE-ESCALATION VISUAL FLOW
// =========================================================================
export const LecnDeescalationFlow: React.FC = () => {
  const steps = [
    {
      letter: 'L',
      word: 'Listen',
      icon: Headphones,
      detail: 'Let the stressed traveler finish completely without interrupting or defending.',
    },
    {
      letter: 'E',
      word: 'Empathize',
      icon: HeartHandshake,
      detail: 'Acknowledge their stress calmly and sincerely without admitting false liability.',
    },
    {
      letter: 'C',
      word: 'Clarify',
      icon: HelpCircle,
      detail: 'Audit the Call Center Portal, exact HCN, timestamps & policy facts plainly.',
    },
    {
      letter: 'N',
      word: 'Next Action',
      icon: ArrowRight,
      detail: 'Deliver concrete next step + exact callback timeline in Ethiopian Time (EAT).',
    },
  ];

  return (
    <VisualDiagramBlock
      diagramKey="diagram-lecn-flow"
      badge="Transition Visual · Up Next: De-Escalation Method"
      title="L.E.C.N. Four-Step De-Escalation Visual Flow"
      caption="Follow Listen → Empathize → Clarify → Next Action on every upset voice call, WhatsApp, or Telegram escalation."
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.letter}
              className="rounded-xl border-2 border-[#1E1C67]/15 bg-white p-5 space-y-3 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-[#1E1C67] text-[#EFC61D] font-bold text-lg flex items-center justify-center">
                  {s.letter}
                </span>
                <Icon className="w-5 h-5 text-[#1E1C67]" />
              </div>
              <div className="text-[17px] font-bold text-[#1E1C67]">{s.word}</div>
              <p className="text-sm text-brand-muted leading-relaxed">{s.detail}</p>
            </div>
          );
        })}
      </div>
    </VisualDiagramBlock>
  );
};

// =========================================================================
// 8. BETWEEN M4 PAGES 2 -> 3: GUZOGO BOOKING & SUPPLIER CONNECTIVITY VISUAL
// =========================================================================
export const GuzoGoEndToEndConnectivityGraphic: React.FC = () => {
  const nodes = [
    {
      stage: '1. Customer Inquiry',
      sub: 'Addis / Diaspora / B2B',
      detail: 'ETB budget & verified passport spelling',
      icon: Users,
      dark: false,
    },
    {
      stage: '2. GuzoGo ETB Payment',
      sub: 'Telebirr / CBE Birr / Bank',
      detail: 'Settles in local Birr without FX cards',
      icon: Wallet,
      dark: false,
    },
    {
      stage: '3. Payment Code vs. Supplier API',
      sub: 'PAY-ETB-* ≠ Confirmed',
      detail: 'Payment Code settles ETB; API commits inventory',
      icon: Server,
      dark: true,
    },
    {
      stage: '4. Hotel Confirmation Number',
      sub: 'HCN / Amadeus PNR',
      detail: 'Only issue GuzoGo voucher once HCN is present',
      icon: SearchCheck,
      dark: false,
    },
  ];

  return (
    <VisualDiagramBlock
      diagramKey="diagram-guzogo-connectivity"
      badge="Transition Visual · Up Next: Supplier Connectivity"
      title="End-to-End GuzoGo Booking & Supplier Connectivity Visual"
      caption="Critical distinction: An ETB Payment Code (PAY-ETB-*) confirms local Birr receipt, NOT a confirmed hotel room until the Supplier API returns an HCN."
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {nodes.map((n) => {
          const Icon = n.icon;
          return (
            <div
              key={n.stage}
              className={`rounded-xl p-5 border-2 space-y-2.5 ${
                n.dark
                  ? 'bg-[#1E1C67] text-white border-[#1E1C67]'
                  : 'bg-brand-blue-tint/60 text-brand-ink border-brand-border'
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    n.dark ? 'bg-[#EFC61D] text-[#1E1C67]' : 'bg-[#1E1C67] text-[#EFC61D]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowRight
                  className={`w-4 h-4 hidden lg:block ${
                    n.dark ? 'text-[#EFC61D]' : 'text-[#1E1C67]'
                  }`}
                />
              </div>
              <div className={`text-sm font-bold ${n.dark ? 'text-[#EFC61D]' : 'text-[#1E1C67]'}`}>
                {n.stage}
              </div>
              <div className={`text-xs font-mono font-semibold ${n.dark ? 'text-white/90' : 'text-brand-blue'}`}>
                {n.sub}
              </div>
              <p className={`text-xs leading-relaxed ${n.dark ? 'text-white/80' : 'text-brand-muted'}`}>
                {n.detail}
              </p>
            </div>
          );
        })}
      </div>
    </VisualDiagramBlock>
  );
};

export const LessonInfographicSlots: React.FC<{
  pageId: string;
  position: 'above-tables' | 'inside' | 'transition';
}> = ({ pageId, position }) => {
  if (position === 'above-tables' && pageId === 'm1-p4') {
    return <BedSizeComparisonInfographic />;
  }
  if (position === 'inside' && pageId === 'm1-p3') {
    return <RoomLayoutMiniDiagrams />;
  }
  if (position === 'transition') {
    if (pageId === 'm1-p2') return <RoomHierarchyLadderDiagram />;
    if (pageId === 'm1-p4') return <MealPlanVisualGrid />;
    if (pageId === 'm2-p1') return <TimeZoneConversionBar />;
    if (pageId === 'm3-p1') return <FollowUpTimelineGraphic />;
    if (pageId === 'm3-p2') return <LecnDeescalationFlow />;
    if (pageId === 'm4-p2') return <GuzoGoEndToEndConnectivityGraphic />;
  }
  return null;
};

