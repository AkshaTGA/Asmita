import React, { useEffect, useState } from 'react';
import { useHomeContent } from '../hooks/useHomeContent';

function remaining(target) {
  const diff = Math.max(0, target - Date.now());
  return {
    diff,
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

const pad = (n) => String(n).padStart(2, '0');

/** Each digit rolls in when it changes. */
function Digits({ value }) {
  return (
    <span className="ax-count__digits" aria-hidden="true">
      {pad(value)
        .split('')
        .map((d, i) => (
          <span className="ax-count__digit" key={`${i}-${d}`}>
            {d}
          </span>
        ))}
    </span>
  );
}

export default function CountdownSection() {
  const { fest } = useHomeContent();
  const TARGET = new Date(fest.startsAt).getTime();
  const END = new Date(fest.endsAt).getTime();
  const [r, setR] = useState(() => remaining(TARGET));

  useEffect(() => {
    setR(remaining(TARGET));
    const id = setInterval(() => setR(remaining(TARGET)), 1000);
    return () => clearInterval(id);
  }, [TARGET]);

  const live = r.diff === 0 && Date.now() <= END;
  const over = Date.now() > END;

  const units = [
    { key: 'days', label: 'Days', value: r.days, tone: 'gold' },
    { key: 'hours', label: 'Hours', value: r.hours, tone: 'cyan' },
    { key: 'minutes', label: 'Minutes', value: r.minutes, tone: 'violet' },
    { key: 'seconds', label: 'Seconds', value: r.seconds, tone: 'red' },
  ];

  return (
    <section className="ax-count ax-grain" aria-labelledby="ax-count-title" data-parallax>
      <div className="ax-count__bars" aria-hidden="true">
        <i /> <i /> <i /> <i /> <i />
      </div>
      <div className="ax-count__ghost" aria-hidden="true">
        {pad(r.days)}
      </div>

      <div className="ax-wrap ax-count__inner">
        <header className="ax-count__head" data-reveal>
          <p className="ax-kicker ax-kicker--light">
            <span>02</span> The countdown
          </p>
          <h2 id="ax-count-title" className="ax-count__title">
            {live ? 'The meet is on.' : over ? 'That’s a wrap.' : 'Until the first whistle'}
          </h2>
        </header>

        {!live && !over && (
          <div className="ax-count__grid" role="timer" aria-live="off" aria-label={`${r.days} days, ${r.hours} hours, ${r.minutes} minutes and ${r.seconds} seconds to go`}>
            {units.map((u, i) => (
              <div key={u.key} className={`ax-count__unit ax-count__unit--${u.tone}`} data-reveal style={{ '--d': `${0.1 + i * 0.1}s` }}>
                <Digits value={u.value} />
                <span className="ax-count__label">{u.label}</span>
              </div>
            ))}
          </div>
        )}

        <p className="ax-count__foot" data-reveal style={{ '--d': '0.5s' }}>
          Opening day · <b>{fest.opening_label}</b> · {fest.location_label}
        </p>
      </div>
    </section>
  );
}
