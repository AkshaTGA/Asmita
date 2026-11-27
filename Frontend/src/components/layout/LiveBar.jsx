import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLiveMatches } from '../../services/liveMatches';

/**
 * Red strip just under the navbar, on every page, while any match is LIVE.
 * Each match links to its sport page. Hidden entirely when nothing is live.
 */
export default function LiveBar() {
  const live = useLiveMatches();
  const on = live.length > 0;

  // lets page padding make room for the bar (see --ax-live-h in poster.css)
  useEffect(() => {
    document.documentElement.classList.toggle('ax-has-live', on);
    return () => document.documentElement.classList.remove('ax-has-live');
  }, [on]);

  if (!on) return null;

  // News-ticker: the row always scrolls sideways. Repeat the matches until a
  // run is long enough to fill the screen, then render it twice for a seamless loop.
  const reps = Math.max(1, Math.ceil(6 / live.length));
  const run = Array.from({ length: reps }, () => live).flat();
  const renderRun = (keyPrefix) =>
    run.map((m, i) => (
      <Link
        key={`${keyPrefix}-${m.id}-${i}`}
        to={m.sport_id != null ? `/sports/${m.sport_id}` : '/fixtures'}
        className="ax-livebar__item"
        tabIndex={keyPrefix === 'b' ? -1 : undefined}
      >
        <span className="ax-livebar__sport">{m.sport_name || 'Match'}</span>
        <span>
          {m.team_a_name || 'TBD'} <b>{m.current_score_a ?? 0}</b> – <b>{m.current_score_b ?? 0}</b> {m.team_b_name || 'TBD'}
        </span>
        {m.venue_name && <span className="ax-livebar__venue">{m.venue_name}</span>}
        <i className="ax-livebar__sep" aria-hidden="true" />
      </Link>
    ));
  const seconds = Math.max(18, run.length * 7);

  return (
    <div className="ax-livebar" role="region" aria-label="Live matches">
      <span className="ax-livebar__badge">
        <i aria-hidden="true" /> Live now
      </span>
      <div className="ax-livebar__track is-ticker">
        <div className="ax-livebar__row" style={{ animationDuration: `${seconds}s` }}>
          {renderRun('a')}
          <span aria-hidden="true">{renderRun('b')}</span>
        </div>
      </div>
    </div>
  );
}
