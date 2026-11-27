import React from 'react';
import { Field, inputClass } from '../../components/ui';

/**
 * Chooses who plays one side of a fixture:
 *  - TBD, a fixed team, or a qualification rule (winner/loser of another match, rank in a group stage).
 * value: { mode, team_id, match_id, stage_id, rank }
 */
export function slotToValue(teamId, source) {
  if (source && source.type === 'rank') return { mode: 'rank', stage_id: String(source.stage_id), rank: String(source.rank), team_id: '', match_id: '' };
  if (source && (source.type === 'winner' || source.type === 'loser')) return { mode: source.type, match_id: String(source.match_id), team_id: '', stage_id: '', rank: '1' };
  return { mode: teamId ? 'team' : 'tbd', team_id: teamId ? String(teamId) : '', match_id: '', stage_id: '', rank: '1' };
}

// Request body fragment for one side ('a' or 'b').
export function valueToSlot(side, v) {
  const t = `team_${side}_id`;
  const s = `team_${side}_source`;
  switch (v.mode) {
    case 'team':
      return { [t]: v.team_id ? Number(v.team_id) : null, [s]: null };
    case 'winner':
    case 'loser':
      return { [s]: { type: v.mode, match_id: Number(v.match_id) } };
    case 'rank':
      return { [s]: { type: 'rank', stage_id: Number(v.stage_id), rank: Number(v.rank) } };
    default:
      return { [t]: null, [s]: null };
  }
}

export function isSlotComplete(v) {
  if (v.mode === 'team') return Boolean(v.team_id);
  if (v.mode === 'winner' || v.mode === 'loser') return Boolean(v.match_id);
  if (v.mode === 'rank') return Boolean(v.stage_id) && Number(v.rank) >= 1;
  return true;
}

export default function SlotPicker({ label, value, onChange, teams, matches, stages, selfId }) {
  const set = (patch) => onChange({ ...value, ...patch });
  const matchLabel = (m) => `#${m.id} · ${m.round_name || 'Match'} (${m.team_a_name} vs ${m.team_b_name})`;
  return (
    <fieldset className="rounded-lg border border-[var(--line)] p-3">
      <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{label}</legend>
      <div className="space-y-2">
        <select
          aria-label={`${label} source`}
          className={inputClass}
          value={value.mode}
          onChange={(e) => set({ mode: e.target.value })}
        >
          <option value="tbd">To be decided (TBD)</option>
          <option value="team">A specific team</option>
          <option value="winner">Winner of another match</option>
          <option value="loser">Loser of another match</option>
          <option value="rank">Group stage ranking</option>
        </select>
        {value.mode === 'team' && (
          <select aria-label={`${label} team`} className={inputClass} value={value.team_id} onChange={(e) => set({ team_id: e.target.value })}>
            <option value="">Choose team…</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.college_name})</option>)}
          </select>
        )}
        {(value.mode === 'winner' || value.mode === 'loser') && (
          <select aria-label={`${label} feeder match`} className={inputClass} value={value.match_id} onChange={(e) => set({ match_id: e.target.value })}>
            <option value="">Choose match…</option>
            {matches.filter((m) => m.id !== selfId).map((m) => <option key={m.id} value={m.id}>{matchLabel(m)}</option>)}
          </select>
        )}
        {value.mode === 'rank' && (
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <Field label="Stage">
                <select className={inputClass} value={value.stage_id} onChange={(e) => set({ stage_id: e.target.value })}>
                  <option value="">Choose stage…</option>
                  {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Place">
              <input type="number" min="1" className={inputClass} value={value.rank} onChange={(e) => set({ rank: e.target.value })} />
            </Field>
          </div>
        )}
        {value.mode !== 'team' && value.mode !== 'tbd' && (
          <p className="text-xs text-[var(--muted)]">The team is filled in automatically when that result is known.</p>
        )}
      </div>
    </fieldset>
  );
}
