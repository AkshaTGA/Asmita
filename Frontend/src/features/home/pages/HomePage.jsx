import React, { useEffect, useMemo, useRef, useState } from 'react';
import { sportsService } from '../../sports/services/sports.service';
import { contentService } from '../../../services/content.service';
import { SPORT_ART, buildFaqs, slug } from '../data/homeContent';
import { useParallax, useReveal } from '../hooks/useScrollFx';
import { HomeContentProvider, useHomeContent, fillFaqTokens } from '../hooks/useHomeContent';
import HeroSection from '../components/HeroSection';
import CountdownSection from '../components/CountdownSection';
import SportsSection from '../components/SportsSection';
import GallerySection from '../components/GallerySection';
import DatesTimeline from '../components/DatesTimeline';
import SponsorsSection from '../components/SponsorsSection';
import FAQSection from '../components/FAQSection';
import AsmitaBanner from '../components/AsmitaBanner';

const extract = (res) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data?.data)) return res.data.data;
  return [];
};

const cleanSport = (s) => ({
  id: s.id,
  name: s.name,
  description: s.description || '',
});

/**
 * ASMITA 2026 — homepage (pre-event).
 * Order follows updations.md: hero, countdown, sports, gallery, dates,
 * past sponsors, FAQs, banner; the footer (with the college map) is global.
 * The live grounds map joins this page only once the meet begins.
 */
export default function HomePage() {
  return (
    <HomeContentProvider>
      <HomePageContent />
    </HomeContentProvider>
  );
}

function HomePageContent() {
  const { faqs: editableFaqs } = useHomeContent();
  const [sports, setSports] = useState([]);
  const [sponsors, setSponsors] = useState([]);
  const rootRef = useRef(null);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([sportsService.getAll(), contentService.getSponsors()]).then(([sRes, spRes]) => {
      if (!alive) return;
      if (sRes.status === 'fulfilled') {
        const list = extract(sRes.value).filter((s) => s && s.name && s.is_active !== false);
        setSports(list.map(cleanSport));
      }
      if (spRes.status === 'fulfilled') {
        const list = extract(spRes.value).filter((s) => s && s.name && s.is_active !== false && s.is_published !== false);
        setSponsors(list.sort((a, b) => (a.display_order ?? 99) - (b.display_order ?? 99)));
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const faqs = useMemo(() => (editableFaqs ? fillFaqTokens(editableFaqs, sports) : buildFaqs(sports)), [editableFaqs, sports]);
  const featuredCount = useMemo(() => sports.filter((s) => SPORT_ART[slug(s.name)]).length, [sports]);

  useReveal(rootRef, [sports.length, sponsors.length, featuredCount]);
  useParallax(rootRef, [sports.length, sponsors.length]);

  return (
    <div ref={rootRef} className="ax-home">
      <HeroSection ready />
      <CountdownSection />
      <SportsSection sports={sports} />
      <GallerySection />
      <DatesTimeline />
      <SponsorsSection sponsors={sponsors} />
      <FAQSection faqs={faqs} />
      <AsmitaBanner />
    </div>
  );
}
