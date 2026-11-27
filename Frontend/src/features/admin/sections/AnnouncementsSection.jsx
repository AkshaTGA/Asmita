import React, { useCallback } from 'react';
import ResourceManager from '../components/ResourceManager';
import { Badge } from '../components/ui';
import { announcementsService } from '../../announcements/services/announcements.service';

const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'].map((p) => ({ value: p, label: p }));

export default function AnnouncementsSection() {
  const load = useCallback(() => announcementsService.getAll({ includeUnpublished: 'true' }), []);
  return (
    <ResourceManager
      title="Announcements"
      noun="Announcement"
      load={load}
      create={announcementsService.create}
      update={announcementsService.update}
      remove={announcementsService.delete}
      searchKeys={['title', 'content', 'category']}
      initial={{ category: 'General', priority: 'NORMAL', is_published: true }}
      columns={[
        { key: 'title', label: 'Title' },
        { key: 'category', label: 'Category' },
        {
          key: 'priority',
          label: 'Priority',
          render: (r) => <Badge tone={r.priority === 'URGENT' ? 'bad' : r.priority === 'HIGH' ? 'warn' : 'neutral'}>{r.priority}</Badge>
        },
        {
          key: 'is_published',
          label: 'Visible',
          render: (r) => <Badge tone={r.is_published ? 'good' : 'warn'}>{r.is_published ? 'Published' : 'Draft'}</Badge>
        }
      ]}
      fields={[
        { name: 'title', label: 'Title', required: true },
        { name: 'content', label: 'Message', type: 'textarea', required: true },
        { name: 'category', label: 'Category', placeholder: 'e.g. General' },
        { name: 'priority', label: 'Priority', type: 'select', options: PRIORITIES, required: true },
        { name: 'is_published', label: 'Publish now', type: 'checkbox' }
      ]}
    />
  );
}
