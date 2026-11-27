import React, { useCallback, useEffect, useState } from 'react';
import Tabs from '../components/Tabs';
import ResourceManager from '../components/ResourceManager';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Modal, Spinner, inputClass, useToast } from '../components/ui';
import { leaderboardService } from '../../leaderboard/services/leaderboard.service';
import { sportsService } from '../../sports/services/sports.service';
import { tournamentAdminService as tournament } from '../services/tournament.service';
import { errorText, unwrap } from '../lib/api';
import useList from '../lib/useList';

const STAT_KEYS = ['wins', 'losses', 'draws', 'points', 'gold_medals', 'silver_medals', 'bronze_medals'];

function ResetModal({ sports, onClose, onDone }) {
  const { notify } = useToast();
  const [sportId, setSportId] = useState('');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const res = unwrap(await tournament.resetStandings({ sport_id: sportId || undefined, confirm: typed }), {});
      notify('success', `Standings reset for ${res.teams} team(s)`);
      onDone();
      onClose();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title="Reset standings"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="danger" loading={busy} disabled={typed !== 'RESET'} onClick={run}>Reset standings</Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-[var(--text)]">
          Sets wins, losses, draws, points and medals to zero for the chosen teams (and clears pinned college ranks when resetting everything). Matches, fixtures and results are <b>not</b> deleted. Use this when a new tournament begins.
        </p>
        <Field label="Which teams">
          <select className={inputClass} value={sportId} onChange={(e) => setSportId(e.target.value)}>
            <option value="">All sports</option>
            {sports.map((s) => <option key={s.id} value={s.id}>{s.name} only</option>)}
          </select>
        </Field>
        <Field label="Type RESET to confirm">
          <input className={inputClass} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </Field>
      </div>
    </Modal>
  );
}

