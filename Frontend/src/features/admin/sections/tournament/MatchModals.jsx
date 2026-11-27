import React, { useMemo, useState } from 'react';
import { Button, Field, Modal, inputClass, useToast } from '../../components/ui';
import { errorText, toDateTimeLocal } from '../../lib/api';
import { matchesService } from '../../../matches/services/matches.service';
import { liveSportsService } from '../../../live-sports/services/live-sports.service';
import { tournamentAdminService as tournament } from '../../services/tournament.service';
import SlotPicker, { isSlotComplete, slotToValue, valueToSlot } from './SlotPicker';

const FREE_STATUSES = ['UPCOMING', 'POSTPONED', 'CANCELLED'];
const locked = (m) => m && (m.status === 'COMPLETED' || m.status === 'LIVE');

/** Create or edit a fixture: who plays (fixed / TBD / rule), when, where, which stage, visibility. */
export function MatchEditorModal({ match, defaultStageId, sportId, stages, matches, teams, venues, onClose, onSaved }) {
  const { notify } = useToast();
  const isNew = !match;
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

  const save = async () => {
    if (!form.scheduled_start) return notify('error', 'Choose a date and time');
    if (!isSlotComplete(slotA) || !isSlotComplete(slotB)) return notify('error', 'Complete both team selections');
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
        await tournament.setMatchSlots(id, {
          ...valueToSlot('a', slotA),
          ...valueToSlot('b', slotB),
          stage_id: form.stage_id ? Number(form.stage_id) : null,
          stage_slot: form.stage_id && form.stage_slot ? Number(form.stage_slot) : null
        });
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
        {frozen && <p className="rounded-lg bg-amber-500/10 p-2 text-xs text-amber-600">This match is {match.status.toLowerCase()}. Reopen it from “Result” before changing its teams.</p>}
        <fieldset disabled={frozen} className="space-y-3">
          <SlotPicker label="Team A" value={slotA} onChange={setSlotA} {...pickerProps} />
          <SlotPicker label="Team B" value={slotB} onChange={setSlotB} {...pickerProps} />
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

  const complete = () =>
    tournament.completeMatch(match.id, { score_a: a, score_b: b, winner_team_id: winner ? Number(winner) : undefined, remarks: remarks || undefined });

  return (
    <Modal title={`Result: ${match.team_a_name} vs ${match.team_b_name}`} onClose={onClose}>
      {!hasTeams ? (
        <p className="text-sm text-[var(--muted)]">Both teams must be decided before a result can be entered.</p>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-[var(--muted)]">Status: <b className="text-[var(--text)]">{match.status}</b>. Completing a match updates standings and moves the winner (or loser) into the matches it feeds.</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label={match.team_a_name}>
              <input className={inputClass} value={a} onChange={(e) => setA(e.target.value)} />
            </Field>
            <Field label={match.team_b_name}>
              <input className={inputClass} value={b} onChange={(e) => setB(e.target.value)} />
            </Field>
          </div>
          <Field label="Winner" hint={`Leave on “By score” unless the winner differs from the score (e.g. a shoot-out).${done && recorded ? ` Currently recorded: ${recorded}.` : ''}`}>
            <select className={inputClass} value={winner} onChange={(e) => setWinner(e.target.value)}>
              <option value="">By score</option>
              <option value={match.team_a_id}>{match.team_a_name}</option>
              <option value={match.team_b_id}>{match.team_b_name}</option>
            </select>
          </Field>
          <Field label="Note (optional)">
            <input className={inputClass} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            {!done && match.status !== 'LIVE' && (
              <Button variant="secondary" loading={busy === 'live'} onClick={() => run('live', () => matchesService.update(match.id, { status: 'LIVE' }), 'Match is live')}>Mark live</Button>
            )}
            {match.status === 'LIVE' && (
              <Button variant="secondary" loading={busy === 'score'} onClick={() => run('score', () => liveSportsService.updateScore(match.id, { current_score_a: a, current_score_b: b }), 'Live score updated')}>Update live score</Button>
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
