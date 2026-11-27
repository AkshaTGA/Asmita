import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { SPORT_ART, TILE_COLORS, slug } from '../data/homeContent';
import { prefersReducedMotion } from '../hooks/useScrollFx';

/** Subtle 3D tilt that follows the pointer. */
const tilt = {
  onPointerMove(e) {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
    el.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -8}deg`);
  },
  onPointerLeave(e) {
    e.currentTarget.style.setProperty('--ry', '0deg');
    e.currentTarget.style.setProperty('--rx', '0deg');
  },
};

const fixturesPath = (sport) => `/sports/${sport.id}`;

function FeatureCard({ sport, art, index, slot }) {
  return (
    <Link
      to={fixturesPath(sport)}
      className={`ax-sport ax-sport--${slot} ax-sport--${art.kind}`}
      style={{ '--c': art.color, '--ink': art.ink, '--d': `${(index % 4) * 0.08}s` }}
      data-reveal
      aria-label={`${sport.name} — open fixtures`}
      {...tilt}
    >
      <div className="ax-sport__media">
        <img src={art.src} alt="" loading="lazy" decoding="async" style={{ objectPosition: art.pos }} />
      </div>
      <div className="ax-sport__wash" aria-hidden="true" />
      <div className="ax-sport__slash" aria-hidden="true" />
      <span className="ax-sport__num" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="ax-sport__body">
        <h3 className="ax-sport__name">{sport.name}</h3>
        <p className="ax-sport__desc">{sport.description}</p>
        <span className="ax-sport__cta">
          Fixtures <ArrowUpRight aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export function Tile({ sport, index, color }) {
  return (
    <Link
      to={fixturesPath(sport)}
      className="ax-tile"
      style={{ '--c': color, '--d': `${(index % 6) * 0.06}s` }}
      data-reveal
      aria-label={`${sport.name} — open fixtures`}
    >
      <span className="ax-tile__num">{String(index + 1).padStart(2, '0')}</span>
      <span className="ax-tile__name">{sport.name}</span>
      <span className="ax-tile__desc">{sport.description}</span>
      <span className="ax-tile__go" aria-hidden="true">
        <ArrowUpRight />
      </span>
    </Link>
  );
}

export default function SportsSection({ sports }) {
  const { featured, rest } = useMemo(() => {
    const order = Object.keys(SPORT_ART);
    const f = [];
    const r = [];
    sports.forEach((s) => (SPORT_ART[slug(s.name)] ? f : r).push(s));
    f.sort((a, b) => order.indexOf(slug(a.name)) - order.indexOf(slug(b.name)));
    return { featured: f, rest: r };
  }, [sports]);

  return (
    <section id="sports" className="ax-sports ax-paper" aria-labelledby="ax-sports-title">
      <div className="ax-sports__ribbon" aria-hidden="true" data-parallax>
        <i /> <i /> <i />
      </div>
      <div className="ax-wrap">
        <header className="ax-sports__head">
          <div data-reveal>
            <p className="ax-kicker">
              <span>03</span> The sports
            </p>
            <h2 id="ax-sports-title" className="ax-display ax-sports__title">
              Enter the <em>arena</em>
            </h2>
          </div>
          <div className="ax-sports__count" data-reveal style={{ '--d': '0.12s' }}>
            <b>{sports.length}</b>
            <span>
              disciplines.
              <br />
              Pick one to open its fixtures.
            </span>
          </div>
        </header>

        <div className="ax-sports__bento">
          {featured.map((s, i) => (
            <FeatureCard key={s.id} sport={s} index={i} art={SPORT_ART[slug(s.name)]} slot={`f${i + 1}`} />
          ))}
        </div>

      </div>
    </section>
  );
}
