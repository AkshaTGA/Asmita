import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { eventsService } from '../services/events.service';
import {
  Calendar,
  Clock,
  MapPin,
  Tag,
  RefreshCw,
  Search,
  ExternalLink,
  Sparkles,
  ChevronRight,
  AlertCircle
} from 'lucide-react';

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchEvents = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await eventsService.getAll();
      if (res?.data?.data) {
        setEvents(res.data.data);
      } else if (Array.isArray(res?.data)) {
        setEvents(res.data);
      }
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to load events:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
    // Auto refresh every 20 seconds to keep public page in sync with admin
    const interval = setInterval(() => {
      fetchEvents(false);
    }, 20000);
    return () => clearInterval(interval);
  }, [fetchEvents]);

  // Categories list
  const categories = ['ALL', ...new Set(events.map(e => e.category).filter(Boolean))];

  // Filtering
  const filteredEvents = events.filter(e => {
    const matchesSearch =
      (e.title || '').toLowerCase().includes(search.toLowerCase()) ||
      (e.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (e.venue || '').toLowerCase().includes(search.toLowerCase());

    const matchesCategory = categoryFilter === 'ALL' || e.category === categoryFilter;
    const matchesStatus = statusFilter === 'ALL' || (e.status || '').toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getStatusBadge = (status) => {
    const s = (status || 'upcoming').toLowerCase();
    if (s === 'ongoing' || s === 'in_progress') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Ongoing
        </span>
      );
    }
    if (s === 'completed') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          Completed
        </span>
      );
    }
    if (s === 'cancelled') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
          Cancelled
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
        Upcoming
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading festival events & schedules from Neon PostgreSQL...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      {/* 1. Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-400">
            <Sparkles className="w-4 h-4" /> ASMITA &apos;26 OFFICIAL PROGRAM
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading mt-1">
            Events &amp; General Schedules
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Centralized timetable of opening ceremonies, pro-nights, cultural concerts, flame relays, and awards banquets.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            Live Synced {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
          <button
            onClick={() => fetchEvents(true)}
            disabled={refreshing}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition cursor-pointer"
            title="Refresh from Neon database"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-orange-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Notice of Module Separation */}
      <div className="p-4 rounded-xl bg-blue-950/30 border border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-200">
        <div className="flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>
            Looking for collegiate sports match fixtures? General Fest Events are managed separately from Sports Fixtures.
          </span>
        </div>
        <Link
          to="/fixtures"
          className="font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 shrink-0 transition"
        >
          View Sports Fixtures &amp; Matches <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 3. Search and Category Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search events, venues, ceremonies..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500/60"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Events Cards List */}
      {filteredEvents.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
          <Calendar className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No Events Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            No events match the current filter criteria. Check back soon or reset your filters.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredEvents.map(event => (
            <div
              key={event.id}
              className="rounded-2xl bg-[#0c152a] border border-slate-800 hover:border-orange-500/30 transition shadow-xl overflow-hidden"
            >
              <div className="flex flex-col md:flex-row">
                {/* Event Image Banner */}
                <div className="md:w-72 h-48 md:h-auto relative bg-slate-900 shrink-0">
                  <img
                    src={event.image_url || '/images/cover.jpg'}
                    alt={event.title}
                    className="w-full h-full object-cover"
                    onError={e => { e.currentTarget.src = '/images/cover.jpg'; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-black/80 md:from-transparent to-transparent" />
                  <div className="absolute top-3 left-3">
                    {getStatusBadge(event.status)}
                  </div>
                </div>

                {/* Event Details */}
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-orange-400 font-semibold uppercase tracking-wider">
                        {event.category || 'General Fest Event'}
                      </span>
                      <div className="flex items-center gap-3 text-xs font-mono text-cyan-300">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                          {event.date}
                        </span>
                        {event.time && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-cyan-400" />
                            {event.time}
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-bold text-white font-heading">
                      {event.title}
                    </h2>

                    <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                      {event.description}
                    </p>

                    <div className="flex items-center gap-2 pt-1 text-xs text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-amber-400" />
                      <span>{event.venue || 'Main IIIT Allahabad Campus'}</span>
                    </div>
                  </div>

                  {/* Associated Schedules Sub-Section */}
                  {Array.isArray(event.schedules) && event.schedules.length > 0 && (
                    <div className="pt-4 border-t border-slate-800/80 space-y-2">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" /> Associated Activity Schedules ({event.schedules.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {event.schedules.map(sch => (
                          <div
                            key={sch.id}
                            className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between font-mono text-[10px]">
                              <span className="text-amber-300 font-bold">{sch.event_date}</span>
                              <span className="text-cyan-400">{sch.start_time}{sch.end_time ? ` - ${sch.end_time}` : ''}</span>
                            </div>
                            <div className="font-semibold text-white truncate">{sch.title}</div>
                            <div className="text-[11px] text-slate-400 flex items-center justify-between">
                              <span className="truncate">{sch.venue}</span>
                              <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[9px] text-slate-300">{sch.sport_category}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
