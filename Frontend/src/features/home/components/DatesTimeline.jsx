import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useHomeContent } from '../hooks/useHomeContent';
import { useMedia } from '../hooks/useScrollFx';

/**
 * The meet dates as a vertical scrolling sequence. On wide screens the
 * section pins: the big date on the left swaps day by day while a vertical
 * rail fills and the matching day lights up on the right. On small screens
 * it flows as a plain vertical timeline.
 */
export default function DatesTimeline() {
  const { fest, days } = useHomeContent();
  const ref = useRef(null);
  const wide = useMedia('(min-width: 900px)');
  const [prog, setProg] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = wide ? -r.top / Math.max(1, r.height - vh) : (vh * 0.75 - r.top) / Math.max(1, r.height);
      setProg(Math.max(0, Math.min(1, p)));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, [wide]);

  const active = prog < 0.34 ? 0 : prog < 0.67 ? 1 : 2;
  const cur = days[Math.min(active, days.length - 1)];

  return (
    <section ref={ref} className="ax-dates" aria-labelledby="ax-dates-title" style={{ '--prog': prog }}>
      <div className="ax-dates__pin ax-paper">
        <div className="ax-dates__block" aria-hidden="true" />

        <div className="ax-wrap ax-dates__inner">
          <div className="ax-dates__left">
            <header className="ax-dates__head">
              <p className="ax-kicker">
                <span>05</span> The dates
              </p>
              <h2 id="ax-dates-title" className="ax-display ax-dates__title">
                Three days.
                <br />
                <em>One meet.</em>
              </h2>
            </header>

            <div className="ax-dates__big" key={cur.iso} aria-hidden="true">
              <b>{cur.date}</b>
              <span className="ax-dates__big-month">
                {cur.month}
                <br />
                {fest.year}
              </span>
              <span className="ax-dates__big-meta">
                {cur.weekday} · Day {Number(cur.day)} of {days.length}
              </span>
            </div>
          </div>

          <div className="ax-dates__rail" aria-hidden="true">
            <i />
            {days.map((d, i) => (
              <span key={d.iso} className={`ax-dates__node ${active >= i ? 'is-on' : ''}`} style={{ top: `${i * 50}%` }} />
            ))}
          </div>

          <ol className="ax-dates__track">
            {days.map((d, i) => (
              <li key={d.iso} className={`ax-day ax-day--${i + 1} ${active === i ? 'is-on' : ''} ${active > i ? 'is-past' : ''}`}>
                <span className="ax-day__label">
                  Day {d.day} · {d.weekday}
                </span>
                <time className="ax-day__date" dateTime={d.iso}>
                  <b>{d.date}</b>
                  <span>{d.month} {fest.year}</span>
                </time>
                <span className="ax-day__week">Day {Number(d.day)} of {days.length}</span>
              </li>
            ))}
          </ol>
        </div>

        <p className="ax-wrap ax-dates__note">
          Match-by-match timings are published on the schedule.
          <Link to="/fixtures" className="ax-link">
            Open the schedule <ArrowRight aria-hidden="true" />
          </Link>
        </p>
      </div>
    </section>
  );
}
