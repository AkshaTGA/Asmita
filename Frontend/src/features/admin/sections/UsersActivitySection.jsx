import React, { useCallback, useEffect, useState } from 'react';
import Tabs from '../components/Tabs';
import { Badge, Button, Card, EmptyState, Spinner, inputClass, useToast } from '../components/ui';
import { adminService } from '../services/admin.service';
import { useAuth } from '../../auth/AuthContext';
import { errorText, formatDateTime, unwrap } from '../lib/api';

function useLoad(loader) {
  const { notify } = useToast();
  const [data, setData] = useState(null);
  const reload = useCallback(async () => {
    try {
      setData(unwrap(await loader(), []));
    } catch (err) {
      setData([]);
      notify('error', errorText(err));
    }
  }, [loader, notify]);
  useEffect(() => { reload(); }, [reload]);
  return [data, reload];
}

function UsersTab() {
  const { notify } = useToast();
  const { user: me } = useAuth();
  const [users, reload] = useLoad(adminService.getUsers);
  const [roles] = useLoad(adminService.getRoles);
  const [busy, setBusy] = useState(null);

  const run = async (id, fn, okText) => {
    setBusy(id);
    try {
      await fn();
      notify('success', okText);
      await reload();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card title="Admin accounts">
      {users === null ? (
        <Spinner />
      ) : users.length === 0 ? (
        <EmptyState title="No users" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2">Email</th>
                <th className="px-2 py-2">Role</th>
                <th className="px-2 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isMe = me && (me.id === u.id || me.email === u.email);
                return (
                  <tr key={u.id} className="border-b border-[var(--line)] last:border-0 text-[var(--text)]">
                    <td className="px-2 py-2">{u.full_name}{isMe && <span className="ml-1 text-xs text-[var(--muted)]">(you)</span>}</td>
                    <td className="px-2 py-2">{u.email}</td>
                    <td className="px-2 py-2">
                      <select
                        aria-label={`Role for ${u.full_name}`}
                        className={`${inputClass} !w-44 !py-1`}
                        value={u.role_id}
                        disabled={isMe || busy === u.id}
                        onChange={(e) => run(u.id, () => adminService.updateUserRole(u.id, Number(e.target.value)), 'Role updated')}
                      >
                        {(roles || []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isMe}
                        loading={busy === u.id}
                        onClick={() => run(u.id, () => adminService.toggleUserActive(u.id), u.is_active ? 'Account deactivated' : 'Account activated')}
                      >
                        {u.is_active ? 'Active' : 'Disabled'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function ActivityTab() {
  const load = useCallback(() => adminService.getAuditLogs(100), []);
  const [logs] = useLoad(load);
  return (
    <Card title="Activity log">
      {logs === null ? (
        <Spinner />
      ) : logs.length === 0 ? (
        <EmptyState title="No activity recorded" />
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {logs.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="text-[var(--text)]">
                <Badge>{l.action}</Badge>
                <span className="ml-2 text-[var(--muted)]">{l.entity}{l.entity_id ? ` #${l.entity_id}` : ''} · {l.user_name || 'Admin'}</span>
              </span>
              <span className="text-xs text-[var(--muted)]">{formatDateTime(l.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function UsersActivitySection() {
  return (
    <Tabs
      tabs={[
        { id: 'users', label: 'Admin accounts', render: () => <UsersTab /> },
        { id: 'activity', label: 'Activity log', render: () => <ActivityTab /> }
      ]}
    />
  );
}
