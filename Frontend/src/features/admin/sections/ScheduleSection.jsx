import React, { useCallback } from 'react';
import Tabs from '../components/Tabs';
import ResourceManager from '../components/ResourceManager';
import { Badge } from '../components/ui';
import { eventsService } from '../../events/services/events.service';
import { matchesService } from '../../matches/services/matches.service';
import useList from '../lib/useList';

const EVENT_STATUSES = ['Upcoming', 'Ongoing', 'Completed'].map((s) => ({ value: s, label: s }));
const shown = (r) => <Badge tone={r.is_published === false ? 'warn' : 'good'}>{r.is_published === false ? 'Hidden' : 'Shown'}</Badge>;
const ADMIN_VIEW = { includeUnpublished: 'true' };

function EventsTab() {
  const load = useCallback(() => eventsService.getAll(ADMIN_VIEW), []);
  return (
    <ResourceManager
      title="Events"
      noun="Event"
      load={load}
      create={eventsService.create}
      update={eventsService.update}
      remove={eventsService.delete}
      searchKeys={['title', 'venue', 'category']}
      initial={{ status: 'Upcoming', is_published: true, sort_order: 0 }}
      deleteWarning="Schedule slots attached to it are kept but detached."
      toPayload={(v) => ({ ...v, sort_order: Number(v.sort_order) || 0 })}
      columns={[
        { key: 'title', label: 'Title' },
        { key: 'date', label: 'Date' },
        { key: 'time', label: 'Time' },
        { key: 'venue', label: 'Venue' },
        { key: 'sort_order', label: 'Order' },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={r.status === 'Ongoing' ? 'live' : 'neutral'}>{r.status}</Badge> },
        { key: 'is_published', label: 'Visible', render: shown }
      ]}
      fields={[
        { name: 'title', label: 'Title', required: true },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'date', label: 'Date', placeholder: 'e.g. Day 1 - Dec 10' },
        { name: 'time', label: 'Time', placeholder: 'e.g. 06:00 PM' },
        { name: 'venue', label: 'Venue' },
        { name: 'category', label: 'Category', placeholder: 'e.g. Ceremony' },
        { name: 'status', label: 'Status', type: 'select', options: EVENT_STATUSES, required: true },
        { name: 'image_url', label: 'Image URL', type: 'url' },
        { name: 'sort_order', label: 'Display order', type: 'number', hint: 'Lower numbers appear first.' },
        { name: 'is_published', label: 'Show on website', type: 'checkbox' }
      ]}
    />
  );
}

function SlotsTab() {
  const [events] = useList(useCallback(() => eventsService.getAll(ADMIN_VIEW), []));
  const [matches] = useList(useCallback(() => matchesService.getAll(ADMIN_VIEW), []));
  const load = useCallback(() => eventsService.getSchedules(ADMIN_VIEW), []);
  const matchOptions = matches.map((m) => ({ value: m.id, label: `${m.sport_name}: ${m.team_a_name} vs ${m.team_b_name} (${m.round_name})` }));
  return (
    <ResourceManager
      title="Schedule slots"
      noun="Slot"
      load={load}
      create={eventsService.createSchedule}
      update={eventsService.updateSchedule}
      remove={eventsService.deleteSchedule}
      searchKeys={['title', 'venue', 'event_date']}
      initial={{ is_published: true, sort_order: 0 }}
      toPayload={(v) => ({
        ...v,
        event_id: v.event_id ? Number(v.event_id) : null,
        match_id: v.match_id ? Number(v.match_id) : null,
        sort_order: Number(v.sort_order) || 0
      })}
      columns={[
        { key: 'title', label: 'Title' },
        { key: 'event_date', label: 'Date' },
        { key: 'start_time', label: 'Start' },
        { key: 'venue', label: 'Venue' },
        { key: 'sort_order', label: 'Order' },
        { key: 'is_published', label: 'Visible', render: shown }
      ]}
      fields={[
        { name: 'title', label: 'Title', required: true },
        { name: 'event_id', label: 'Belongs to event', type: 'select', options: events.map((e) => ({ value: e.id, label: e.title })) },
        { name: 'match_id', label: 'Linked fixture', type: 'select', options: matchOptions, hint: 'Optional. Connects this slot to a match in the bracket.' },
        { name: 'sport_category', label: 'Category' },
        { name: 'event_date', label: 'Date', required: true, placeholder: 'e.g. 10 Dec 2026' },
        { name: 'start_time', label: 'Start time', required: true, placeholder: 'e.g. 09:00 AM' },
        { name: 'end_time', label: 'End time', placeholder: 'e.g. 11:00 AM' },
        { name: 'venue', label: 'Venue', required: true },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'sort_order', label: 'Display order', type: 'number' },
        { name: 'is_published', label: 'Show on website', type: 'checkbox' }
      ]}
    />
  );
}

export default function ScheduleSection() {
  return (
    <Tabs
      tabs={[
        { id: 'events', label: 'Events', render: () => <EventsTab /> },
        { id: 'slots', label: 'Schedule slots', render: () => <SlotsTab /> }
      ]}
    />
  );
}
