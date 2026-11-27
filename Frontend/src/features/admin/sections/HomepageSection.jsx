import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import Tabs from '../components/Tabs';
import { Button, Card, EmptyState, Field, Spinner, inputClass, useToast } from '../components/ui';
import { contentService } from '../../../services/content.service';
import { errorText, unwrap } from '../lib/api';

// Loads the homepage document once and gives each editor its slice plus a save function.
function useHomeBlock(key) {
  const { notify } = useToast();
  const [value, setValue] = useState(undefined);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    contentService
      .getHome()
      .then((res) => setValue(unwrap(res, {})[key] ?? null))
      .catch((err) => {
        setValue(null);
        notify('error', errorText(err));
      });
  }, [key, notify]);
  const save = useCallback(async () => {
    setSaving(true);
    try {
      const saved = unwrap(await contentService.updateHome(key, value), value);
      setValue(saved);
      notify('success', 'Homepage updated');
    } catch (err) {
      notify('error', errorText(err));
    } finally {
      setSaving(false);
    }
  }, [key, value, notify]);
  return { value, setValue, save, saving };
}

function Block({ title, hint, block, children }) {
  if (block.value === undefined) return <Spinner />;
  if (block.value === null) return <Card title={title}><EmptyState title="This section has no saved content yet" hint="Run the database migrations, then reload." /></Card>;
  return (
    <Card title={title} actions={<Button size="sm" loading={block.saving} onClick={block.save}>Save changes</Button>}>
      {hint && <p className="mb-3 text-sm text-[var(--muted)]">{hint}</p>}
      {children}
    </Card>
  );
}

const text = (label, obj, set, key, props = {}) => (
  <Field key={key} label={label} hint={props.hint}>
    {props.area ? (
      <textarea rows={props.rows || 3} className={inputClass} value={obj[key] ?? ''} onChange={(e) => set({ ...obj, [key]: e.target.value })} />
    ) : (
      <input className={inputClass} value={obj[key] ?? ''} onChange={(e) => set({ ...obj, [key]: e.target.value })} />
    )}
  </Field>
);

