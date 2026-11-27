import React, { useEffect, useState } from 'react';
import { announcementsService } from '../services/announcements.service';
import { Bell, AlertTriangle, Info, Calendar, Filter, Search } from 'lucide-react';

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const res = await announcementsService.getAll();
        if (res?.data) {
          setAnnouncements(res.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAnnouncements();
  }, []);

  const filtered = announcements.filter((a) => {
    const matchSearch =
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.content.toLowerCase().includes(search.toLowerCase());
    const matchPriority = priorityFilter === 'ALL' || a.priority === priorityFilter;
    return matchSearch && matchPriority;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading festival announcements...</p>
      </div>
    );
  }

  const priorityStyles = {
    URGENT: 'bg-red-500/20 text-red-300 border-red-500/40',
    HIGH: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    NORMAL: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    LOW: 'bg-slate-800 text-slate-400 border-slate-700',
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading flex items-center gap-3">
          <Bell className="w-8 h-8 text-amber-400" />
          Official Asmita 2026 Announcements
        </h1>
        <p className="text-slate-400 text-sm max-w-2xl">
          Tournament notices, schedule adjustments, weather advisories, and administrative circulars.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-950/70 p-3 rounded-sm border border-slate-800">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search announcement content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
        >
          <option value="ALL">All Priorities</option>
          <option value="URGENT">Urgent Alerts</option>
          <option value="HIGH">High Priority</option>
          <option value="NORMAL">Standard Notices</option>
        </select>

        <span className="text-xs text-slate-400 font-mono ml-auto">
          {filtered.length} notices
        </span>
      </div>

      {/* Announcement Cards */}
      <div className="space-y-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="p-6 rounded-sm bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 transition shadow-xl space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${priorityStyles[item.priority] || priorityStyles.NORMAL}`}>
                  {item.priority}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900 text-slate-300 border border-slate-800">
                  {item.category}
                </span>
              </div>

              <div className="text-slate-400 font-mono flex items-center gap-1.5 text-[11px]">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>{new Date(item.publish_date).toLocaleString()}</span>
              </div>
            </div>

            <h3 className="text-xl font-bold text-white font-heading">
              {item.title}
            </h3>

            <p className="text-xs text-slate-300 leading-relaxed">
              {item.content}
            </p>

            {item.venue_name && (
              <div className="pt-2 text-[11px] text-amber-400">
                Related Facility / Venue: {item.venue_name}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