function StandingsTab() {
  const { notify } = useToast();
  const [sports] = useList(useCallback(() => sportsService.getAll(), []));
  const [version, setVersion] = useState(0);
  const [sportFilter, setSportFilter] = useState('');
  const [resetting, setResetting] = useState(false);
  const [recalc, setRecalc] = useState(false);
  const load = useCallback(async () => {
    const res = unwrap(await leaderboardService.getEntries(), []);
    return { data: sportFilter ? res.filter((t) => String(t.sport_id) === sportFilter) : res };
  }, [sportFilter, version]); // eslint-disable-line react-hooks/exhaustive-deps

  const recalculate = async () => {
    setRecalc(true);
    try {
      await leaderboardService.recalculate();
      notify('success', 'Standings recalculated from results');
      setVersion((v) => v + 1);
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setRecalc(false);
    }
  };

  const num = (name, label) => ({ name, label, type: 'number' });
  return (
    <div className="space-y-4">
      <Card
        title="How standings work"
        actions={
          <>
            <select aria-label="Filter by sport" className={`${inputClass} !w-44 !py-1.5`} value={sportFilter} onChange={(e) => setSportFilter(e.target.value)}>
              <option value="">All sports</option>
              {sports.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <Button size="sm" variant="secondary" loading={recalc} onClick={recalculate}>Recalculate</Button>
            <Button size="sm" variant="danger" onClick={() => setResetting(true)}>Reset standings</Button>
          </>
        }
      >
        <p className="text-sm text-[var(--muted)]">
          Wins, losses and draws follow completed matches automatically. Any number you edit below is kept as a manual correction, so later result changes never lose it. Points follow the scoring rules unless you set them by hand. Medals are always manual.
        </p>
      </Card>
      <ResourceManager
        key={`${sportFilter}-${version}`}
        title="Team standings"
        noun="Team"
        load={load}
        create={leaderboardService.createEntry}
        update={leaderboardService.updateEntry}
        remove={leaderboardService.deleteEntry}
        searchKeys={['name', 'college_name', 'sport_name']}
        initial={{ is_published: true }}
        deleteWarning="Its players and matches are deleted too."
        toPayload={(v, row) => {
          const out = { ...v, sport_id: Number(v.sport_id) };
          if (row) STAT_KEYS.forEach((k) => { if (String(v[k]) === String(row[k])) delete out[k]; });
          return out;
        }}
        columns={[
          { key: 'name', label: 'Team' },
          { key: 'college_name', label: 'College' },
          { key: 'sport_name', label: 'Sport' },
          { key: 'matches_played', label: 'P' },
          { key: 'wins', label: 'W' },
          { key: 'losses', label: 'L' },
          { key: 'draws', label: 'D' },
          { key: 'points', label: 'Pts' },
          { key: 'medals', label: 'G/S/B', render: (r) => `${r.gold_medals}/${r.silver_medals}/${r.bronze_medals}` },
          { key: 'is_published', label: 'Visible', render: (r) => <Badge tone={r.is_published === false ? 'warn' : 'good'}>{r.is_published === false ? 'Hidden' : 'Shown'}</Badge> }
        ]}
        fields={[
          { name: 'name', label: 'Team name', required: true },
          { name: 'short_code', label: 'Short code' },
          { name: 'college_name', label: 'College', required: true },
          { name: 'sport_id', label: 'Sport', type: 'select', required: true, options: sports.map((s) => ({ value: s.id, label: s.name })) },
          { name: 'logo_url', label: 'Logo URL', type: 'url' },
          num('wins', 'Wins'), num('losses', 'Losses'), num('draws', 'Draws'), num('points', 'Points'),
          num('gold_medals', 'Gold'), num('silver_medals', 'Silver'), num('bronze_medals', 'Bronze'),
          { name: 'is_published', label: 'Show on the leaderboard', type: 'checkbox' }
        ]}
      />
      {resetting && <ResetModal sports={sports} onClose={() => setResetting(false)} onDone={() => setVersion((v) => v + 1)} />}
    </div>
  );
}

function CollegesTab() {
  const { notify } = useToast();
  const [colleges, setColleges] = useState(null);
  const [pins, setPins] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const load = useCallback(async () => {
    try {
      const [board, over] = await Promise.all([leaderboardService.getOverall(), tournament.getRankOverrides()]);
      const list = unwrap(board, {}).collegeChampionship || [];
      setColleges(list);
      setPins(Object.fromEntries(unwrap(over, []).map((o) => [o.college_name, String(o.rank)])));
    } catch (err) {
      setColleges([]);
      notify('error', errorText(err));
    }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  const save = async (clear = false) => {
    setSaving(true);
    try {
      const items = clear ? [] : Object.entries(pins).filter(([, r]) => r !== '').map(([college_name, rank]) => ({ college_name, rank: Number(rank) }));
      await tournament.setRankOverrides(items);
      notify('success', clear ? 'All pinned ranks cleared' : 'Ranking saved');
      setConfirmClear(false);
      await load();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title="College championship"
      actions={
        <>
          <Button size="sm" variant="secondary" onClick={() => setConfirmClear(true)}>Clear pins</Button>
          <Button size="sm" loading={saving} onClick={() => save(false)}>Save ranking</Button>
        </>
      }
    >
      <p className="mb-3 text-sm text-[var(--muted)]">Colleges are ranked by points automatically. To override the order, pin a college to a position; everyone else keeps their relative order around it.</p>
      {colleges === null ? <Spinner /> : colleges.length === 0 ? <EmptyState title="No colleges yet" /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                <th className="px-2 py-2">Rank</th><th className="px-2 py-2">College</th><th className="px-2 py-2">Points</th><th className="px-2 py-2">Medals G/S/B</th><th className="px-2 py-2">Pin to rank</th>
              </tr>
            </thead>
            <tbody>
              {colleges.map((c) => (
                <tr key={c.college_name} className="border-b border-[var(--line)] text-[var(--text)] last:border-0">
                  <td className="px-2 py-2 font-bold">{c.rank}</td>
                  <td className="px-2 py-2">{c.college_name}{pins[c.college_name] ? <span className="ml-2"><Badge tone="warn">pinned</Badge></span> : null}</td>
                  <td className="px-2 py-2">{c.total_points}</td>
                  <td className="px-2 py-2">{c.gold_medals}/{c.silver_medals}/{c.bronze_medals}</td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      min="1"
                      aria-label={`Pin ${c.college_name} to rank`}
                      className={`${inputClass} !w-20 !py-1`}
                      value={pins[c.college_name] ?? ''}
                      onChange={(e) => setPins({ ...pins, [c.college_name]: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {confirmClear && (
        <ConfirmDialog title="Clear pinned ranks" confirmLabel="Clear" message="Remove every manual rank so colleges are ordered by points again?" loading={saving} onConfirm={() => save(true)} onCancel={() => setConfirmClear(false)} />
      )}
    </Card>
  );
}

const RULE_FIELDS = [
  ['win_points', 'Points per win'], ['draw_points', 'Points per draw'], ['loss_points', 'Points per loss'],
  ['gold_points', 'Points per gold medal'], ['silver_points', 'Points per silver medal'], ['bronze_points', 'Points per bronze medal']
];

function RulesTab() {
  const { notify } = useToast();
  const [rule, setRule] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    leaderboardService.getRules().then((res) => {
      const list = unwrap(res, []);
      setRule((Array.isArray(list) ? list.find((r) => r.is_active) || list[0] : list) || {});
    }).catch((err) => { setRule({}); notify('error', errorText(err)); });
  }, [notify]);
  const save = async () => {
    setSaving(true);
    try {
      const body = Object.fromEntries(RULE_FIELDS.map(([k]) => [k, Number(rule[k])]));
      await leaderboardService.updateRule(rule.id, body);
      await leaderboardService.recalculate();
      notify('success', 'Scoring rules saved and standings recalculated');
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };
  if (!rule) return <Spinner />;
  if (!rule.id) return <Card><EmptyState title="No scoring rules found" /></Card>;
  return (
    <Card title="Scoring rules" actions={<Button size="sm" loading={saving} onClick={save}>Save and recalculate</Button>}>
      <div className="grid gap-3 sm:grid-cols-3">
        {RULE_FIELDS.map(([k, label]) => (
          <Field key={k} label={label}>
            <input type="number" min="0" className={inputClass} value={rule[k] ?? ''} onChange={(e) => setRule({ ...rule, [k]: e.target.value })} />
          </Field>
        ))}
      </div>
    </Card>
  );
}

const isWhole = (v) => /^\d+$/.test(String(v).trim());

// Edits one rank (pin) and one points value. Used separately for teams and for individual participants.
function StandingModal({ title, note, item, total, unit, onSave, onClose, onSaved }) {
  const { notify } = useToast();
  const [standing, setStanding] = useState(item.standing_override ? String(item.standing_override) : '');
  const [points, setPoints] = useState(String(item.points ?? 0));
  const [busy, setBusy] = useState(false);

  const standingError =
    standing.trim() === '' ? '' :
    !isWhole(standing) || Number(standing) < 1 ? 'Standing must be a positive whole number' :
    Number(standing) > total ? `Standing must be between 1 and ${total}` : '';
  const pointsError = !isWhole(points) ? 'Points must be a whole number of 0 or more' : '';

  const save = async () => {
    if (standingError || pointsError) return;
    const nextStanding = standing.trim() === '' ? null : Number(standing);
    const nextPoints = Number(points);
    const changes = {};
    if (nextStanding !== (item.standing_override ?? null)) changes.standing = nextStanding;
    if (nextPoints !== Number(item.points ?? 0)) changes.points = nextPoints;
    if (!Object.keys(changes).length) { onClose(); return; }
    setBusy(true);
    try {
      await onSave(changes);
      notify('success', 'Saved');
      onSaved();
    } catch (err) {
      notify('error', errorText(err));
      onSaved(false); // reload so the table shows whatever did persist
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} disabled={!!standingError || !!pointsError} onClick={save}>Save</Button>
        </>
      }
    >
      <div className="space-y-4">
        {note && <p className="text-sm text-[var(--muted)]">{note}</p>}
        <Field
          label="Standing (rank)"
          hint={standingError || `Leave empty to rank by points. Currently #${item.rank}${item.standing_override ? ' (pinned)' : ''} of ${total} ${unit}.`}
        >
          <input type="number" min="1" max={total} step="1" inputMode="numeric" placeholder="Automatic (by points)"
            className={inputClass} value={standing} onChange={(e) => setStanding(e.target.value)} aria-invalid={!!standingError} />
        </Field>
        <Field label="Points" hint={pointsError}>
          <input type="number" min="0" step="1" inputMode="numeric" className={inputClass}
            value={points} onChange={(e) => setPoints(e.target.value)} aria-invalid={!!pointsError} />
        </Field>
      </div>
    </Modal>
  );
}

// Rank cell, +/- points adjuster and edit button shared by both standings tables.
function StandingRowControls({ item, label, busy, delta, setDelta, onAdjust, onEdit }) {
  const ok = isWhole(delta ?? '') && Number(delta) > 0;
  return (
    <>
      <td className="px-2 py-2 font-semibold">{item.points}</td>
      <td className="px-2 py-2">
        <div className="flex flex-wrap items-center gap-1">
          <input type="number" min="1" aria-label={`Points to change for ${label}`} className={`${inputClass} !w-20 !py-1`} value={delta ?? ''} onChange={(e) => setDelta(e.target.value)} />
          <Button size="sm" variant="secondary" disabled={!ok || busy} onClick={() => onAdjust(1)}>+</Button>
          <Button size="sm" variant="secondary" disabled={!ok || busy} onClick={() => onAdjust(-1)}>−</Button>
        </div>
      </td>
      <td className="whitespace-nowrap px-2 py-2">
        <Button size="sm" variant="secondary" disabled={busy} onClick={onEdit}>Edit standing</Button>
      </td>
    </>
  );
}

const RankCell = ({ item }) => (
  <td className="whitespace-nowrap px-2 py-2 font-semibold">
    <div className="flex items-center gap-1.5">#{item.rank}{item.standing_override ? <Badge tone="warn">Pinned</Badge> : null}</div>
  </td>
);

const th = 'px-2 py-2';

function ParticipantsTab() {
  const { notify } = useToast();
  const [data, setData] = useState(null);
  const [delta, setDelta] = useState({});
  const [busy, setBusy] = useState(null);
  const [editing, setEditing] = useState(null); // { kind: 'team' | 'participant', item }
  const load = useCallback(async () => {
    try {
      const res = unwrap(await leaderboardService.getParticipantStandings(), {});
      setData({ teams: res.teams || [], participants: res.participants || [] });
    } catch (err) {
      setData({ teams: [], participants: [] });
      notify('error', errorText(err));
    }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  // Team points use the same endpoint as the Team standings tab; participant points their own. Neither touches the other.
  const saveTeam = async (team, { standing, points }) => {
    if (standing !== undefined) await leaderboardService.updateTeamStanding(team.id, { standing });
    if (points !== undefined) await leaderboardService.updateEntry(team.id, { points });
  };
  const saveParticipant = (p, changes) => leaderboardService.updateParticipantStanding(p.id, changes);

  const adjust = async (key, fn) => {
    setBusy(key);
    try {
      await fn();
      notify('success', 'Saved');
      await load();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusy(null);
    }
  };
  const nextPoints = (item, key, sign) => Math.max(0, Number(item.points || 0) + sign * Number(delta[key]));

  if (data === null) return <Card title="Standings"><Spinner /></Card>;
  const { teams, participants } = data;

  // Both views read the data loaded once above; switching tabs does not refetch.
  const teamView = () => (
      <Card title="Team standings">
        <p className="mb-3 text-sm text-[var(--muted)]">Team rank and team points. Changing these never changes any participant's points.</p>
        {teams.length === 0 ? <EmptyState title="No teams" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <th className={th}>Rank</th><th className={th}>Team</th><th className={th}>Team points</th><th className={th}>Adjust</th><th className={th}><span className="sr-only">Edit</span></th>
                </tr>
              </thead>
              <tbody>
                {teams.map((t) => {
                  const key = `t${t.id}`;
                  return (
                    <tr key={key} className="border-b border-[var(--line)] text-[var(--text)] last:border-0">
                      <RankCell item={t} />
                      <td className="px-2 py-2">
                        <div className="font-semibold">{t.name}</div>
                        <div className="text-xs text-[var(--muted)]">{[t.sport_name, t.college_name].filter(Boolean).join(' · ')}</div>
                      </td>
                      <StandingRowControls
                        item={t} label={t.name} busy={busy === key} delta={delta[key]}
                        setDelta={(v) => setDelta({ ...delta, [key]: v })}
                        onAdjust={(sign) => adjust(key, () => leaderboardService.updateEntry(t.id, { points: nextPoints(t, key, sign) }))}
                        onEdit={() => setEditing({ kind: 'team', item: t })}
                      />
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
  );

  const individualView = () => (
      <Card title="Individual standings">
        <p className="mb-3 text-sm text-[var(--muted)]">
          Individual rank and points for every player on a team roster, including teammates added later (add or remove players under Teams).
          Changing these never changes team points.
        </p>
        {participants.length === 0 ? <EmptyState title="No participants" hint="Add players to a team to rank them here." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <th className={th}>Rank</th><th className={th}>Participant</th><th className={th}>Individual points</th><th className={th}>Adjust</th><th className={th}><span className="sr-only">Edit</span></th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p) => {
                  const key = `p${p.id}`;
                  return (
                    <tr key={key} className="border-b border-[var(--line)] text-[var(--text)] last:border-0">
                      <RankCell item={p} />
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          {p.full_name || <span className="text-[var(--muted)]">Unnamed player</span>}
                          {p.is_captain ? <Badge>Captain</Badge> : null}
                        </div>
                        {/* Team shown small, only to tell apart players with the same name. */}
                        <div className="text-xs text-[var(--muted)]">{p.team_name}</div>
                      </td>
                      <StandingRowControls
                        item={p} label={p.full_name} busy={busy === key} delta={delta[key]}
                        setDelta={(v) => setDelta({ ...delta, [key]: v })}
                        onAdjust={(sign) => adjust(key, () => saveParticipant(p, { points: nextPoints(p, key, sign) }))}
                        onEdit={() => setEditing({ kind: 'participant', item: p })}
                      />
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
  );

  return (
    <>
      <Tabs
        tabs={[
          { id: 'team', label: 'Team Standings', render: teamView },
          { id: 'individual', label: 'Individual Standings', render: individualView }
        ]}
      />
      {editing && (
        <StandingModal
          title={editing.kind === 'team' ? `Team standing · ${editing.item.name}` : `Participant standing · ${editing.item.full_name || 'Unnamed player'}`}
          note={editing.kind === 'team'
            ? 'Team rank and team points only. Participants keep their own points.'
            : `Individual rank and points only. ${editing.item.team_name}'s team points are not changed.`}
          item={editing.item}
          total={editing.kind === 'team' ? teams.length : participants.length}
          unit={editing.kind === 'team' ? 'teams' : 'participants'}
          onSave={(changes) => (editing.kind === 'team' ? saveTeam(editing.item, changes) : saveParticipant(editing.item, changes))}
          onClose={() => setEditing(null)}
          onSaved={(ok = true) => { if (ok) setEditing(null); load(); }}
        />
      )}
    </>
  );
}

export default function LeaderboardSection() {
  return (
    <Tabs
      tabs={[
        { id: 'standings', label: 'Team standings', render: () => <StandingsTab /> },
        { id: 'colleges', label: 'College ranking', render: () => <CollegesTab /> },
        { id: 'rules', label: 'Scoring rules', render: () => <RulesTab /> },
        { id: 'participants', label: 'Ranks & points', render: () => <ParticipantsTab /> }
      ]}
    />
  );
}