function FestTab() {
  const b = useHomeBlock('fest');
  const f = b.value;
  const set = b.setValue;
  return (
    <Block title="Hero, countdown and banner text" hint="This text appears in the hero, the countdown, the dates section and the closing banner." block={b}>
      {f && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {text('Festival name', f, set, 'name')}
            {text('Year', f, set, 'year')}
            {text('Hosted by', f, set, 'host')}
            {text('City', f, set, 'city')}
            {text('Tagline, first part', f, set, 'tagline_lead')}
            {text('Tagline, highlighted part', f, set, 'tagline_accent')}
            {text('Dates (short)', f, set, 'dates_range', { hint: 'e.g. 10–12' })}
            {text('Month', f, set, 'month')}
            {text('Headline, first line', f, set, 'headline_line1')}
            {text('Headline, highlighted line', f, set, 'headline_line2')}
            {text('Opening day label', f, set, 'opening_label', { hint: 'Shown under the countdown' })}
            {text('Location label', f, set, 'location_label')}
            {text('Countdown starts at', f, set, 'startsAt', { hint: 'ISO date with time zone, e.g. 2026-12-10T00:00:00+05:30' })}
            {text('Festival ends at', f, set, 'endsAt', { hint: 'e.g. 2026-12-12T23:59:59+05:30' })}
          </div>
          {text('Description', f, set, 'description', { area: true, rows: 4 })}
          <fieldset className="rounded-lg border border-[var(--line)] p-3">
            <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Quick facts</legend>
            <div className="space-y-2">
              {f.facts.map((fact, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input aria-label={`Fact ${i + 1} big text`} className={`${inputClass} !w-28`} value={fact.big} onChange={(e) => set({ ...f, facts: f.facts.map((x, j) => (j === i ? { ...x, big: e.target.value } : x)) })} />
                  <input aria-label={`Fact ${i + 1} small text`} className={inputClass} value={fact.small} onChange={(e) => set({ ...f, facts: f.facts.map((x, j) => (j === i ? { ...x, small: e.target.value } : x)) })} />
                  <Button size="sm" variant="ghost" aria-label="Remove fact" className="!text-red-500" disabled={f.facts.length <= 1} onClick={() => set({ ...f, facts: f.facts.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              {f.facts.length < 6 && <Button size="sm" variant="secondary" onClick={() => set({ ...f, facts: [...f.facts, { big: '', small: '' }] })}><Plus className="h-4 w-4" /> Add fact</Button>}
            </div>
          </fieldset>
        </div>
      )}
    </Block>
  );
}

function DaysTab() {
  const b = useHomeBlock('days');
  const days = b.value;
  const setDay = (i, patch) => b.setValue(days.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  return (
    <Block title="Festival days" hint="The dates section shows exactly three days." block={b}>
      {days && (
        <div className="space-y-3">
          {days.map((d, i) => (
            <fieldset key={i} className="grid gap-2 rounded-lg border border-[var(--line)] p-3 sm:grid-cols-5">
              <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Day {i + 1}</legend>
              <Field label="Day no."><input className={inputClass} value={d.day} onChange={(e) => setDay(i, { day: e.target.value })} /></Field>
              <Field label="Date"><input className={inputClass} value={d.date} onChange={(e) => setDay(i, { date: e.target.value })} /></Field>
              <Field label="Month"><input className={inputClass} value={d.month} onChange={(e) => setDay(i, { month: e.target.value })} /></Field>
              <Field label="Weekday"><input className={inputClass} value={d.weekday} onChange={(e) => setDay(i, { weekday: e.target.value })} /></Field>
              <Field label="ISO date" hint="YYYY-MM-DD"><input className={inputClass} value={d.iso} onChange={(e) => setDay(i, { iso: e.target.value })} /></Field>
            </fieldset>
          ))}
        </div>
      )}
    </Block>
  );
}

function GalleryTab() {
  const b = useHomeBlock('gallery');
  const items = b.value;
  const setItem = (i, patch) => b.setValue(items.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  return (
    <Block title="Gallery" hint="Seven tiles, one for each position in the grid. Use direct image URLs (https://…) or site paths like /images/football.jpg." block={b}>
      {items && (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((g, i) => (
            <fieldset key={g.area} className="space-y-2 rounded-lg border border-[var(--line)] p-3">
              <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Tile {g.area.toUpperCase()}</legend>
              <div className="flex gap-3">
                {/^(https?:\/\/|\/)/i.test(g.src) ? (
                  <img src={g.src} alt="" className="h-16 w-24 shrink-0 rounded bg-[var(--surface-2)] object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded bg-[var(--surface-2)] text-[10px] text-[var(--muted)]">No preview</div>
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <input aria-label={`Tile ${g.area} image URL`} className={inputClass} value={g.src} onChange={(e) => setItem(i, { src: e.target.value })} />
                  <select aria-label={`Tile ${g.area} type`} className={inputClass} value={g.kind} onChange={(e) => setItem(i, { kind: e.target.value })}>
                    <option value="photo">Photograph</option>
                    <option value="art">Artwork</option>
                  </select>
                </div>
              </div>
              <input aria-label={`Tile ${g.area} title`} placeholder="Title" className={inputClass} value={g.title} onChange={(e) => setItem(i, { title: e.target.value })} />
              <input aria-label={`Tile ${g.area} caption`} placeholder="Caption" className={inputClass} value={g.note} onChange={(e) => setItem(i, { note: e.target.value })} />
            </fieldset>
          ))}
        </div>
      )}
    </Block>
  );
}

function FaqTab() {
  const b = useHomeBlock('faqs');
  const faqs = b.value;
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= faqs.length) return;
    const next = [...faqs];
    [next[i], next[j]] = [next[j], next[i]];
    b.setValue(next);
  };
  return (
    <Block title="Frequently asked questions" hint="In an answer, {{sports_count}} and {{sports_list}} are replaced with the live number and names of sports." block={b}>
      {faqs && (
        <div className="space-y-3">
          {faqs.map((f, i) => (
            <fieldset key={i} className="space-y-2 rounded-lg border border-[var(--line)] p-3">
              <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Question {i + 1}</legend>
              <input aria-label={`Question ${i + 1}`} className={inputClass} value={f.q} onChange={(e) => b.setValue(faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
              <textarea aria-label={`Answer ${i + 1}`} rows={3} className={inputClass} value={f.a} onChange={(e) => b.setValue(faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label="Move down" disabled={i === faqs.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label="Remove question" className="!text-red-500" disabled={faqs.length <= 1} onClick={() => b.setValue(faqs.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </fieldset>
          ))}
          {faqs.length < 20 && <Button size="sm" variant="secondary" onClick={() => b.setValue([...faqs, { q: '', a: '' }])}><Plus className="h-4 w-4" /> Add question</Button>}
        </div>
      )}
    </Block>
  );
}

export default function HomepageSection() {
  return (
    <Tabs
      tabs={[
        { id: 'fest', label: 'Text & dates', render: () => <FestTab /> },
        { id: 'days', label: 'Festival days', render: () => <DaysTab /> },
        { id: 'gallery', label: 'Gallery', render: () => <GalleryTab /> },
        { id: 'faqs', label: 'FAQs', render: () => <FaqTab /> }
      ]}
    />
  );
}
