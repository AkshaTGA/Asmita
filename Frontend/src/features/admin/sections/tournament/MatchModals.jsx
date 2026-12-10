import React, { useMemo, useState } from 'react';
import { Button, Field, Modal, inputClass, useToast } from '../../components/ui';
import { errorText, toDateTimeLocal } from '../../lib/api';
import { matchesService } from '../../../matches/services/matches.service';
import { liveSportsService } from '../../../live-sports/services/live-sports.service';
import { tournamentAdminService as tournament } from '../../services/tournament.service';
import SlotPicker, { isSlotComplete, slotToValue, valueToSlot } from './SlotPicker';

const FREE_STATUSES = ['UPCOMING', 'POSTPONED', 'CANCELLED'];
const locked = (m) => m && (m.status === 'COMPLETED' || m.status === 'LIVE');
const getEntries = (m) => (
  Array.isArray(m?.entries) && m.entries.length
    ? m.entries
    : Array.isArray(m?.score_details?.entries) ? m.score_details.entries : []
);

/** Create or edit a fixture: who plays (fixed / TBD / rule / multi-entry race), when, where, which stage, visibility. */
export function MatchEditorModal({ match, defaultStageId, sportId, stages, matches, teams, venues, participants = [], onClose, onSaved }) {
  const { notify } = useToast();
  const isNew = !match;
  const existingEntries = getEntries(match);
  const [fixtureMode, setFixtureMode] = useState(
    !match?.team_a_id && !match?.team_b_id && existingEntries.length >= 2 ? 'multi' : 'teams'
  );
  const [entries, setEntries] = useState(() => (
    existingEntries.length
      ? existingEntries.map((e, idx) => ({
          lane: e.lane ?? idx + 1,
          name: e.name || '',
          college: e.college || '',
          team_id: e.team_id ? String(e.team_id) : '',
          participant_id: e.participant_id ?? null,
          score: e.score || '',
          rank: e.rank ?? null,
          medal: e.medal ?? null,
          points: e.points ?? 0
        }))
      : [
          { lane: 1, name: '', college: '', team_id: '', participant_id: null },
          { lane: 2, name: '', college: '', team_id: '', participant_id: null }
        ]
  ));
  const [slotA, setSlotA] = useState(() => slotToValue(match && match.team_a_id, match && match.team_a_source));
  const [slotB, setSlotB] = useState(() => slotToValue(match && match.team_b_id, match && match.team_b_source));
  const nextSlot = useMemo(() => {
    const inStage = matches.filter((m) => m.stage_id === (defaultStageId || null));
    return inStage.reduce((n, m) => Math.max(n, m.stage_slot || 0), 0) + 1;
  }, [matches, defaultStageId]);
  const [form, setForm] = useState({
    scheduled_start: toDateTimeLocal(match ? match.scheduled_start : new Date(Date.now() + 86400000).toISOString()),
    venue_id: match && match.venue_id ? String(match.venue_id) : '',
    stage_id: match ? (match.stage_id ? String(match.stage_id) : '') : defaultStageId ? String(defaultStageId) : '',
    stage_slot: match ? (match.stage_slot ? String(match.stage_slot) : '') : defaultStageId ? String(nextSlot) : '',
    status: match && FREE_STATUSES.includes(match.status) ? match.status : 'UPCOMING',
    is_published: match ? match.is_published !== false : true,
    allowOverride: false
  });
  const [saving, setSaving] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const frozen = locked(match);

  const updateEntry = (idx, patch) => {
    setEntries((prev) => prev.map((row, i) => {
      if (i !== idx) return row;
      const next = { ...row, ...patch };
      if (patch.team_id !== undefined && patch.team_id && !row.college) {
        const tm = teams.find((t) => String(t.id) === String(patch.team_id));
        if (tm) next.college = tm.college_name || tm.name || '';
      }
      return next;
    }));
  };

  const save = async () => {
    if (!form.scheduled_start) return notify('error', 'Choose a date and time');
    const cleanEntries = entries
      .filter((e) => e.name.trim() || e.participant_id)
      .map((e, idx) => ({
        ...e,
        lane: idx + 1,
        name: e.name.trim(),
        college: e.college.trim(),
        team_id: e.team_id ? Number(e.team_id) : null
      }));
    if (fixtureMode === 'multi' && cleanEntries.length < 2) {
      return notify('error', 'Add at least 2 competitors for a multi-entry race');
    }
    if (fixtureMode === 'teams' && (!isSlotComplete(slotA) || !isSlotComplete(slotB))) {
      return notify('error', 'Complete both team selections');
    }
    setSaving(true);
    try {
      const base = {
        scheduled_start: new Date(form.scheduled_start).toISOString(),
        venue_id: form.venue_id ? Number(form.venue_id) : null,
        is_published: form.is_published,
        allowOverride: form.allowOverride
      };
      let id = match && match.id;
      if (isNew) {
        const res = await matchesService.create({
          ...base,
          sport_id: Number(sportId),
          stage_id: form.stage_id ? Number(form.stage_id) : null,
          stage_slot: form.stage_id && form.stage_slot ? Number(form.stage_slot) : null
        });
        id = res.data.id;
      } else {
        await matchesService.update(id, frozen ? base : { ...base, status: form.status });
      }
      if (!frozen) {
        const stagePayload = {
          stage_id: form.stage_id ? Number(form.stage_id) : null,
          stage_slot: form.stage_id && form.stage_slot ? Number(form.stage_slot) : null
        };
        if (fixtureMode === 'multi') {
          await tournament.setMatchSlots(id, {
            team_a_id: null,
            team_b_id: null,
            team_a_source: null,
            team_b_source: null,
            ...stagePayload
          });
          await tournament.setMatchEntries(id, { entries: cleanEntries });
        } else {
          await tournament.setMatchSlots(id, {
            ...valueToSlot('a', slotA),
            ...valueToSlot('b', slotB),
            ...stagePayload
          });
        }
      }
      notify('success', 'Fixture saved');
      onSaved();
      onClose();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const pickerProps = { teams, matches, stages, selfId: match && match.id };
  return (
    <Modal
      title={isNew ? 'Add fixture' : `Edit fixture #${match.id}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={save}>Save fixture</Button>
        </>
      }
    >
      <div className="space-y-3">
        {frozen && <p className="rounded-lg bg-amber-500/10 p-2 text-xs text-amber-600">This match is {match.status.toLowerCase()}. Reopen it from “Result” before changing its teams or competitors.</p>}
        <fieldset disabled={frozen} className="space-y-3">
          <Field label="Fixture format">
            <select className={inputClass} value={fixtureMode} onChange={(e) => setFixtureMode(e.target.value)}>
              <option value="teams">2-Team Match (Team A vs Team B)</option>
              <option value="multi">Multi-Entry Race / Heat (2+ competitors)</option>
            </select>
          </Field>
          {fixtureMode === 'teams' ? (
            <>
              <SlotPicker label="Team A" value={slotA} onChange={setSlotA} {...pickerProps} />
              <SlotPicker label="Team B" value={slotB} onChange={setSlotB} {...pickerProps} />
            </>
          ) : (
            <div className="space-y-2 rounded-lg border border-[var(--line)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Competitors ({entries.length})</span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setEntries((prev) => [...prev, { lane: prev.length + 1, name: '', college: '', team_id: '', participant_id: null }])}
                >
                  + Add competitor
                </Button>
              </div>
              {participants.length > 0 && (
                <select
                  aria-label="Quick add registered athlete"
                  className={`${inputClass} !py-1.5`}
                  value=""
                  onChange={(e) => {
                    const pid = Number(e.target.value);
                    const p = participants.find((x) => x.id === pid);
                    if (!p) return;
                    setEntries((prev) => {
                      if (prev.some((row) => row.participant_id === p.id)) return prev;
                      const emptyIdx = prev.findIndex((row) => !row.name.trim() && !row.participant_id);
                      const rowData = {
                        lane: emptyIdx !== -1 ? emptyIdx + 1 : prev.length + 1,
                        name: p.full_name,
                        college: p.college_name || p.team_name || '',
                        team_id: String(p.team_id),
                        participant_id: p.id
                      };
                      if (emptyIdx !== -1) {
                        return prev.map((r, i) => (i === emptyIdx ? rowData : r));
                      }
                      return [...prev, rowData];
                    });
                  }}
                >
                  <option value="">+ Quick pick registered athlete…</option>
                  {participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} ({p.college_name || p.team_name})
                    </option>
                  ))}
                </select>
              )}
              {entries.map((entry, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-[var(--line)]/60 p-2 sm:border-0 sm:p-0">
                  <input
                    className={`${inputClass} sm:col-span-4 !py-1.5`}
                    placeholder={`Runner ${idx + 1}`}
                    value={entry.name}
                    onChange={(e) => updateEntry(idx, { name: e.target.value, participant_id: null })}
                  />
                  <input
                    className={`${inputClass} sm:col-span-3 !py-1.5`}
                    placeholder="College"
                    value={entry.college}
                    onChange={(e) => updateEntry(idx, { college: e.target.value })}
                  />
                  <select
                    className={`${inputClass} sm:col-span-4 !py-1.5`}
                    value={entry.team_id}
                    onChange={(e) => updateEntry(idx, { team_id: e.target.value })}
                  >
                    <option value="">Team (optional)</option>
                    {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <button
                    type="button"
                    className="sm:col-span-1 min-h-[36px] sm:min-h-0 rounded border border-red-500/30 sm:border-0 text-xs font-bold text-red-500 hover:text-red-400 disabled:opacity-30"
                    disabled={entries.length <= 2}
                    aria-label="Remove competitor"
                    onClick={() => setEntries((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Stage">
            <select className={inputClass} value={form.stage_id} onChange={(e) => set({ stage_id: e.target.value })}>
              <option value="">No stage</option>
              {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Position in stage">
            <input type="number" min="1" className={inputClass} value={form.stage_slot} disabled={!form.stage_id} onChange={(e) => set({ stage_slot: e.target.value })} />
          </Field>
        </div>
        <Field label="Date and time">
          <input type="datetime-local" className={inputClass} value={form.scheduled_start} onChange={(e) => set({ scheduled_start: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Venue">
            <select className={inputClass} value={form.venue_id} onChange={(e) => set({ venue_id: e.target.value })}>
              <option value="">TBD</option>
              {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </Field>
          {!isNew && !frozen && (
            <Field label="Status">
              <select className={inputClass} value={form.status} onChange={(e) => set({ status: e.target.value })}>
                {FREE_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm text-[var(--text)]">
          <input type="checkbox" className="h-4 w-4 accent-[var(--ember)]" checked={form.is_published} onChange={(e) => set({ is_published: e.target.checked })} />
          Show on the website
        </label>
        <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <input type="checkbox" className="h-4 w-4 accent-[var(--ember)]" checked={form.allowOverride} onChange={(e) => set({ allowOverride: e.target.checked })} />
          Allow overlapping time or venue (skip the scheduling-conflict check)
        </label>
      </div>
    </Modal>
  );
}

/** Live score, final result, corrections and reopening for one match. */
export function ResultModal({ match, onClose, onSaved }) {
  const { notify } = useToast();
  const [a, setA] = useState(match.current_score_a ?? '0');
  const [b, setB] = useState(match.current_score_b ?? '0');
  // Always start from "By score": a corrected score must not silently keep the previous winner.
  const [winner, setWinner] = useState('');
  const recorded = match.winner_team_id === match.team_a_id ? match.team_a_name : match.winner_team_id === match.team_b_id ? match.team_b_name : null;
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState('');
  const hasTeams = Boolean(match.team_a_id && match.team_b_id);
  const initialEntries = getEntries(match);
  const isMulti = !hasTeams && initialEntries.length >= 2;
  const [entries, setEntries] = useState(() => initialEntries.map((e, idx) => ({
    lane: e.lane ?? idx + 1,
    participant_id: e.participant_id ?? null,
    team_id: e.team_id ?? null,
    name: e.name || '',
    college: e.college || '',
    score: e.score || '',
    rank: e.rank ? String(e.rank) : '',
    medal: e.medal || '',
    points: e.points !== undefined && e.points !== null ? String(e.points) : '0'
  })));
  const done = match.status === 'COMPLETED';

  const run = async (name, fn, okText) => {
    setBusy(name);
    try {
      await fn();
      notify('success', okText);
      onSaved();
      onClose();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusy('');
    }
  };

  const entryPayload = () => entries.map((e) => ({
    ...e,
    rank: e.rank !== '' ? Number(e.rank) : null,
    medal: e.medal || null,
    points: e.points !== '' ? Number(e.points) : 0
  }));

  const stepScore = (setter, cur, delta) => {
    const n = parseInt(cur, 10);
    const base = Number.isNaN(n) ? 0 : n;
    setter(String(Math.max(0, base + delta)));
  };

  const assignPlace = (idx, place) => {
    const placeMeta = {
      1: { medal: 'gold', points: '10' },
      2: { medal: 'silver', points: '7' },
      3: { medal: 'bronze', points: '5' }
    };
    const pStr = place ? String(place) : '';
    setEntries((prev) => prev.map((row, i) => {
      if (i === idx) {
        if (!place) return { ...row, rank: '', medal: '', points: '0' };
        const meta = placeMeta[place] || { medal: '', points: row.points || '0' };
        return { ...row, rank: pStr, medal: meta.medal, points: meta.points };
      }
      if (place && row.rank === pStr) {
        return { ...row, rank: '', medal: '', points: '0' };
      }
      return row;
    }));
  };

  const complete = () => (
    isMulti
      ? tournament.completeMatch(match.id, { entries: entryPayload(), remarks: remarks || undefined })
      : tournament.completeMatch(match.id, { score_a: a, score_b: b, winner_team_id: winner ? Number(winner) : undefined, remarks: remarks || undefined })
  );

  const modalTitle = isMulti
    ? `Result: ${match.round_name || 'Race'} (${entries.length} competitors)`
    : `Result: ${match.team_a_name} vs ${match.team_b_name}`;

  return (
    <Modal title={modalTitle} onClose={onClose}>
      {!hasTeams && !isMulti ? (
        <p className="text-sm text-[var(--muted)]">Both teams (or at least 2 multi-entry competitors) must be set before a result can be entered.</p>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-[var(--muted)]">
            Status: <b className="text-[var(--text)]">{match.status}</b>.{' '}
            {isMulti
              ? 'Completing updates standings, awards medals (by medal or rank 1–3), and updates participant points.'
              : 'Completing a match updates standings and moves the winner (or loser) into the matches it feeds.'}
          </p>
          {isMulti ? (
            <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
              {entries.map((entry, idx) => (
                <div key={`${entry.lane}-${entry.name}`} className="rounded-lg border border-[var(--line)] p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[var(--text)]">
                      Lane {entry.lane} · {entry.name}{entry.college ? ` (${entry.college})` : ''}
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => assignPlace(idx, entry.rank === String(p) ? null : p)}
                          className={`rounded px-2 py-1 text-[11px] font-bold border transition ${
                            entry.rank === String(p)
                              ? 'bg-[var(--ember)] text-white border-[var(--ember)]'
                              : 'border-[var(--line-strong)] text-[var(--text)] hover:bg-[var(--surface-2)]'
                          }`}
                        >
                          {p === 1 ? '1st' : p === 2 ? '2nd' : '3rd'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Field label="Rank">
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        className={`${inputClass} !py-1.5`}
                        value={entry.rank}
                        onChange={(e) => setEntries((prev) => prev.map((r, i) => i === idx ? { ...r, rank: e.target.value } : r))}
                      />
                    </Field>
                    <Field label="Score / Time">
                      <input
                        className={`${inputClass} !py-1.5`}
                        placeholder="e.g. 10.82s"
                        value={entry.score}
                        onChange={(e) => setEntries((prev) => prev.map((r, i) => i === idx ? { ...r, score: e.target.value } : r))}
                      />
                    </Field>
                    <Field label="Medal">
                      <select
                        className={`${inputClass} !py-1.5`}
                        value={entry.medal}
                        onChange={(e) => setEntries((prev) => prev.map((r, i) => i === idx ? { ...r, medal: e.target.value } : r))}
                      >
                        <option value="">Auto (1-3)</option>
                        <option value="gold">Gold</option>
                        <option value="silver">Silver</option>
                        <option value="bronze">Bronze</option>
                      </select>
                    </Field>
                    <Field label="Pts">
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        className={`${inputClass} !py-1.5`}
                        value={entry.points}
                        onChange={(e) => setEntries((prev) => prev.map((r, i) => i === idx ? { ...r, points: e.target.value } : r))}
                      />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Field label={match.team_a_name}>
                    <input className={inputClass} inputMode="numeric" value={a} onChange={(e) => setA(e.target.value)} />
                  </Field>
                  <div className="flex gap-1">
                    {[-1, 1, 2, 3].map((d) => (
                      <Button key={d} size="sm" variant="secondary" className="flex-1" onClick={() => stepScore(setA, a, d)}>
                        {d > 0 ? `+${d}` : d}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Field label={match.team_b_name}>
                    <input className={inputClass} inputMode="numeric" value={b} onChange={(e) => setB(e.target.value)} />
                  </Field>
                  <div className="flex gap-1">
                    {[-1, 1, 2, 3].map((d) => (
                      <Button key={d} size="sm" variant="secondary" className="flex-1" onClick={() => stepScore(setB, b, d)}>
                        {d > 0 ? `+${d}` : d}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              <Field label="Winner" hint={`Leave on “By score” unless the winner differs from the score (e.g. a shoot-out).${done && recorded ? ` Currently recorded: ${recorded}.` : ''}`}>
                <select className={inputClass} value={winner} onChange={(e) => setWinner(e.target.value)}>
                  <option value="">By score</option>
                  <option value={match.team_a_id}>{match.team_a_name}</option>
                  <option value={match.team_b_id}>{match.team_b_name}</option>
                </select>
              </Field>
            </>
          )}
          <Field label="Note (optional)">
            <input className={inputClass} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            {!done && match.status !== 'LIVE' && (
              <Button variant="secondary" loading={busy === 'live'} onClick={() => run('live', () => matchesService.update(match.id, { status: 'LIVE' }), 'Match is live')}>Mark live</Button>
            )}
            {match.status === 'LIVE' && (
              <Button
                variant="secondary"
                loading={busy === 'score'}
                onClick={() => run(
                  'score',
                  () => liveSportsService.updateScore(match.id, isMulti ? { entries: entryPayload() } : { current_score_a: a, current_score_b: b }),
                  'Live score updated'
                )}
              >
                Update live score
              </Button>
            )}
            <Button loading={busy === 'complete'} onClick={() => run('complete', complete, done ? 'Result corrected' : 'Match completed')}>
              {done ? 'Save corrected result' : 'Complete match'}
            </Button>
            {done && (
              <Button variant="danger" loading={busy === 'reopen'} onClick={() => run('reopen', () => tournament.reopenMatch(match.id), 'Match reopened')}>Reopen</Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
