import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Tabs from '../components/Tabs';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Spinner, inputClass, useToast } from '../components/ui';
import { sportsService } from '../../sports/services/sports.service';
import { teamsService } from '../../teams/services/teams.service';
import { venuesService } from '../../venues/services/venues.service';
import { resultsService } from '../../results/services/results.service';
import { tournamentAdminService as tournament } from '../services/tournament.service';
import { errorText, unwrap } from '../lib/api';
import useList from '../lib/useList';
import useSelection from '../lib/useSelection';
import StageColumn from './tournament/StageColumn';
import { MatchEditorModal, ResultModal } from './tournament/MatchModals';
import { GenerateModal, RoundRobinModal, StageFormModal } from './tournament/StageModals';

function Bracket() {
  const { notify } = useToast();
  const [sports] = useList(useCallback(() => sportsService.getAll(), []));
  const [venues] = useList(useCallback(() => venuesService.getAll(), []));
  const [sportId, setSportId] = useState('');
  const [data, setData] = useState(null);
  const [teams, setTeams] = useState([]);
  const [modal, setModal] = useState(null); // { type, ... }
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!sportId && sports.length) setSportId(String(sports[0].id));
  }, [sports, sportId]);

  const load = useCallback(async () => {
    if (!sportId) return;
    try {
      const [ov, tm] = await Promise.all([
        tournament.overview(sportId),
        teamsService.getAll({ sportId, includeUnpublished: 'true' })
      ]);
      setData(unwrap(ov, { stages: [], matches: [] }));
      setTeams(unwrap(tm, []));
    } catch (err) {
      setData({ stages: [], matches: [] });
      notify('error', errorText(err));
    }
  }, [sportId, notify]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const stages = data ? data.stages : [];
  const matches = data ? data.matches : [];
  const participants = data ? (data.participants || []) : [];
  const selection = useSelection(matches);
  const byId = useMemo(() => Object.fromEntries(matches.map((m) => [m.id, m])), [matches]);
  const stageById = useMemo(() => Object.fromEntries(stages.map((s) => [s.id, s])), [stages]);
  const unstaged = matches.filter((m) => !m.stage_id);
  const close = () => setModal(null);

  const moveStage = async (stage, dir) => {
    const ids = stages.map((s) => s.id);
    const i = ids.indexOf(stage.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    try {
      await tournament.reorderStages(sportId, ids);
      await load();
    } catch (err) {
      notify('error', errorText(err));
    }
  };

  const runConfirm = async () => {
    setBusy(true);
    try {
      await confirm.run();
      notify('success', confirm.successText || 'Deleted');
      if (confirm.onSuccess) confirm.onSuccess();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      await load();
      setConfirm(null);
      setBusy(false);
    }
  };

  const shared = { sportId, stages, matches, teams, venues, participants, onClose: close, onSaved: load };

  return (
    <div className="space-y-4">
      <Card
        title="Fixtures & bracket"
        actions={
          <>
            <select aria-label="Sport" className={`${inputClass} !w-48 !py-1.5`} value={sportId} onChange={(e) => setSportId(e.target.value)}>
              {sports.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <Button size="sm" onClick={() => setModal({ type: 'stage' })}><Plus className="h-4 w-4" /> Add stage</Button>
          </>
        }
      >
        <p className="text-sm text-[var(--muted)]">
          Create any number of stages in any order, then add fixtures. A slot can be a team, TBD, or a rule such as “Winner of Semi-final 1”, and teams move forward automatically when results are entered.
        </p>
      </Card>

      {selection.count > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm">
          <span className="font-semibold text-[var(--text)]">
            {selection.count} fixture{selection.count === 1 ? '' : 's'} selected
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" disabled={busy} onClick={selection.clear}>
              Clear
            </Button>
            <Button
              size="sm"
              variant="danger"
              loading={busy}
              onClick={() => {
                const ids = [...selection.selectedIds];
                setConfirm({
                  title: `Delete ${ids.length} fixture${ids.length === 1 ? '' : 's'}`,
                  confirmLabel: `Delete ${ids.length}`,
                  message: `Delete ${ids.length} selected fixture${ids.length === 1 ? '' : 's'}? Teams placed by these matches keep their place; their results and standings effects are removed.`,
                  loadingText: `Deleting ${ids.length} fixture${ids.length === 1 ? '' : 's'}…`,
                  successText: `${ids.length} fixture${ids.length === 1 ? '' : 's'} deleted`,
                  run: () => Promise.all(ids.map((id) => tournament.deleteMatch(id))),
                  onSuccess: selection.clear
                });
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete selected ({selection.count})
            </Button>
          </div>
        </div>
      )}

      {!data ? (
        <Spinner />
      ) : stages.length === 0 && unstaged.length === 0 ? (
        <Card><EmptyState title="No stages or fixtures for this sport yet" hint="Start with “Add stage”, e.g. Quarter-final, Semi-final, Final." /></Card>
      ) : (
        <div className="flex flex-col lg:flex-row gap-4 lg:overflow-x-auto pb-3" role="region" aria-label="Bracket stages">
          {stages.map((s, i) => (
            <StageColumn
              key={s.id}
              stage={s}
              matches={matches.filter((m) => m.stage_id === s.id).sort((a, b) => (a.stage_slot || 0) - (b.stage_slot || 0) || a.id - b.id)}
              byId={byId}
              stageById={stageById}
              selectedIds={selection.selected}
              onToggleSelect={selection.toggle}
              onToggleStageMatches={selection.toggleMany}
              canMoveUp={i > 0}
              canMoveDown={i < stages.length - 1}
              onMove={moveStage}
              onEditStage={(st) => setModal({ type: 'stage', stage: st })}
              onDeleteStage={(st) => setConfirm({ title: 'Delete stage', message: `Delete the stage “${st.name}”? Its ${st.match_count} match(es) are kept as fixtures without a stage.`, run: () => tournament.deleteStage(st.id) })}
              onGenerate={(st) => setModal({ type: 'generate', stage: st })}
              onRoundRobin={(st) => setModal({ type: 'robin', stage: st })}
              onAddMatch={(st) => setModal({ type: 'match', stageId: st && st.id })}
              onEditMatch={(m) => setModal({ type: 'match', match: m })}
              onResult={(m) => setModal({ type: 'result', match: m })}
              onDeleteMatch={(m) => setConfirm({ title: 'Delete fixture', message: `Delete match #${m.id} (${m.team_a_name} vs ${m.team_b_name})? Teams placed by this match keep their place; its result and standings effect are removed.`, run: () => tournament.deleteMatch(m.id) })}
            />
          ))}
          {(unstaged.length > 0 || stages.length === 0) && (
            <StageColumn
              stage={null}
              matches={unstaged}
              byId={byId}
              stageById={stageById}
              selectedIds={selection.selected}
              onToggleSelect={selection.toggle}
              onToggleStageMatches={selection.toggleMany}
              onAddMatch={() => setModal({ type: 'match', stageId: null })}
              onEditMatch={(m) => setModal({ type: 'match', match: m })}
              onResult={(m) => setModal({ type: 'result', match: m })}
              onDeleteMatch={(m) => setConfirm({ title: 'Delete fixture', message: `Delete match #${m.id} (${m.team_a_name} vs ${m.team_b_name})? This cannot be undone.`, run: () => tournament.deleteMatch(m.id) })}
            />
          )}
        </div>
      )}

      {modal && modal.type === 'stage' && <StageFormModal stage={modal.stage} sportId={sportId} onClose={close} onSaved={load} />}
      {modal && modal.type === 'generate' && <GenerateModal stage={modal.stage} stages={stages} venues={venues} onClose={close} onSaved={load} />}
      {modal && modal.type === 'robin' && <RoundRobinModal stage={modal.stage} teams={teams} venues={venues} onClose={close} onSaved={load} />}
      {modal && modal.type === 'match' && <MatchEditorModal match={modal.match} defaultStageId={modal.stageId} {...shared} />}
      {modal && modal.type === 'result' && <ResultModal match={modal.match} onClose={close} onSaved={load} />}
      {confirm && <ConfirmDialog title={confirm.title} confirmLabel={confirm.confirmLabel} message={confirm.message} loading={busy} loadingText={confirm.loadingText} onConfirm={runConfirm} onCancel={() => setConfirm(null)} />}
    </div>
  );
}

// Results submitted through the older two-step workflow still need approval.
function PendingResults() {
  const { notify } = useToast();
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(null);
  const load = useCallback(async () => {
    try {
      setRows(unwrap(await resultsService.getAll({ approvalStatus: 'PENDING' }), []));
    } catch (err) {
      setRows([]);
      notify('error', errorText(err));
    }
  }, [notify]);
  useEffect(() => { load(); }, [load]);
  const review = async (id, approval_status) => {
    setBusy(id);
    try {
      await resultsService.review(id, { approval_status });
      notify('success', `Result ${approval_status.toLowerCase()}`);
      await load();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Card title="Results awaiting approval">
      {rows === null ? <Spinner /> : rows.length === 0 ? (
        <EmptyState title="Nothing to review" hint="Results entered from the bracket are recorded and approved automatically." />
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm text-[var(--text)]">
              <span>{r.sport_name}: {r.team_a_name} {r.final_score_a} – {r.final_score_b} {r.team_b_name} <Badge tone="warn">PENDING</Badge></span>
              <span className="flex gap-2">
                <Button size="sm" loading={busy === r.id} onClick={() => review(r.id, 'APPROVED')}>Approve</Button>
                <Button size="sm" variant="danger" loading={busy === r.id} onClick={() => review(r.id, 'REJECTED')}>Reject</Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function TournamentSection() {
  return (
    <Tabs
      tabs={[
        { id: 'bracket', label: 'Fixtures & bracket', render: () => <Bracket /> },
        { id: 'pending', label: 'Results to approve', render: () => <PendingResults /> }
      ]}
    />
  );
}
