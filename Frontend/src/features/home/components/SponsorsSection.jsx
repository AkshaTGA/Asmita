import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

/**
 * The original seed data filled logo_url with these specific stock photos (not real marks), so only
 * those exact images are hidden. Any image an admin sets — from any host — is shown.
 */
const SEED_PLACEHOLDER_PHOTOS = [
  'photo-1599305445671-ac291c95aaa9',
  'photo-1586528116311-ad8dd3c8310d',
  'photo-1551288049-bebda4e38f71',
  'photo-1585829365295-ab7cd400c167',
  'photo-1517649763962-0c623266ddc0',
  'photo-1555396273-367ea4eb4db5',
];

const sponsorImage = (raw) => {
  const url = String(raw || '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url) && !(url.startsWith('/') && !url.startsWith('//'))) return '';
  if (SEED_PLACEHOLDER_PHOTOS.some((id) => url.includes(id))) return '';
  return url;
};

/** Sponsor image with a name fallback when the URL is missing or fails to load. */
function SponsorMedia({ sponsor }) {
  const src = sponsorImage(sponsor.logo_url);
  const [failedSrc, setFailedSrc] = useState(null);
  if (!src || failedSrc === src) return <span className="ax-sponsor__name">{sponsor.name}</span>;
  return (
    <span className="ax-sponsor__media">
      <img
        className="ax-sponsor__logo"
        src={src}
        alt={sponsor.name}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
      />
    </span>
  );
}

export default function SponsorsSection({ sponsors }) {
  const list = sponsors.filter((s) => s && s.name);
  const loop = [...list, ...list];

  return (
    <section className="ax-sponsors ax-paper" aria-labelledby="ax-sponsors-title">
      <div className="ax-wrap">
        <header className="ax-sponsors__head">
          <p className="ax-kicker" data-reveal>
            <span>06</span> Past sponsors
          </p>
          <h2 id="ax-sponsors-title" className="ax-display ax-sponsors__title" data-reveal style={{ '--d': '0.08s' }}>
            In our <em>corner</em>
          </h2>
          <p className="ax-sponsors__lede" data-reveal style={{ '--d': '0.16s' }}>
            Brands that have stood behind ASMITA in past editions.
          </p>
        </header>
      </div>

      {list.length === 0 ? (
        <div className="ax-wrap">
          <div className="ax-sponsors__empty" data-reveal>
            <b>Sponsor wall</b>
            <span>Partners for ASMITA 2026 will be announced here.</span>
          </div>
        </div>
      ) : (
        <>
          <div className="ax-marquee" aria-hidden="true">
            <div className="ax-marquee__track">
              {loop.map((s, i) => (
                <span key={`${s.id}-${i}`} className="ax-marquee__item">
                  {s.name}
                  <i />
                </span>
              ))}
            </div>
          </div>

          <div className="ax-wrap">
            <ul className="ax-sponsors__grid">
              {list.map((s, i) => (
                <li key={s.id || s.name} data-reveal style={{ '--d': `${(i % 3) * 0.08}s` }}>
                  <a
                    className="ax-sponsor"
                    href={s.website_url || undefined}
                    target="_blank"
                    rel="noreferrer"
                    style={{ '--c': ['#E0262B', '#1E63D6', '#C9862F', '#6A3FD1', '#0FA3D6', '#EE6A23'][i % 6] }}
                  >
                    <span className="ax-sponsor__cat">{s.category || 'Partner'}</span>
                    <SponsorMedia sponsor={s} />
                    {s.website_url && <ArrowUpRight className="ax-sponsor__go" aria-hidden="true" />}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
