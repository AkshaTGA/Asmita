import React from 'react';
import { ArrowDown, ArrowUp, ClipboardCheck, EyeOff, Pencil, Plus, Trash2, Users, Wand2 } from 'lucide-react';
import { Badge, Button, Checkbox } from '../../components/ui';
import { formatDateTime } from '../../lib/api';

const statusTone = { LIVE: 'live', COMPLETED: 'good', UPCOMING: 'neutral', POSTPONED: 'warn', CANCELLED: 'bad' };

function sourceText(side, m, byId, stageById) {
  const src = m[`team_${side}_source`];
  if (!src) return null;
  if (src.type === 'rank') {
    const st = stageById[src.stage_id];
    return `Place ${src.rank} in ${st ? st.name : 'stage'}`;
  }
  const from = byId[src.match_id];
  return `${src.type === 'winner' ? 'Winner' : 'Loser'} of ${from ? from.round_name : `#${src.match_id}`}`;
}

function TeamLine({ name, id, source, score, win, showScore }) {
  const tbd = !id;
  return (
    <div className={`flex items-center justify-between gap-2 rounded px-2 py-1 ${win ? 'bg-green-500/10 font-bold' : ''}`}>
      <div className="min-w-0">
        <p className={`truncate text-sm ${tbd ? 'italic text-[var(--muted)]' : 'text-[var(--text)]'}`}>{tbd ? 'TBD' : name}</p>
        {source && <p className="truncate text-[11px] text-[var(--muted)]">{source}</p>}
      </div>
      {showScore && <span className="text-sm tabular-nums text-[var(--text)]">{score}</span>}
    </div>
  );
}

