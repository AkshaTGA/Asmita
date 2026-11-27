import React, { useEffect, useState } from 'react';
import { Badge, Card, Spinner, useToast } from '../components/ui';
import { adminService } from '../services/admin.service';
import { errorText, formatDateTime, unwrap } from '../lib/api';

const STATS = [
  ['sportsCount', 'Sports'],
  ['teamsCount', 'Teams'],
  ['participantsCount', 'Players'],
  ['totalMatches', 'Matches'],
  ['liveMatches', 'Live now'],
  ['upcomingMatches', 'Upcoming'],
  ['completedMatches', 'Completed'],
  ['pendingResults', 'Results to review']
];

export default function OverviewSection() {
  const { notify } = useToast();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    adminService
      .getStats()
      .then((res) => setStats(unwrap(res, {})))
      .catch((err) => {
        setStats({});
        notify('error', errorText(err));
      });
  }, [notify]);

  if (!stats) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {STATS.map(([key, label]) => (
          <div key={key} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{label}</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--text)]">{stats[key] ?? 0}</p>
          </div>
        ))}
      </div>
      <Card title="Recent activity">
        {(stats.recentAudit || []).length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No recent activity.</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {stats.recentAudit.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="text-[var(--text)]">
                  <Badge>{a.action}</Badge> <span className="ml-1 text-[var(--muted)]">{a.user_name}</span>
                </span>
                <span className="text-xs text-[var(--muted)]">{formatDateTime(a.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
