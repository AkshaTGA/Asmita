import React, { useCallback, useEffect, useState } from 'react';
import { Trash2, Users } from 'lucide-react';
import ResourceManager from '../components/ResourceManager';
import { Badge, Button, Checkbox, ConfirmDialog, EmptyState, Field, Modal, Spinner, inputClass, useToast } from '../components/ui';
import { sportsService } from '../../sports/services/sports.service';
import { teamsService } from '../../teams/services/teams.service';
import { errorText, unwrap } from '../lib/api';
import useList from '../lib/useList';
import useSelection from '../lib/useSelection';

const STATUSES = ['CONFIRMED', 'PENDING', 'REJECTED'].map((s) => ({ value: s, label: s }));
const statusTone = { CONFIRMED: 'good', PENDING: 'warn', REJECTED: 'bad' };

function PlayersModal({ team, onClose }) {
  const { notify } = useToast();
  const [players, setPlayers] = useState(null);
  const [form, setForm] = useState({ full_name: '', jersey_number: '', role: 'player' });
  const [removing, setRemoving] = useState(null);
  const [bulkRemoving, setBulkRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const selection = useSelection(players || []);

  const load = useCallback(async () => {
    try {
      setPlayers(unwrap(await teamsService.getParticipants(team.id), []));
    } catch (err) {
      setPlayers([]);
      notify('error', errorText(err));
    }
  }, [team.id, notify]);
  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!form.full_name.trim()) {
      notify('error', 'Player name is required');
      return;
    }
    setBusy(true);
    try {
      await teamsService.addParticipant(team.id, {
        ...form,
        jersey_number: form.jersey_number === '' ? null : Number(form.jersey_number)
      });
      setForm({ full_name: '', jersey_number: '', role: 'player' });
      await load();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = async () => {
    setBusy(true);
    try {
      await teamsService.deleteParticipant(team.id, removing.id);
      setRemoving(null);
      await load();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const confirmBulkRemove = async () => {
    const ids = [...selection.selectedIds];
    if (!ids.length) return;
    setBusy(true);
    try {
      await Promise.all(ids.map((id) => teamsService.deleteParticipant(team.id, id)));
      notify('success', `${ids.length} player${ids.length === 1 ? '' : 's'} removed`);
      selection.clear();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      await load();
      setBulkRemoving(false);
      setBusy(false);
    }
  };

  const playerIds = (players || []).map((p) => p.id);
  const allPlayersSelected = playerIds.length > 0 && selection.count === playerIds.length;
  const somePlayersSelected = selection.count > 0 && selection.count < playerIds.length;

  return (
    <Modal title={`Players: ${team.name}`} onClose={onClose}>
      <div className="space-y-4">
        {players === null ? (
          <Spinner />
        ) : players.length === 0 ? (
          <EmptyState title="No players added" />
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2 text-xs">
              <label className="flex cursor-pointer items-center gap-2 font-semibold text-[var(--muted)]">
                <Checkbox
                  checked={allPlayersSelected}
                  indeterminate={somePlayersSelected}
                  disabled={busy}
                  aria-label="Select all players"
                  onChange={(checked) => selection.toggleMany(playerIds, checked)}
                />
                Select all ({players.length})
              </label>
              {selection.count > 0 && (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" disabled={busy} onClick={selection.clear}>Clear</Button>
                  <Button size="sm" variant="danger" loading={busy} onClick={() => setBulkRemoving(true)}>
                    <Trash2 className="h-3.5 w-3.5" /> Remove ({selection.count})
                  </Button>
                </div>
              )}
            </div>
            <ul className="divide-y divide-[var(--line)]">
              {players.map((p) => {
                const isSelected = selection.selected.has(p.id);
                return (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-sm text-[var(--text)]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Checkbox
                        checked={isSelected}
                        disabled={busy}
                        aria-label={`Select ${p.full_name}`}
                        onChange={() => selection.toggle(p.id)}
                      />
                      <span className="truncate">
                        {p.jersey_number != null && <span className="mr-2 text-[var(--muted)]">#{p.jersey_number}</span>}
                        {p.full_name} <span className="text-xs text-[var(--muted)]">({p.role})</span>
                      </span>
                    </div>
                    <Button size="sm" variant="ghost" className="!text-red-500" onClick={() => setRemoving(p)}>Remove</Button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <form
          className="grid grid-cols-6 gap-2"
          onSubmit={(e) => { e.preventDefault(); add(); }}
        >
          <div className="col-span-6 sm:col-span-3">
            <Field label="Name">
              <input className={inputClass} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </Field>
          </div>
          <div className="col-span-3 sm:col-span-1">
            <Field label="No.">
              <input type="number" className={inputClass} value={form.jersey_number} onChange={(e) => setForm({ ...form, jersey_number: e.target.value })} />
            </Field>
          </div>
          <div className="col-span-3 sm:col-span-2">
            <Field label="Role">
              <select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="player">Player</option>
                <option value="captain">Captain</option>
                <option value="substitute">Substitute</option>
              </select>
            </Field>
          </div>
          <div className="col-span-6">
            <Button loading={busy} onClick={add}>Add player</Button>
          </div>
        </form>
      </div>
      {removing && (
        <ConfirmDialog
          title="Remove player"
          confirmLabel="Remove"
          message={`Remove ${removing.full_name} from ${team.name}?`}
          loading={busy}
          loadingText="Removing player…"
          onConfirm={confirmRemove}
          onCancel={() => setRemoving(null)}
        />
      )}
      {bulkRemoving && (
        <ConfirmDialog
          title={`Remove ${selection.count} player${selection.count === 1 ? '' : 's'}`}
          confirmLabel={`Remove ${selection.count}`}
          message={`Remove ${selection.count} selected player${selection.count === 1 ? '' : 's'} from ${team.name}?`}
          loading={busy}
          loadingText={`Removing ${selection.count} player${selection.count === 1 ? '' : 's'}…`}
          onConfirm={confirmBulkRemove}
          onCancel={() => setBulkRemoving(false)}
        />
      )}
    </Modal>
  );
}

export default function TeamsSection() {
  const [sports] = useList(useCallback(() => sportsService.getAll(), []));
  const [playersFor, setPlayersFor] = useState(null);
  const load = useCallback(() => teamsService.getAll({ includeUnpublished: 'true' }), []);

  return (
    <>
      <ResourceManager
        title="Teams"
        noun="Team"
        load={load}
        create={teamsService.create}
        update={teamsService.update}
        remove={teamsService.delete}
        searchKeys={['name', 'college_name', 'short_code', 'sport_name']}
        initial={{ registration_status: 'CONFIRMED', is_published: true }}
        deleteWarning="Its players and matches will also be deleted."
        toPayload={(v) => ({ ...v, sport_id: Number(v.sport_id) })}
        columns={[
          { key: 'name', label: 'Team' },
          { key: 'sport_name', label: 'Sport' },
          { key: 'college_name', label: 'College' },
          {
            key: 'registration_status',
            label: 'Status',
            render: (r) => <Badge tone={statusTone[r.registration_status]}>{r.registration_status}</Badge>
          },
          { key: 'is_published', label: 'Visible', render: (r) => <Badge tone={r.is_published === false ? 'warn' : 'good'}>{r.is_published === false ? 'Hidden' : 'Shown'}</Badge> }
        ]}
        fields={[
          { name: 'name', label: 'Team name', required: true },
          { name: 'short_code', label: 'Short code', required: true, placeholder: 'e.g. IIITA' },
          { name: 'sport_id', label: 'Sport', type: 'select', options: sports.map((s) => ({ value: s.id, label: s.name })), required: true },
          { name: 'college_name', label: 'College', required: true },
          { name: 'captain_name', label: 'Captain' },
          { name: 'captain_contact', label: 'Captain contact' },
          { name: 'logo_url', label: 'Logo URL', type: 'url' },
          { name: 'registration_status', label: 'Registration', type: 'select', options: STATUSES, required: true },
          { name: 'is_published', label: 'Show on website', type: 'checkbox' }
        ]}
        rowActions={(row) => (
          <Button size="sm" variant="secondary" onClick={() => setPlayersFor(row)}>
            <Users className="w-3.5 h-3.5" /> Players
          </Button>
        )}
      />
      {playersFor && <PlayersModal team={playersFor} onClose={() => setPlayersFor(null)} />}
    </>
  );
}
