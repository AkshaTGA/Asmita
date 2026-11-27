import React from 'react';
import { useHomeContent } from '../hooks/useHomeContent';

export default function GallerySection() {
  const { gallery } = useHomeContent();
  return (
    <section className="ax-gallery" aria-labelledby="ax-gallery-title">
      <div className="ax-wrap">
        <header className="ax-gallery__head">
          <p className="ax-kicker" data-reveal>
            <span>04</span> Gallery
          </p>
          <h2 id="ax-gallery-title" className="ax-gallery__title" data-reveal style={{ '--d': '0.08s' }}>
            <span className="ax-gallery__outline">Sweat.</span> <span>Grit.</span>{' '}
            <span className="ax-gallery__red">Glory.</span>
          </h2>
        </header>

        <div className="ax-gallery__grid">
          {gallery.map((g, i) => (
            <figure
              key={g.src}
              className={`ax-shot ax-shot--${g.area} ${g.kind === 'art' ? 'is-art' : ''}`}
              data-reveal
              data-parallax
              style={{ '--d': `${(i % 3) * 0.1}s` }}
            >
              <div className="ax-shot__img">
                <img src={g.src} alt={`${g.title} — ${g.note}`} loading="lazy" decoding="async" />
              </div>
              <figcaption className="ax-shot__cap">
                <b>{g.title}</b>
                <span>{g.note}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
