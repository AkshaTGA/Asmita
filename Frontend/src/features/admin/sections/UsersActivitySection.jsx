import React, { useCallback, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Search,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import Tabs from '../components/Tabs';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  Spinner,
  inputClass,
  useToast
} from '../components/ui';
import { adminService } from '../services/admin.service';
import { useAuth } from '../../auth/AuthContext';
import { errorText, formatDateTime, unwrap } from '../lib/api';

const MIN_PASSWORD_LENGTH = 12;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INITIAL_FORM = { fullName: '', email: '', phone: '', password: '' };

function generateStrongPassword(length = 16) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*_-+=';
  const all = upper + lower + digits + symbols;

  const pick = (charset) => {
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    return charset[buf[0] % charset.length];
  };

  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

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
  React.useEffect(() => {
    reload();
  }, [reload]);
  return [data, reload];
}

function CopyButton({ value, label = 'Copy', onCopy }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopy?.();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in non-secure contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={label}
      title={label}
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-green-500" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
    </button>
  );
}

function AddAdminModal({ onClose, onCreated }) {
  const { notify } = useToast();
  const [form, setForm] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [createdCreds, setCreatedCreds] = useState(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleGenerate = () => {
    setField('password', generateStrongPassword(16));
    setShowPassword(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const password = form.password;

    if (!fullName) {
      notify('error', 'Full name is required.');
      return;
    }
    if (!EMAIL_RE.test(email)) {
      notify('error', 'A valid admin email address is required.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      notify('error', `Admin password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    setSaving(true);
    try {
      await adminService.createAdmin({
        fullName,
        email,
        password,
        ...(phone ? { phone } : {})
      });
      notify('success', 'Admin account created');
      setCreatedCreds({ fullName, email, password, phone: phone || null });
      await onCreated();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const copyCredentials = async () => {
    if (!createdCreds) return;
    const lines = [
      `Name: ${createdCreds.fullName}`,
      `Email: ${createdCreds.email}`,
      `Password: ${createdCreds.password}`
    ];
    if (createdCreds.phone) lines.push(`Phone: ${createdCreds.phone}`);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedAll(true);
      notify('success', 'Credentials copied to clipboard');
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      notify('error', 'Could not access clipboard. Copy the credentials manually.');
    }
  };

  if (createdCreds) {
    return (
      <Modal
        title="Admin credentials ready"
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={copyCredentials}>
              {copiedAll ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              {copiedAll ? 'Copied' : 'Copy credentials'}
            </Button>
            <Button onClick={onClose}>Done</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-[var(--text)]">
            Save or share these login credentials now. The password is encrypted on the server and cannot be retrieved after closing this dialog.
          </div>
          <dl className="space-y-2.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Name</dt>
              <dd className="font-medium text-[var(--text)]">{createdCreds.fullName}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Email</dt>
              <dd className="flex items-center gap-1 font-mono text-xs text-[var(--text)]">
                <span>{createdCreds.email}</span>
                <CopyButton value={createdCreds.email} label="Copy email" />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Password</dt>
              <dd className="flex items-center gap-1 font-mono text-xs text-[var(--text)]">
                <span>{showPassword ? createdCreds.password : '•'.repeat(createdCreds.password.length)}</span>
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="rounded px-1.5 py-0.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
                <CopyButton value={createdCreds.password} label="Copy password" />
              </dd>
            </div>
            {createdCreds.phone && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Phone</dt>
                <dd className="text-[var(--text)]">{createdCreds.phone}</dd>
              </div>
            )}
          </dl>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Add admin account"
      onClose={() => { if (!saving) onClose(); }}
      footer={
        <>
          <Button variant="secondary" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="submit" form="add-admin-form" loading={saving}>Create admin</Button>
        </>
      }
    >
      <form id="add-admin-form" className="space-y-3" onSubmit={handleSubmit}>
        <Field label="Full name *">
          <input
            type="text"
            required
            autoComplete="off"
            placeholder="e.g. Aarav Verma"
            value={form.fullName}
            onChange={(e) => setField('fullName', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Admin email *" hint="Used to sign in to the admin panel.">
          <input
            type="email"
            required
            autoComplete="off"
            placeholder="admin@iiita.ac.in"
            value={form.email}
            onChange={(e) => setField('email', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Phone" hint="Optional contact number.">
          <input
            type="tel"
            autoComplete="off"
            placeholder="+91 98765 43210"
            value={form.phone}
            onChange={(e) => setField('phone', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field
          label={`Password * (${form.password.length}/${MIN_PASSWORD_LENGTH}+ chars)`}
          hint={
            form.password.length >= MIN_PASSWORD_LENGTH
              ? 'Meets minimum 12-character requirement.'
              : `Minimum ${MIN_PASSWORD_LENGTH} characters required.`
          }
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
                className={`${inputClass} pr-9 font-mono`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-2 rounded p-0.5 text-[var(--muted)] hover:text-[var(--text)]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={handleGenerate}>
              <KeyRound className="h-3.5 w-3.5" /> Generate
            </Button>
          </div>
        </Field>
      </form>
    </Modal>
  );
}

function UsersTab() {
  const { notify } = useToast();
  const { user: me } = useAuth();
  const [users, reload] = useLoad(adminService.getUsers);
  const [roles] = useLoad(adminService.getRoles);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const visibleUsers = useMemo(() => {
    if (!users) return [];
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.full_name, u.email, u.phone, u.role_name]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [users, query]);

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

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(deleting.id);
    try {
      await adminService.deleteUser(deleting.id);
      notify('success', 'Admin account removed');
      setDeleting(null);
      await reload();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      {me?.isMaster && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--ember)]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[var(--text)]">
                {me.fullName || 'Master Admin'}{' '}
                <Badge tone="live">Master</Badge>
              </p>
              <p className="text-xs text-[var(--muted)]">
                Signed in as <span className="font-mono text-[var(--text)]">{me.email}</span> · Credentials configured via server environment variables
              </p>
            </div>
          </div>
          <Badge tone="good">Active</Badge>
        </div>
      )}

      <Card
        title="Admin accounts"
        actions={
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
              <input
                aria-label="Search admins"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search admins"
                className={`${inputClass} !w-44 !py-1.5 pl-8`}
              />
            </div>
            <Button size="sm" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" /> Add admin
            </Button>
          </>
        }
      >
        {users === null ? (
          <Spinner />
        ) : visibleUsers.length === 0 ? (
          <EmptyState
            title={users.length === 0 ? 'No database admin accounts yet' : 'No matching admin accounts'}
            hint={users.length === 0 ? 'Use “Add admin” to create an admin account and credentials.' : 'Try clearing the search filter.'}
          />
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                    <th className="px-2 py-2">Name</th>
                    <th className="px-2 py-2">Email (Login)</th>
                    <th className="px-2 py-2">Phone</th>
                    <th className="px-2 py-2">Role</th>
                    <th className="px-2 py-2">Status</th>
                    <th className="px-2 py-2">Created</th>
                    <th className="px-2 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((u) => {
                    const isMe = Boolean(
                      me &&
                      ((me.id != null && me.id === u.id) ||
                        (me.email && u.email && me.email.toLowerCase() === u.email.toLowerCase()))
                    );
                    const isBusy = busy === u.id;
                    return (
                      <tr key={u.id} className="border-b border-[var(--line)] align-middle last:border-0 text-[var(--text)]">
                        <td className="px-2 py-2 font-medium">
                          {u.full_name}
                          {isMe && <span className="ml-1.5 text-xs text-[var(--muted)]">(you)</span>}
                        </td>
                        <td className="px-2 py-2">
                          <span className="inline-flex items-center gap-1 font-mono text-xs">
                            {u.email}
                            <CopyButton
                              value={u.email}
                              label={`Copy ${u.email}`}
                              onCopy={() => notify('success', 'Email copied')}
                            />
                          </span>
                        </td>
                        <td className="px-2 py-2 text-[var(--muted)]">{u.phone || '—'}</td>
                        <td className="px-2 py-2">
                          <select
                            aria-label={`Role for ${u.full_name}`}
                            className={`${inputClass} !w-44 !py-1`}
                            value={u.role_id}
                            disabled={isMe || isBusy}
                            onChange={(e) =>
                              run(u.id, () => adminService.updateUserRole(u.id, Number(e.target.value)), 'Role updated')
                            }
                          >
                            {(roles || []).map((r) => (
                              <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={isMe || isBusy}
                            loading={isBusy}
                            onClick={() =>
                              run(
                                u.id,
                                () => adminService.toggleUserActive(u.id),
                                u.is_active ? 'Account deactivated' : 'Account activated'
                              )
                            }
                          >
                            <span className={u.is_active ? 'text-green-600' : 'text-amber-600'}>
                              {u.is_active ? 'Active' : 'Disabled'}
                            </span>
                          </Button>
                        </td>
                        <td className="px-2 py-2 text-xs text-[var(--muted)] whitespace-nowrap">
                          {formatDateTime(u.created_at)}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isMe || isBusy}
                            aria-label={`Remove ${u.full_name}`}
                            title={isMe ? 'You cannot remove your own account' : `Remove ${u.full_name}`}
                            className="!text-red-500"
                            onClick={() => setDeleting(u)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Passwords are encrypted at rest and only shown when creating an account. To rotate an admin’s password, remove and re-add the account.
            </p>
          </div>
        )}
      </Card>

      {showAdd && (
        <AddAdminModal
          onClose={() => setShowAdd(false)}
          onCreated={reload}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Remove admin"
          confirmLabel="Remove"
          message={`Remove “${deleting.full_name}” (${deleting.email})? They will immediately lose access to the admin panel. This cannot be undone.`}
          loading={busy === deleting.id}
          loadingText="Removing admin…"
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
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
                <span className="ml-2 text-[var(--muted)]">
                  {l.entity}{l.entity_id ? ` #${l.entity_id}` : ''} · {l.user_name || 'Admin'}
                </span>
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
