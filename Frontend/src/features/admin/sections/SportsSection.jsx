import React, { useCallback } from 'react';
import ResourceManager from '../components/ResourceManager';
import { Badge } from '../components/ui';
import { sportsService } from '../../sports/services/sports.service';

const ELEMENTS = ['fire', 'earth', 'water', 'air', 'ether'].map((e) => ({ value: e, label: e[0].toUpperCase() + e.slice(1) }));
const SCORING = ['points', 'goals', 'sets', 'runs', 'timing', 'weight'].map((s) => ({ value: s, label: s }));

export default function SportsSection() {
  const load = useCallback(() => sportsService.getAll(), []);
  return (
    <ResourceManager
      title="Sports"
      noun="Sport"
      load={load}
      create={sportsService.create}
      update={sportsService.update}
      remove={sportsService.delete}
      searchKeys={['name', 'category']}
      initial={{ element: 'fire', scoring_type: 'points', is_published: true }}
      deleteWarning="This also deletes the sport's teams, stages, matches and results."
      toPayload={(v) => ({
        ...v,
        min_players_per_team: v.min_players_per_team === '' ? undefined : Number(v.min_players_per_team),
        max_players_per_team: v.max_players_per_team === '' ? undefined : Number(v.max_players_per_team)
      })}
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'category', label: 'Category' },
        { key: 'element', label: 'Element' },
        { key: 'scoring_type', label: 'Scoring' },
        {
          key: 'is_published',
          label: 'Visible',
          render: (r) => <Badge tone={r.is_published === false ? 'warn' : 'good'}>{r.is_published === false ? 'Hidden' : 'Published'}</Badge>
        }
      ]}
      fields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'element', label: 'Element', type: 'select', options: ELEMENTS, required: true },
        { name: 'category', label: 'Category' },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'rules_summary', label: 'Rules summary', type: 'textarea' },
        { name: 'scoring_type', label: 'Scoring type', type: 'select', options: SCORING },
        { name: 'min_players_per_team', label: 'Minimum players per team', type: 'number' },
        { name: 'max_players_per_team', label: 'Maximum players per team', type: 'number' },
        { name: 'icon', label: 'Icon name', hint: 'e.g. Flame, Shield, Waves' },
        { name: 'venue', label: 'Venue' },
        { name: 'event_date', label: 'Date', placeholder: 'e.g. 10 Dec 2026' },
        { name: 'event_time', label: 'Time', placeholder: 'e.g. 09:00 AM' },
        { name: 'registration_link', label: 'Registration link', type: 'url' },
        { name: 'image_url', label: 'Image URL', type: 'url' },
        { name: 'is_published', label: 'Show on website', type: 'checkbox' }
      ]}
    />
  );
}
