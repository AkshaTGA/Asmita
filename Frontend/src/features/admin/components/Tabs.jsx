import React, { useState } from 'react';
import { cx } from './ui';

// Simple sub-tab switcher. tabs: [{ id, label, render }]
export default function Tabs({ tabs }) {
  const [active, setActive] = useState(tabs[0].id);
  const current = tabs.find((t) => t.id === active) || tabs[0];
  return (
    <div className="space-y-4">
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-[var(--line)]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === current.id}
            onClick={() => setActive(t.id)}
            className={cx(
              'whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold transition-colors',
              t.id === current.id
                ? 'border-[var(--ember)] text-[var(--text)]'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div key={current.id}>{current.render()}</div>
    </div>
  );
}
