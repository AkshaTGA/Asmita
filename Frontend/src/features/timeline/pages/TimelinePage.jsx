import React, { useEffect, useState } from 'react';
import { timelineService } from '../services/timeline.service';
import { Clock, Calendar, MapPin, Tag, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function TimelinePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await timelineService.getAll();
        if (res?.data) {
          setEvents(res.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading festival timeline...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading flex items-center gap-3">
          <Clock className="w-8 h-8 text-amber-400" />
          Asmita 2026 Event Timeline
        </h1>
        <p className="text-slate-400 text-sm max-w-2xl">
          Chronological schedule of championship clashes, opening ceremonies, torch rallies, and awards night.
        </p>
      </div>

      <div className="p-3.5 rounded-sm bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2.5 shadow-sm max-w-2xl">
        <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-400" />
        <span>
          <strong>DEMO SCHEDULE NOTICE:</strong> Timings and events shown are simulated sample schedule records.
        </span>
      </div>

      {/* Vertical Timeline */}
      <div className="relative border-l-2 border-slate-800 ml-4 sm:ml-8 space-y-8 py-4">
        {events.map((event, idx) => (
          <div key={event.id} className="relative pl-6 sm:pl-8 group">
            {/* Timeline node */}
            <div className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 transition ${
              event.status === 'IN_PROGRESS'
                ? 'bg-amber-500 border-amber-300 animate-pulse'
                : event.status === 'COMPLETED'
                ? 'bg-slate-700 border-emerald-500'
                : 'bg-slate-900 border-slate-600'
            }`} />

            <div className="p-6 rounded-sm bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 transition shadow-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  event.status === 'IN_PROGRESS'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : event.status === 'COMPLETED'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-300'
                }`}>
                  {event.status}
                </span>

                <div className="text-xs font-mono text-amber-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{new Date(event.start_time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                </div>
              </div>

              <h3 className="text-xl font-bold text-white font-heading group-hover:text-amber-400 transition">
                {event.title}
              </h3>

              <p className="text-xs text-slate-300 leading-relaxed">
                {event.description}
              </p>

              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>Venue: {event.venue_name || 'Campus Wide'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-sky-400" />
                  <span>Category: {event.event_category}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
