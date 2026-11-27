import React from 'react';

/**
 * Standard inner-page header (same on every page):
 * accent kicker label → display title → one-line description,
 * with optional controls on the right (e.g. Refresh).
 */
export default function PageHeader({ kicker, title, description, aside = null }) {
  return (
    <div className="ax-ph flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
      <div className="space-y-2">
        {kicker && (
          <div className="text-[11px] font-bold text-[var(--ember)] uppercase tracking-widest font-mono">{kicker}</div>
        )}
        <h1 className="uppercase leading-tight">{title}</h1>
        {description && <p className="text-[var(--muted)] text-sm max-w-2xl leading-relaxed">{description}</p>}
      </div>
      {aside && <div className="shrink-0">{aside}</div>}
    </div>
  );
}
