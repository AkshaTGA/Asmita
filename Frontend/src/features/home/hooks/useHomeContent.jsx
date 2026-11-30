import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { contentService } from '../../../services/content.service';
import { FEST, GALLERY } from '../data/homeContent';

/**
 * Homepage copy that administrators can edit (hero text, dates, gallery, FAQs).
 * The values below are exactly what the page used to hard-code, so the page looks the same
 * before the API answers, offline, or if a section has never been edited.
 */
export const DEFAULT_FEST = {
  name: FEST.name,
  year: FEST.year,
  host: FEST.host,
  city: FEST.city,
  tagline_lead: 'Five Elements.',
  tagline_accent: 'One Spirit.',
  dates_range: '10–12',
  month: 'December',
  headline_line1: 'Divided by games,',
  headline_line2: 'united by Asmita',
  description: FEST.description,
  startsAt: FEST.startsAt,
  endsAt: FEST.endsAt,
  opening_label: 'Thursday, 10 December 2026',
  location_label: 'IIIT Allahabad, Prayagraj',
  facts: [
    { big: '03', small: 'days' },
    { big: '10–12', small: 'Dec 2026' },
    { big: 'IIIT', small: 'Allahabad' },
  ],
};

const DEFAULTS = { fest: DEFAULT_FEST, days: FEST.days, gallery: GALLERY, faqs: null };

const HomeContentContext = createContext(DEFAULTS);

export function HomeContentProvider({ children }) {
  const [content, setContent] = useState(DEFAULTS);

  useEffect(() => {
    let alive = true;
    contentService
      .getHome()
      .then((res) => {
        const data = res && res.data;
        if (!alive || !data || typeof data !== 'object') return;
        setContent({
          fest: data.fest ? { ...DEFAULT_FEST, ...data.fest } : DEFAULT_FEST,
          days: Array.isArray(data.days) && data.days.length ? data.days : DEFAULTS.days,
          gallery: Array.isArray(data.gallery) && data.gallery.length ? data.gallery : DEFAULTS.gallery,
          faqs: Array.isArray(data.faqs) && data.faqs.length ? data.faqs : null,
        });
      })
      .catch(() => {
        /* keep the built-in copy */
      });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(() => content, [content]);
  return <HomeContentContext.Provider value={value}>{children}</HomeContentContext.Provider>;
}

export const useHomeContent = () => useContext(HomeContentContext);

/** FAQ answers may use {{sports_count}} and {{sports_list}}; they follow the live sports list. */
export const fillFaqTokens = (faqs, sports) => {
  const names = sports.map((s) => s.name);
  const list = names.length
    ? names.length > 4
      ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more`
      : names.join(', ')
    : 'to be announced';
  return faqs.map((f) => ({
    q: f.q,
    a: f.a.replace(/\{\{sports_count\}\}/g, String(names.length)).replace(/\{\{sports_list\}\}/g, list),
  }));
};
