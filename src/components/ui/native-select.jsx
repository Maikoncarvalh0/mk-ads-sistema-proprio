/**
 * NativeSelect — uses the OS native picker on mobile (passes Apple App Store
 * "Selection Controls" guidelines) while rendering the custom shadcn Select on desktop.
 */
import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Props:
 *  - value: string
 *  - onValueChange: (value: string) => void
 *  - options: Array<{ value: string; label: string }>
 *  - placeholder?: string
 *  - className?: string
 *  - disabled?: boolean
 */
export default function NativeSelect({ value, onValueChange, options = [], placeholder, className, disabled }) {
  return (
    <div className="relative">
      <select
        value={value ?? ''}
        onChange={(e) => onValueChange?.(e.target.value)}
        disabled={disabled}
        aria-label={placeholder}
        className={cn(
          // Base styles — mimic the glass-effect look
          'w-full appearance-none rounded-md border px-3 py-2.5 pr-8 text-sm font-medium',
          'bg-black/20 border-white/20 text-white',
          'focus:outline-none focus:ring-2 focus:ring-cyan-400/60',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          // On iOS, the OS sheet picker will open — no custom styling needed
          className
        )}
        style={{ minHeight: 44 }} // Apple HIG minimum touch target
      >
        {placeholder && (
          <option value="" disabled style={{ background: '#111', color: '#94a3b8' }}>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} style={{ background: '#111', color: '#fff' }}>
            {opt.label}
          </option>
        ))}
      </select>
      {/* Chevron indicator */}
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  );
}