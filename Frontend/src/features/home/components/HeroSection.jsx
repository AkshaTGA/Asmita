import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, MapPin } from 'lucide-react';
import { POSTER_ART } from '../data/homeContent';
import { useHomeContent } from '../hooks/useHomeContent';
import { prefersReducedMotion } from '../hooks/useScrollFx';
import LiveMap, { useLiveMatches } from './LiveMap';

const PANELS = [
  // slot p1 = leftmost … p5 = rightmost (positions live in poster.css)
  { src: POSTER_ART.run, alt: 'Sprinter — poster artwork', cls: 'p1', pos: '100% 50%' },
  { src: POSTER_ART.shuttle, alt: 'Badminton player — poster artwork', cls: 'p2', pos: '30% 35%' },
  { src: POSTER_ART.leap, alt: 'Leaping athlete — poster artwork', cls: 'p3', pos: '50% 45%' },
  { src: POSTER_ART.hoop, alt: 'Gymnast — poster artwork', cls: 'p4', pos: '50% 50%' },
  { src: POSTER_ART.reach, alt: 'Athlete reaching skyward — poster artwork', cls: 'p5', pos: '50% 12%' },
];

const scrollToSports = (e) => {
  e.preventDefault();
  const el = document.getElementById('sports');
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

/** Letters that rise in one by one once the hero is "ready". */
const Rise = ({ text, base = 0, step = 0.055 }) =>
  text.split('').map((ch, i) => (
    <span key={i} className="ax-rise" style={{ '--d': `${base + i * step}s` }} aria-hidden="true">
      {ch === ' ' ? ' ' : ch}
    </span>
  ));

export default function HeroSection({ ready }) {
  const ref = useRef(null);
  const { fest } = useHomeContent();
  const live = useLiveMatches(); // map appears only while a match is LIVE

  // gentle pointer parallax on the panel cascade (desktop pointers only)
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches) return undefined;
    let raf = 0;
    const onMove = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
    };
    el.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <section ref={ref} className={`ax-hero ax-paper ${ready ? 'is-ready' : ''}`} aria-labelledby="ax-hero-title" data-parallax>
      {/* poster ornaments */}
      <div className="ax-hero__sun" aria-hidden="true" />
      <div className="ax-hero__edge" aria-hidden="true">
        <i /> <i /> <i />
      </div>
      <svg className="ax-hero__arc" viewBox="0 0 400 800" aria-hidden="true">
        <path d="M60 10 C 330 160, 360 560, 40 790" fill="none" stroke="#C9862F" strokeWidth="2" />
      </svg>

      <div className="ax-hero__stage">
        <div className="ax-hero__copy">
          <p className="ax-hero__presents">
            <span className="ax-hero__host">{fest.host}</span>
            <span className="ax-hero__pre">
              <i /> Presents <i />
            </span>
          </p>

          <h1 id="ax-hero-title" className="ax-hero__title" aria-label={`${fest.name} ${fest.year}`}>
            <span className="ax-hero__word">
              <Rise text={fest.name} base={0.15} />
            </span>
            <span className="ax-hero__year">
              <Rise text={fest.year} base={0.5} step={0.07} />
            </span>
          </h1>

          <p className="ax-hero__tag ax-in" style={{ '--d': '0.85s' }}>
            {fest.tagline_lead} <b>{fest.tagline_accent}</b>
          </p>

          <p className="ax-hero__dates ax-in" style={{ '--d': '0.95s' }}>
            <span>{fest.dates_range}</span> <b>{fest.month}</b> <span>{fest.year}</span>
          </p>
          <p className="ax-hero__place ax-in" style={{ '--d': '1.05s' }}>
            <MapPin aria-hidden="true" /> {fest.city}
          </p>

          <div className="ax-hero__ctas ax-in" style={{ '--d': '1.15s' }}>
            <a href="#sports" onClick={scrollToSports} className="ax-btn ax-btn--solid">
              Explore sports <ArrowDownRight aria-hidden="true" />
            </a>
            <Link to="/fixtures" className="ax-btn ax-btn--ghost">
              View schedule <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="ax-hero__art" aria-hidden="false">
          <div className="ax-hero__stripes" aria-hidden="true">
            <i /> <i /> <i /> <i />
          </div>
          {PANELS.map((p, i) => (
            <figure key={p.cls} className={`ax-hero__panel ax-hero__panel--${p.cls}`} style={{ '--i': i }}>
              <span className="ax-hero__shape">
                <img src={p.src} alt={p.alt} style={{ objectPosition: p.pos }} loading="eager" decoding="async" />
              </span>
            </figure>
          ))}
          <div className="ax-hero__sweep" aria-hidden="true">
            <i /> <i />
          </div>
        </div>
      </div>

      <div className="ax-hero__skyline" aria-hidden="true">
        <img src={POSTER_ART.skyline} alt="" loading="eager" />
      </div>

      <LiveMap live={live} />

      {/* manifesto band */}
      <div className="ax-hero__band">
        <h2 className="ax-hero__headline" data-reveal>
          <span className="ax-line"><span>{fest.headline_line1}</span></span>
          <span className="ax-line"><span><mark>{fest.headline_line2}</mark></span></span>
        </h2>
        <div className="ax-hero__band-side" data-reveal style={{ '--d': '0.15s' }}>
          <p className="ax-hero__desc">{fest.description}</p>
          <ul className="ax-hero__facts">
            {fest.facts.map((f) => (
              <li key={`${f.big}-${f.small}`}><b>{f.big}</b> {f.small}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
