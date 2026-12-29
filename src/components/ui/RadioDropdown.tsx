import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export interface RadioOption {
  value: string;
  label: string;
  hint?: string;
}

interface RadioDropdownProps {
  label: string;
  value: string;
  options: RadioOption[];
  onChange: (value: string) => void;
  className?: string;
}

export const RadioDropdown: React.FC<RadioDropdownProps> = ({
  label,
  value,
  options,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selected = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left text-sm transition-all bg-white ${
          open
            ? 'border-brand-blue ring-2 ring-brand-blue/10'
            : 'border-brand-border hover:border-brand-blue/50'
        }`}
      >
        <div className="min-w-0">
          <span className="block text-[11px] uppercase tracking-wider text-brand-muted font-medium">
            {label}
          </span>
          <span className="block truncate font-semibold text-brand-blue">
            {selected?.label}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-brand-blue shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="radiogroup"
          aria-label={label}
          className="absolute z-30 mt-1.5 w-full min-w-[220px] rounded-xl border border-brand-border bg-white shadow-elevated p-1.5 space-y-0.5"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                  isSelected
                    ? 'bg-brand-blue-tint text-brand-blue font-semibold'
                    : 'text-brand-ink hover:bg-brand-blue-tint/60'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'border-brand-blue bg-brand-blue'
                        : 'border-brand-border bg-white'
                    }`}
                  >
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-brand-yellow" />}
                  </span>
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-brand-blue shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
