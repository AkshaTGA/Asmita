import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import './bracket.css';

/**
 * FIFA-style knockout bracket for one sport.
 * Two mirrored halves (Round of 16 → Quarter-finals → Semi-finals) meet at
 * the Final in the centre, with the Bronze final beneath it.
 *
 * Matches carry only a free-text round name, so each one is placed by that
 * name ("Quarter-Final 2" → second quarter-final). Slots with no match yet
 * show TBD. Hovering a team highlights every match that team has played.
 */

const ROUND_TESTS = [
  ['bronze', /bronze|third|3rd/i],
  ['sf', /semi/i],
  ['qf', /quarter/i],
  ['r16', /round of 16|r16|pre-?quarter|last 16/i],
  ['final', /final/i],
];
const SIZES = { r16: 8, qf: 4, sf: 2, final: 1, bronze: 1 };
const LABELS = { r16: 'Round of 16', qf: 'Quarter-final', sf: 'Semi-final' };

const roundOf = (m) => {
  const name = m.round_name || m.round || '';
  const hit = ROUND_TESTS.find(([, re]) => re.test(name));
  return hit ? hit[0] : null;
};
const numberIn = (m) => {
  const n = String(m.round_name || m.round || '').match(/(\d+)/);
  return n ? Number(n[1]) : null;
};

function place(matches) {
  const slots = Object.fromEntries(Object.entries(SIZES).map(([k, n]) => [k, Array(n).fill(null)]));
  const byRound = {};
  matches.forEach((m) => {
    const r = roundOf(m);
    if (r) (byRound[r] ||= []).push(m);
  });
  Object.entries(byRound).forEach(([r, list]) => {
    list
      .sort((a, b) => (numberIn(a) ?? 99) - (numberIn(b) ?? 99) || new Date(a.start_time || a.scheduled_start || 0) - new Date(b.start_time || b.scheduled_start || 0))
      .forEach((m) => {
        const n = numberIn(m);
        const want = n && n <= slots[r].length && !slots[r][n - 1] ? n - 1 : slots[r].indexOf(null);
        if (want >= 0) slots[r][want] = m;
      });
  });
  return slots;
}

const isPlayed = (m) => m && (m.status === 'COMPLETED' || m.status === 'LIVE');

function statusLabel(m) {
  if (!m) return 'To be decided';
  if (m.status === 'LIVE') return 'Live';
  if (m.status === 'COMPLETED') return 'Full time';
  const t = m.start_time || m.scheduled_start;
  if (!t) return 'Scheduled';
  const d = new Date(t);
  return `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
}

function Team({ name, score, win, played, hover, setHover }) {
  const real = name && name !== 'TBD';
  return (
    <div
      className={`ax-bk__team ${win ? 'is-win' : ''} ${real && hover === name ? 'is-hl' : ''}`}
      onMouseEnter={() => real && setHover(name)}
      onMouseLeave={() => setHover(null)}
    >
      <span className="ax-bk__name" title={name}>{name || 'TBD'}</span>
      <span className="ax-bk__score">{played ? score ?? 0 : ''}</span>
    </div>
  );
}

function MatchCard({ m, code, hover, setHover, big = false, title }) {
  const a = m?.team_a_name || 'TBD';
  const b = m?.team_b_name || 'TBD';
  const played = isPlayed(m);
  const done = m?.status === 'COMPLETED';
  const winA = done && m.winner_team_id != null && m.winner_team_id === m.team_a_id;
  const winB = done && m.winner_team_id != null && m.winner_team_id === m.team_b_id;
  const involved = hover && (hover === a || hover === b);
  const body = (
    <>
      {title && <p className="ax-bk__title">{title}</p>}
      <p className={`ax-bk__status ${m?.status === 'LIVE' ? 'is-live' : ''}`}>{statusLabel(m)}</p>
      <Team name={a} score={m?.current_score_a} win={winA} played={played} hover={hover} setHover={setHover} />
      <Team name={b} score={m?.current_score_b} win={winB} played={played} hover={hover} setHover={setHover} />
      {big && done && (winA || winB) && <p className="ax-bk__champ">Champions: {winA ? a : b}</p>}
    </>
  );
  const cls = `ax-bk__match ${big ? 'ax-bk__match--big' : ''} ${!m ? 'is-tbd' : ''} ${involved ? 'is-path' : ''}`;
  return (
    <div className="ax-bk__slot">
      <span className="ax-bk__code">{code}</span>
      {m ? (
        <Link to={`/matches/${m.id}`} className={cls}>
          {body}
        </Link>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </div>
  );
}

function Half({ side, slots, hover, setHover }) {
  // left half takes the first half of every round, right half the second
  const cut = (r) => {
    const all = slots[r];
    const h = all.length / 2;
    return side === 'left' ? all.slice(0, h) : all.slice(h);
  };
  const offset = { r16: side === 'left' ? 1 : 5, qf: side === 'left' ? 1 : 3, sf: side === 'left' ? 1 : 2 };
  const prefix = { r16: 'R', qf: 'QF', sf: 'SF' };
  return (
    <div className={`ax-bk__half ax-bk__half--${side}`}>
      {['r16', 'qf', 'sf'].map((r) => {
        const list = cut(r);
        const pairs = [];
        for (let i = 0; i < list.length; i += 2) pairs.push(list.slice(i, i + 2));
        return (
          <div key={r} className={`ax-bk__round ax-bk__round--${r}`}>
            {r === 'sf' ? (
              <div className="ax-bk__single">
                <MatchCard m={list[0]} code={`${prefix[r]}${offset[r]}`} hover={hover} setHover={setHover} />
              </div>
            ) : (
              pairs.map((p, i) => (
                <div key={i} className="ax-bk__pair">
                  {p.map((m, j) => (
                    <MatchCard key={j} m={m} code={`${prefix[r]}${offset[r] + i * 2 + j}`} hover={hover} setHover={setHover} />
                  ))}
                </div>
              ))
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function Bracket({ matches }) {
  const [hover, setHover] = useState(null);
  const slots = useMemo(() => place(matches), [matches]);
  const placed = Object.values(slots).flat().filter(Boolean).length;

  return (
    <div className="ax-bk">
      <div className="ax-bk__scroll">
        <div className="ax-bk__heads" aria-hidden="true">
          {['r16', 'qf', 'sf'].map((r) => <span key={`l${r}`}>{LABELS[r]}</span>)}
          <span className="ax-bk__heads-mid">Final</span>
          {['sf', 'qf', 'r16'].map((r) => <span key={`r${r}`}>{LABELS[r]}</span>)}
        </div>
        <div className="ax-bk__grid">
          <Half side="left" slots={slots} hover={hover} setHover={setHover} />
          <div className="ax-bk__centre">
            <MatchCard m={slots.final[0]} code="F" big title="Final" hover={hover} setHover={setHover} />
            <MatchCard m={slots.bronze[0]} code="B" big title="Bronze final" hover={hover} setHover={setHover} />
          </div>
          <Half side="right" slots={slots} hover={hover} setHover={setHover} />
        </div>
      </div>
      {placed === 0 && <p className="ax-bk__empty">The draw for this sport hasn’t been published yet. Slots fill in as knockout matches are scheduled.</p>}
    </div>
  );
}
