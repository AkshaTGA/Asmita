import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Spinner, inputClass, useToast } from '../components/ui';
import { matchesService } from '../../matches/services/matches.service';
import { liveSportsService } from '../../live-sports/services/live-sports.service';
import { sportsService } from '../../sports/services/sports.service';
import { ResultModal } from './tournament/MatchModals';
import { errorText, formatDateTime, unwrap } from '../lib/api';
import useList from '../lib/useList';

const STATUS_FILTERS = ['ALL', 'LIVE', 'UPCOMING', 'COMPLETED'];
const STATUS_ORDER = { LIVE: 0, UPCOMING: 1, POSTPONED: 2, COMPLETED: 3, CANCELLED: 4 };
const STATUS_TONE = { LIVE: 'live', COMPLETED: 'good', UPCOMING: 'neutral', POSTPONED: 'warn', CANCELLED: 'bad' };

const entriesOf = (m) => (
  Array.isArray(m?.entries) && m.entries.length
    ? m.entries
    : Array.isArray(m?.score_details?.entries) ? m.score_details.entries : []
);

export default function QuickScoreSection() {
  const { notify } = useToast();
  const [sports] = useList(useCallback(() => sportsService.getAll(), []));
  const [matches, setMatches] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sportFilter, setSportFilter] = useState('');
  const [query, setQuery] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [resultMatch, setResultMatch] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await matchesService.getAll({ includeUnpublished: 'true' });
      setMatches(unwrap(res, []));
    } catch (err) {
      setMatches([]);
      notify('error', errorText(err));
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!matches) return [];
    const q = query.trim().toLowerCase();
    return [...matches]
      .filter((m) => {
        if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
        if (sportFilter && String(m.sport_id) !== String(sportFilter)) return false;
        if (!q) return true;
        const entryText = entriesOf(m).map((e) => `${e.name || ''} ${e.college || ''}`).join(' ').toLowerCase();
        return (
          (m.sport_name || '').toLowerCase().includes(q) ||
          (m.round_name || '').toLowerCase().includes(q) ||
          (m.team_a_name || '').toLowerCase().includes(q) ||
          (m.team_b_name || '').toLowerCase().includes(q) ||
          entryText.includes(q)
        );
      })
      .sort((a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9) || a.id - b.id);
  }, [matches, statusFilter, sportFilter, query]);

  const stepMatchScore = async (m, side, delta) => {
    const key = `${m.id}-${side}-${delta}`;
    setBusyKey(key);
    try {
      const payload = side === 'a' ? { delta_a: delta, auto_live: true } : { delta_b: delta, auto_live: true };
      const res = await liveSportsService.updateScore(m.id, payload);
      const updated = res?.data;
      if (updated) {
        setMatches((prev) => (prev || []).map((x) => (x.id === m.id ? updated : x)));
      } else {
        await load();
      }
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusyKey('');
    }
  };

  const goLive = async (m) => {
    setBusyKey(`${m.id}-live`);
    try {
      await matchesService.update(m.id, { status: 'LIVE' });
      notify('success', `${m.round_name || `Match #${m.id}`} is now LIVE`);
      await load();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="space-y-4">
      <Card
        title="Quick score desk"
        actions={(
          <Button size="sm" variant="secondary" onClick={load}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        )}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === s
                    ? 'bg-[var(--ember)] text-white'
                    : 'border border-[var(--line-strong)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {s === 'ALL' ? 'All' : s}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              aria-label="Filter by sport"
              className={inputClass}
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
            >
              <option value="">All sports</option>
              {sports.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input
              type="search"
              placeholder="Search team, athlete, round…"
              className={inputClass}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {matches === null ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <Card><EmptyState title="No matching fixtures" hint="Adjust filters or create fixtures under Fixtures & Bracket." /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((m) => {
            const entries = entriesOf(m);
            const hasTeams = Boolean(m.team_a_id && m.team_b_id);
            const isMulti = !hasTeams && entries.length >= 2;
            const ready = hasTeams || isMulti;
            const orderedEntries = isMulti
              ? [...entries].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || (a.lane ?? 0) - (b.lane ?? 0))
              : [];

            return (
              <Card key={m.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[var(--ember)] uppercase">
                    #{m.id} · {m.sport_name} · {m.round_name}
                  </span>
                  <Badge tone={STATUS_TONE[m.status]}>{m.status}</Badge>
                </div>

                {isMulti ? (
                  <div className="space-y-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-2.5">
                    {orderedEntries.map((e, idx) => (
                      <div key={`${e.lane || idx}-${e.name}`} className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-[var(--text)]">
                          {e.rank ? `#${e.rank} ` : `${e.lane || idx + 1}. `}{e.name}{e.college ? ` (${e.college})` : ''}
                        </span>
                        {(e.score || e.medal) && (
                          <span className="shrink-0 font-mono text-[var(--muted)]">
                            {[e.score, e.medal].filter(Boolean).join(' · ')}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2">
                      <span className="min-w-0 truncate text-sm font-bold text-[var(--text)]">{m.team_a_name}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasTeams && m.status !== 'COMPLETED' && (
                          <>
                            <Button size="sm" variant="secondary" loading={busyKey === `${m.id}-a--1`} onClick={() => stepMatchScore(m, 'a', -1)}>−1</Button>
                            <span className="min-w-[2.2rem] text-center font-mono text-lg font-extrabold text-[var(--text)]">{m.current_score_a ?? 0}</span>
                            <Button size="sm" variant="secondary" loading={busyKey === `${m.id}-a-1`} onClick={() => stepMatchScore(m, 'a', 1)}>+1</Button>
                          </>
                        )}
                        {(!hasTeams || m.status === 'COMPLETED') && (
                          <span className="font-mono text-lg font-extrabold text-[var(--text)]">{m.current_score_a ?? 0}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2">
                      <span className="min-w-0 truncate text-sm font-bold text-[var(--text)]">{m.team_b_name}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasTeams && m.status !== 'COMPLETED' && (
                          <>
                            <Button size="sm" variant="secondary" loading={busyKey === `${m.id}-b--1`} onClick={() => stepMatchScore(m, 'b', -1)}>−1</Button>
                            <span className="min-w-[2.2rem] text-center font-mono text-lg font-extrabold text-[var(--text)]">{m.current_score_b ?? 0}</span>
                            <Button size="sm" variant="secondary" loading={busyKey === `${m.id}-b-1`} onClick={() => stepMatchScore(m, 'b', 1)}>+1</Button>
                          </>
                        )}
                        {(!hasTeams || m.status === 'COMPLETED') && (
                          <span className="font-mono text-lg font-extrabold text-[var(--text)]">{m.current_score_b ?? 0}</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--muted)]">
                  <span className="truncate">{formatDateTime(m.scheduled_start)}{m.venue_name ? ` · ${m.venue_name}` : ''}</span>
                  <div className="flex flex-wrap gap-2">
                    {ready && m.status === 'UPCOMING' && (
                      <Button size="sm" variant="secondary" loading={busyKey === `${m.id}-live`} onClick={() => goLive(m)}>
                        Go live
                      </Button>
                    )}
                    <Button size="sm" disabled={!ready} onClick={() => setResultMatch(m)}>
                      {m.status === 'COMPLETED' ? 'Edit result' : 'Score / Finish'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {resultMatch && (
        <ResultModal
          match={resultMatch}
          onClose={() => setResultMatch(null)}
          onSaved={load}
        />
      )}
    </div>
  );
}
