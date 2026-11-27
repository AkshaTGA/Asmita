import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { Button, Card, ConfirmDialog, EmptyState, Field, Modal, Spinner, inputClass, useToast } from './ui';
import { errorText, unwrap } from '../lib/api';

/**
 * Config-driven list + create/edit form + delete confirmation for one resource.
 *
 *  title, noun             labels
 *  load()                  promise of the list API response
 *  create(data), update(id, data), remove(id)
 *  columns                 [{ key, label, render?(row) }]
 *  fields                  [{ name, label, type?, options?, required?, hint?, placeholder? }]
 *  initial                 default values for a new item
 *  deleteWarning           extra text shown in the delete confirmation
 *  searchKeys              row keys searched by the filter box
 *  toPayload(values, row)  optional transform before sending (row is the original record when editing)
 *  rowActions(row, reload) optional extra per-row buttons
 *  toRow(row)              optional transform of a row into form values
 */
export default function ResourceManager({
  title,
  noun,
  load,
  create,
  update,
  remove,
  columns,
  fields,
  initial = {},
  deleteWarning,
  searchKeys = [],
  canDelete = true,
  toPayload,
  toRow,
  rowActions
}) {
  const { notify } = useToast();
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const reload = useCallback(async () => {
    try {
      const data = unwrap(await load(), []);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setRows([]);
      notify('error', errorText(err));
    }
  }, [load, notify]);

  useEffect(() => {
    reload();
  }, [reload]);

  const visible = useMemo(() => {
    if (!rows) return [];
    const q = query.trim().toLowerCase();
    if (!q || !searchKeys.length) return rows;
    return rows.filter((r) => searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(q)));
  }, [rows, query, searchKeys]);

  const openNew = () => setEditing({ values: { ...initial } });
  const openEdit = (row) => {
    const values = {};
    fields.forEach((f) => {
      values[f.name] = row[f.name] ?? '';
    });
    setEditing({ id: row.id, row, values: { ...initial, ...values, ...(toRow ? toRow(row) : {}) } });
  };

  const save = async () => {
    for (const f of fields) {
      const v = editing.values[f.name];
      if (f.required && (v === '' || v === null || v === undefined)) {
        notify('error', `${f.label} is required`);
        return;
      }
    }
    setSaving(true);
    try {
      const payload = toPayload ? toPayload(editing.values, editing.row) : editing.values;
      if (editing.id) await update(editing.id, payload);
      else await create(payload);
      notify('success', `${noun} saved`);
      setEditing(null);
      await reload();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      await remove(deleting.id);
      notify('success', `${noun} deleted`);
      setDeleting(null);
      await reload();
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const setValue = (name, value) => setEditing((e) => ({ ...e, values: { ...e.values, [name]: value } }));

  const renderInput = (f) => {
    const value = editing.values[f.name] ?? '';
    const common = { value, placeholder: f.placeholder, className: inputClass };
    if (f.type === 'textarea') {
      return <textarea rows={3} {...common} onChange={(e) => setValue(f.name, e.target.value)} />;
    }
    if (f.type === 'select') {
      return (
        <select {...common} onChange={(e) => setValue(f.name, e.target.value)}>
          {!f.required && <option value="">—</option>}
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      );
    }
    if (f.type === 'checkbox') {
      return (
        <input
          type="checkbox"
          checked={Boolean(editing.values[f.name])}
          onChange={(e) => setValue(f.name, e.target.checked)}
          className="h-4 w-4 accent-[var(--ember)]"
        />
      );
    }
    return <input type={f.type || 'text'} {...common} onChange={(e) => setValue(f.name, e.target.value)} />;
  };

  return (
    <Card
      title={title}
      actions={
        <>
          {searchKeys.length > 0 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
              <input
                aria-label={`Search ${title}`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className={`${inputClass} !w-40 !py-1.5 pl-8`}
              />
            </div>
          )}
          <Button size="sm" onClick={openNew}>
            <Plus className="w-4 h-4" /> Add {noun}
          </Button>
        </>
      }
    >
      {rows === null ? (
        <Spinner />
      ) : visible.length === 0 ? (
        <EmptyState title={`No ${noun.toLowerCase()} yet`} hint={`Use “Add ${noun}” to create one.`} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                {columns.map((c) => (
                  <th key={c.key} className="px-2 py-2 font-semibold">{c.label}</th>
                ))}
                <th className="px-2 py-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.id} className="border-b border-[var(--line)] align-middle last:border-0">
                  {columns.map((c) => (
                    <td key={c.key} className="px-2 py-2 text-[var(--text)]">
                      {c.render ? c.render(row) : String(row[c.key] ?? '—')}
                    </td>
                  ))}
                  <td className="px-2 py-2">
                    <div className="flex justify-end gap-1">
                      {rowActions?.(row, reload)}
                      <Button size="sm" variant="ghost" aria-label={`Edit ${noun}`} onClick={() => openEdit(row)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      {canDelete && (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${noun}`}
                          className="!text-red-500"
                          onClick={() => setDeleting(row)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal
          title={`${editing.id ? 'Edit' : 'Add'} ${noun}`}
          onClose={() => setEditing(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button loading={saving} onClick={save}>Save</Button>
            </>
          }
        >
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            {fields.map((f) => (
              <Field key={f.name} label={`${f.label}${f.required ? ' *' : ''}`} hint={f.hint}>
                {renderInput(f)}
              </Field>
            ))}
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete ${noun}`}
          message={`Delete “${deleting.name || deleting.title || deleting.full_name || `#${deleting.id}`}”? This cannot be undone.${deleteWarning ? ` ${deleteWarning}` : ''}`}
          loading={saving}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </Card>
  );
}
