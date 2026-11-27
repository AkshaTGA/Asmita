import React, { useState } from 'react';
import { Button, Field, Modal, inputClass, useToast } from '../../components/ui';
import { errorText } from '../../lib/api';
import { tournamentAdminService as tournament } from '../../services/tournament.service';

const FORMATS = [
  { value: 'knockout', label: 'Knockout (a winner is required)' },
  { value: 'round_robin', label: 'Round robin / group (draws allowed)' },
  { value: 'custom', label: 'Custom' }
];

export function StageFormModal({ stage, sportId, onClose, onSaved }) {
  const { notify } = useToast();
  const [form, setForm] = useState({ name: stage ? stage.name : '', format: stage ? stage.format : 'knockout', is_active: stage ? stage.is_active : true });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!form.name.trim()) return notify('error', 'Stage name is required');
    setSaving(true);
    try {
      if (stage) await tournament.updateStage(stage.id, form);
      else await tournament.createStage({ ...form, sport_id: Number(sportId) });
      notify('success', 'Stage saved');
      onSaved();
      onClose();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      title={stage ? 'Edit stage' : 'Add stage'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={save}>Save</Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Name" hint="Any name, e.g. Group A, Round of 16, Quarter-final, Semi-final, Final, Bronze Final.">
          <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Format">
          <select className={inputClass} value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}>
            {FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </Field>
        <label className="flex items-center gap-2 text-sm text-[var(--text)]">
          <input type="checkbox" className="h-4 w-4 accent-[var(--ember)]" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
          Active
        </label>
        <p className="text-xs text-[var(--muted)]">Renaming a stage renames its matches on the website. The public bracket draws stages named like Round of 16, Quarter-final, Semi-final, Final and Bronze Final; other stages still appear in fixtures and results.</p>
      </div>
    </Modal>
  );
}

const startDefault = () => new Date(Date.now() + 86400000).toISOString().slice(0, 16);

/** Creates empty (TBD) fixtures in a stage, optionally wired to the winners/losers of an earlier stage. */
export function GenerateModal({ stage, stages, venues, onClose, onSaved }) {
  const { notify } = useToast();
  const [form, setForm] = useState({ count: 1, base_start: startDefault(), interval_minutes: 90, venue_id: '', from_stage_id: '', outcome: 'winner', mode: 'pairs' });
  const [saving, setSaving] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const save = async () => {
    setSaving(true);
    try {
      await tournament.generateStage(stage.id, {
        count: Number(form.count),
        base_start: new Date(form.base_start).toISOString(),
        interval_minutes: Number(form.interval_minutes),
        venue_id: form.venue_id ? Number(form.venue_id) : undefined,
        feed: form.from_stage_id ? { from_stage_id: Number(form.from_stage_id), outcome: form.outcome, mode: form.mode } : undefined
      });
      notify('success', 'Fixtures created');
      onSaved();
      onClose();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      title={`Create fixtures in “${stage.name}”`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} onClick={save}>Create</Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="How many matches"><input type="number" min="1" max="128" className={inputClass} value={form.count} onChange={(e) => set({ count: e.target.value })} /></Field>
          <Field label="Minutes between matches"><input type="number" min="0" className={inputClass} value={form.interval_minutes} onChange={(e) => set({ interval_minutes: e.target.value })} /></Field>
        </div>
        <Field label="First match starts"><input type="datetime-local" className={inputClass} value={form.base_start} onChange={(e) => set({ base_start: e.target.value })} /></Field>
        <Field label="Venue (optional)">
          <select className={inputClass} value={form.venue_id} onChange={(e) => set({ venue_id: e.target.value })}>
            <option value="">TBD</option>
            {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </Field>
        <fieldset className="space-y-2 rounded-lg border border-[var(--line)] p-3">
          <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Qualification (optional)</legend>
          <Field label="Take teams from the matches of">
            <select className={inputClass} value={form.from_stage_id} onChange={(e) => set({ from_stage_id: e.target.value })}>
              <option value="">Nobody — teams are added by hand</option>
              {stages.filter((s) => s.id !== stage.id).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          {form.from_stage_id && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Advance the">
                <select className={inputClass} value={form.outcome} onChange={(e) => set({ outcome: e.target.value })}>
                  <option value="winner">Winners</option>
                  <option value="loser">Losers (e.g. bronze final)</option>
                </select>
              </Field>
              <Field label="Pairing">
                <select className={inputClass} value={form.mode} onChange={(e) => set({ mode: e.target.value })}>
                  <option value="pairs">Two earlier matches feed one new match</option>
                  <option value="single">One earlier match feeds Team A</option>
                </select>
              </Field>
            </div>
          )}
        </fieldset>
      </div>
    </Modal>
  );
}

export function RoundRobinModal({ stage, teams, venues, onClose, onSaved }) {
  const { notify } = useToast();
  const [picked, setPicked] = useState([]);
  const [form, setForm] = useState({ rounds: 1, base_start: startDefault(), interval_minutes: 90, venue_id: '' });
  const [saving, setSaving] = useState(false);
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const save = async () => {
    setSaving(true);
    try {
      await tournament.generateRoundRobin(stage.id, {
        team_ids: picked,
        rounds: Number(form.rounds),
        base_start: new Date(form.base_start).toISOString(),
        interval_minutes: Number(form.interval_minutes),
        venue_id: form.venue_id ? Number(form.venue_id) : undefined
      });
      notify('success', 'Round-robin fixtures created');
      onSaved();
      onClose();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      title={`Round robin in “${stage.name}”`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={saving} disabled={picked.length < 2} onClick={save}>Create {picked.length >= 2 ? (picked.length * (picked.length - 1) / 2) * Number(form.rounds) : 0} matches</Button>
        </>
      }
    >
      <div className="space-y-3">
        <fieldset className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-[var(--line)] p-3">
          <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Teams in this group</legend>
          {teams.map((t) => (
            <label key={t.id} className="flex items-center gap-2 text-sm text-[var(--text)]">
              <input type="checkbox" className="h-4 w-4 accent-[var(--ember)]" checked={picked.includes(t.id)} onChange={() => toggle(t.id)} />
              {t.name} <span className="text-xs text-[var(--muted)]">{t.college_name}</span>
            </label>
          ))}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Meetings per pair">
            <select className={inputClass} value={form.rounds} onChange={(e) => setForm({ ...form, rounds: Number(e.target.value) })}>
              <option value={1}>Once</option>
              <option value={2}>Home and away</option>
            </select>
          </Field>
          <Field label="Minutes between matches"><input type="number" min="0" className={inputClass} value={form.interval_minutes} onChange={(e) => setForm({ ...form, interval_minutes: e.target.value })} /></Field>
        </div>
        <Field label="First match starts"><input type="datetime-local" className={inputClass} value={form.base_start} onChange={(e) => setForm({ ...form, base_start: e.target.value })} /></Field>
        <Field label="Venue (optional)">
          <select className={inputClass} value={form.venue_id} onChange={(e) => setForm({ ...form, venue_id: e.target.value })}>
            <option value="">TBD</option>
            {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </Field>
      </div>
    </Modal>
  );
}
