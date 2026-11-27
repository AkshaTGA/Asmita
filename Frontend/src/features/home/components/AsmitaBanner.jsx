import React from 'react';
import { POSTER_ART } from '../data/homeContent';
import { useHomeContent } from '../hooks/useHomeContent';

const COLS = [
  { src: POSTER_ART.run, pos: '50% 62%', speed: 1 },
  { src: POSTER_ART.shuttle, pos: '50% 30%', speed: -1 },
  { src: POSTER_ART.leap, pos: '50% 30%', speed: 1.4 },
  { src: POSTER_ART.hoop, pos: '50% 55%', speed: -1.2 },
  { src: POSTER_ART.reach, pos: '50% 35%', speed: 0.8 },
];

/** Full-screen closing frame — the poster, one last time, at full volume. */
export default function AsmitaBanner() {
  const { fest } = useHomeContent();
  return (
    <section className="ax-banner" aria-labelledby="ax-banner-title" data-parallax>
      <div className="ax-banner__cols" aria-hidden="true">
        {COLS.map((c, i) => (
          <div key={i} className="ax-banner__col" style={{ '--s': c.speed, '--i': i }}>
            <img src={c.src} alt="" loading="lazy" style={{ objectPosition: c.pos }} />
          </div>
        ))}
      </div>
      <div className="ax-banner__veil" aria-hidden="true" />
      <div className="ax-banner__slashes" aria-hidden="true">
        <i /> <i /> <i />
      </div>

      <div className="ax-banner__plate" data-reveal>
        <p className="ax-banner__pre">
          <i /> {fest.host} presents <i />
        </p>
        <h2 id="ax-banner-title" className="ax-banner__title">
          <span className="ax-banner__word">{fest.name}</span>
          <span className="ax-banner__year">{fest.year}</span>
        </h2>
        <p className="ax-banner__tag">
          {fest.tagline_lead} <b>{fest.tagline_accent}</b>
        </p>
        <p className="ax-banner__dates">
          {fest.dates_range} <b>{fest.month}</b> {fest.year}
        </p>
      </div>
    </section>
  );
}