export function MatchCard({ m, byId, stageById, selected, onToggleSelect, onEdit, onResult, onDelete }) {
  const played = m.status === 'COMPLETED' || m.status === 'LIVE';
  const entries = Array.isArray(m.entries) && m.entries.length
    ? m.entries
    : (Array.isArray(m.score_details?.entries) ? m.score_details.entries : []);
  const isMulti = !m.team_a_id && !m.team_b_id && entries.length >= 2;
  const orderedEntries = isMulti
    ? [...entries].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || (a.lane ?? 0) - (b.lane ?? 0))
    : [];

  return (
    <article className={`rounded-lg border p-2 ${selected ? 'border-[var(--ember)] bg-[var(--ember)]/5' : 'border-[var(--line)] bg-[var(--bg)]'}`} aria-label={`Match ${m.id}`}>
      <header className="mb-1 flex items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
        <span className="flex items-center gap-1.5 min-w-0">
          {onToggleSelect && (
            <Checkbox
              checked={Boolean(selected)}
              aria-label={`Select match #${m.id}`}
              onChange={() => onToggleSelect(m.id)}
            />
          )}
          <span className="truncate">#{m.id} · {m.round_name}</span>
        </span>
        <span className="flex items-center gap-1">
          {m.is_published === false && <EyeOff className="h-3.5 w-3.5" aria-label="Hidden from website" />}
          <Badge tone={statusTone[m.status]}>{m.status}</Badge>
        </span>
      </header>
      {isMulti ? (
        <div className="space-y-1 px-1 py-0.5">
          {orderedEntries.map((e, idx) => (
            <div key={`${e.lane || idx}-${e.name}`} className={`flex items-center justify-between gap-2 rounded px-1.5 py-0.5 text-xs ${e.rank === 1 && m.status === 'COMPLETED' ? 'bg-green-500/10 font-bold' : ''}`}>
              <span className="truncate text-[var(--text)]">
                {e.rank ? `${e.rank}. ` : `${e.lane || idx + 1}. `}{e.name}{e.college ? ` (${e.college})` : ''}
              </span>
              {played && (e.score || e.medal) && (
                <span className="shrink-0 tabular-nums text-[11px] text-[var(--muted)]">
                  {[e.score, e.medal].filter(Boolean).join(' · ')}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <>
          <TeamLine name={m.team_a_name} id={m.team_a_id} source={sourceText('a', m, byId, stageById)} score={m.current_score_a} showScore={played} win={m.status === 'COMPLETED' && m.winner_team_id === m.team_a_id} />
          <TeamLine name={m.team_b_name} id={m.team_b_id} source={sourceText('b', m, byId, stageById)} score={m.current_score_b} showScore={played} win={m.status === 'COMPLETED' && m.winner_team_id === m.team_b_id} />
        </>
      )}
      <p className="mt-1 truncate px-2 text-[11px] text-[var(--muted)]">{formatDateTime(m.scheduled_start)}{m.venue_name ? ` · ${m.venue_name}` : ''}</p>
      <div className="mt-1 flex justify-end gap-1">
        <Button size="sm" variant="ghost" aria-label="Enter result" onClick={() => onResult(m)}><ClipboardCheck className="h-4 w-4" /></Button>
        <Button size="sm" variant="ghost" aria-label="Edit fixture" onClick={() => onEdit(m)}><Pencil className="h-4 w-4" /></Button>
        <Button size="sm" variant="ghost" aria-label="Delete fixture" className="!text-red-500" onClick={() => onDelete(m)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    </article>
  );
}

/** One column of the bracket: a stage and its fixtures. stage === null renders fixtures that have no stage. */
export default function StageColumn({ stage, matches, byId, stageById, selectedIds, onToggleSelect, onToggleStageMatches, canMoveUp, canMoveDown, onMove, onEditStage, onDeleteStage, onGenerate, onRoundRobin, onAddMatch, onEditMatch, onResult, onDeleteMatch }) {
  const matchIds = matches.map((m) => m.id);
  const selectedInStage = selectedIds ? matchIds.filter((id) => selectedIds.has(id)).length : 0;
  const allSelected = matchIds.length > 0 && selectedInStage === matchIds.length;
  const someSelected = selectedInStage > 0 && selectedInStage < matchIds.length;

  return (
    <section className="w-full lg:w-72 shrink-0 rounded-xl border border-[var(--line)] bg-[var(--surface)]" aria-label={stage ? stage.name : 'Fixtures without a stage'}>
      <header className="space-y-2 border-b border-[var(--line)] p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            {onToggleStageMatches && matches.length > 0 && (
              <div className="pt-0.5">
                <Checkbox
                  checked={allSelected}
                  indeterminate={someSelected}
                  aria-label={`Select all matches in ${stage ? stage.name : 'No stage'}`}
                  onChange={(checked) => onToggleStageMatches(matchIds, checked)}
                />
              </div>
            )}
            <div>
              <h4 className="font-bold text-[var(--text)]">{stage ? stage.name : 'No stage'}</h4>
              <p className="text-xs text-[var(--muted)]">
                {stage ? `${stage.format.replace('_', ' ')} · ${matches.length} match${matches.length === 1 ? '' : 'es'}${stage.is_active ? '' : ' · inactive'}` : `${matches.length} fixture${matches.length === 1 ? '' : 's'}`}
              </p>
            </div>
          </div>
          {stage && (
            <div className="flex">
              <Button size="sm" variant="ghost" aria-label="Move stage earlier" disabled={!canMoveUp} onClick={() => onMove(stage, -1)}><ArrowUp className="h-4 w-4" /></Button>
              <Button size="sm" variant="ghost" aria-label="Move stage later" disabled={!canMoveDown} onClick={() => onMove(stage, 1)}><ArrowDown className="h-4 w-4" /></Button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="secondary" onClick={() => onAddMatch(stage)}><Plus className="h-3.5 w-3.5" /> Match</Button>
          {stage && <Button size="sm" variant="secondary" onClick={() => onGenerate(stage)}><Wand2 className="h-3.5 w-3.5" /> Generate</Button>}
          {stage && stage.format !== 'knockout' && <Button size="sm" variant="secondary" onClick={() => onRoundRobin(stage)}><Users className="h-3.5 w-3.5" /> Round robin</Button>}
          {stage && <Button size="sm" variant="ghost" aria-label="Edit stage" onClick={() => onEditStage(stage)}><Pencil className="h-4 w-4" /></Button>}
          {stage && <Button size="sm" variant="ghost" aria-label="Delete stage" className="!text-red-500" onClick={() => onDeleteStage(stage)}><Trash2 className="h-4 w-4" /></Button>}
        </div>
      </header>
      <div className="max-h-[70vh] space-y-2 overflow-y-auto p-3">
        {matches.length === 0 ? (
          <p className="py-6 text-center text-xs text-[var(--muted)]">No matches yet.</p>
        ) : (
          matches.map((m) => (
            <MatchCard
              key={m.id}
              m={m}
              byId={byId}
              stageById={stageById}
              selected={selectedIds?.has(m.id)}
              onToggleSelect={onToggleSelect}
              onEdit={onEditMatch}
              onResult={onResult}
              onDelete={onDeleteMatch}
            />
          ))
        )}
      </div>
    </section>
  );
}
