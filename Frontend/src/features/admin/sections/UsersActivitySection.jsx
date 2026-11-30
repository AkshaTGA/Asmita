import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import Tabs from '../components/Tabs';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Modal, Spinner, inputClass, useToast } from '../components/ui';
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

const EMPTY_FORM = { fullName: '', email: '', password: '', phone: '' };

function UsersTab() {
  const { notify } = useToast();
  const { user: me } = useAuth();
  const [users, reload] = useLoad(adminService.getUsers);
  const [roles] = useLoad(adminService.getRoles);
  const [busy, setBusy] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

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

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.password) {
      notify('error', 'Name, email, and password are required.');
      return;
    }
    if (form.password.length < 12) {
      notify('error', 'Password must be at least 12 characters.');
      return;
    }
    setSaving(true);
    try {
      await adminService.createAdmin({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined
      });
      notify('success', 'Admin account created.');
      setForm(EMPTY_FORM);
      setModalOpen(false);
      await reload();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(deleteTarget.id);
    try {
      await adminService.deleteUser(deleteTarget.id);
      notify('success', 'Admin account deleted.');
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm">
          <div className="flex items-center gap-2 text-[var(--text)]">
            <ShieldCheck className="h-4 w-4 text-[var(--ember)]" aria-hidden="true" />
            <span>
              <strong>Master Admin</strong> credentials are read from server environment variables (<code>ADMIN_EMAIL</code> / <code>ADMIN_PASSWORD</code>).
              {me?.isMaster && (
                <span className="ml-2 text-xs text-[var(--muted)]">Signed in as {me.email} (Master · Env)</span>
              )}
            </span>
          </div>
          <Badge tone="good">Environment</Badge>
        </div>

        <Card
          title="Database admin accounts"
          actions={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Add Admin
            </Button>
          }
        >
          {users === null ? (
            <Spinner />
          ) : users.length === 0 ? (
            <EmptyState
              title="No database admin accounts yet"
              hint="Click Add Admin to create additional administrators stored in PostgreSQL."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                    <th className="px-2 py-2">Name</th>
                    <th className="px-2 py-2">Email</th>
                    <th className="px-2 py-2">Role</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isMe = me && !me.isMaster && (me.id === u.id || me.email === u.email);
                    return (
                      <tr key={u.id} className="border-b border-[var(--line)] last:border-0 text-[var(--text)]">
                        <td className="px-2 py-2">
                          {u.full_name}
                          {isMe && <span className="ml-1 text-xs text-[var(--muted)]">(you)</span>}
                        </td>
                        <td className="px-2 py-2">{u.email}</td>
                        <td className="px-2 py-2">
                          <select
                            aria-label={`Role for ${u.full_name}`}
                            className={`${inputClass} !w-44 !py-1`}
                            value={u.role_id}
                            disabled={isMe || busy === u.id}
                            onChange={(e) => run(u.id, () => adminService.updateUserRole(u.id, Number(e.target.value)), 'Role updated')}
                          >
                            {(roles || []).length > 0
                              ? roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)
                              : <option value={u.role_id}>{u.role_name || 'admin'}</option>}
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
                        <td className="px-2 py-2 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isMe || busy === u.id}
                            aria-label={`Delete ${u.full_name}`}
                            onClick={() => setDeleteTarget(u)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" aria-hidden="true" />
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
      </div>

      {modalOpen && (
        <Modal
          title="Add Admin Account"
          onClose={() => !saving && setModalOpen(false)}
          footer={
            <>
              <Button variant="secondary" disabled={saving} onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" form="add-admin-form" loading={saving}>Create Admin</Button>
            </>
          }
        >
          <form id="add-admin-form" onSubmit={handleCreate} className="space-y-4">
            <Field label="Full Name">
              <input
                type="text"
                required
                className={inputClass}
                placeholder="e.g. Sports Coordinator"
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              />
            </Field>
            <Field label="Email Address">
              <input
                type="email"
                required
                className={inputClass}
                placeholder="admin2@iiita.ac.in"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </Field>
            <Field label="Password" hint="Minimum 12 characters. Stored securely in PostgreSQL.">
              <input
                type="password"
                required
                minLength={12}
                className={inputClass}
                placeholder="At least 12 characters"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
            </Field>
            <Field label="Phone (optional)">
              <input
                type="text"
                className={inputClass}
                placeholder="+91 ..."
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </Field>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Admin Account"
          message={`Remove ${deleteTarget.full_name} (${deleteTarget.email}) from the database? They will no longer be able to log in.`}
          confirmLabel="Delete"
          loading={busy === deleteTarget.id}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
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
