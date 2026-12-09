import React, { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import { POSTER_ART } from '../data/homeContent';

export default function FAQSection({ faqs }) {
  const [open, setOpen] = useState(0);
  const uid = useId();

  return (
    <section className="ax-faq" aria-labelledby="ax-faq-title">
      <div className="ax-wrap ax-faq__inner">
        <aside className="ax-faq__side">
          <p className="ax-kicker" data-reveal>
            <span>06</span> FAQs
          </p>
          <h2 id="ax-faq-title" className="ax-display ax-faq__title" data-reveal style={{ '--d': '0.08s' }}>
            Questions,
            <br />
            <em>answered.</em>
          </h2>
          <figure className="ax-faq__art" data-reveal style={{ '--d': '0.16s' }} aria-hidden="true">
            <img src={POSTER_ART.leap} alt="" loading="lazy" />
          </figure>
        </aside>

        <div className="ax-faq__list">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            const bid = `${uid}-b${i}`;
            const pid = `${uid}-p${i}`;
            return (
              <div key={f.q} className={`ax-qa ${isOpen ? 'is-open' : ''}`} data-reveal style={{ '--d': `${Math.min(i, 5) * 0.06}s` }}>
                <h3 className="ax-qa__h">
                  <button
                    id={bid}
                    type="button"
                    className="ax-qa__q"
                    aria-expanded={isOpen}
                    aria-controls={pid}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                  >
                    <span className="ax-qa__n">{String(i + 1).padStart(2, '0')}</span>
                    <span className="ax-qa__text">{f.q}</span>
                    <span className="ax-qa__icon" aria-hidden="true">
                      <Plus />
                    </span>
                  </button>
                </h3>
                <div id={pid} role="region" aria-labelledby={bid} className="ax-qa__a" inert={isOpen ? undefined : ''}>
                  <div>
                    <p>{f.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
