import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { sportsService } from '../services/sports.service';
import { Flame, Shield, Waves, Wind, Sparkles, ArrowRight, Search, Users } from 'lucide-react';

export default function SportsPage() {
  const [sports, setSports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [elementFilter, setElementFilter] = useState('ALL');

  useEffect(() => {
    const fetchSports = async () => {
      try {
        const res = await sportsService.getAll();
        if (res?.data) {
          setSports(res.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchSports();
  }, []);

  const elementThemeStyles = {
    fire: { border: 'border-orange-500/40', badge: 'bg-orange-500/20 text-orange-400 border-orange-500/30', icon: Flame },
    earth: { border: 'border-emerald-500/40', badge: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', icon: Shield },
    water: { border: 'border-cyan-500/40', badge: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30', icon: Waves },
    air: { border: 'border-sky-400/40', badge: 'bg-sky-400/20 text-sky-300 border-sky-400/30', icon: Wind },
    ether: { border: 'border-indigo-500/40', badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30', icon: Sparkles },
  };

  const filtered = sports.filter((s) => {
    if (s.is_published === false) return false;
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.description && s.description.toLowerCase().includes(search.toLowerCase()));
    const matchElement = elementFilter === 'ALL' || s.element === elementFilter;
    return matchSearch && matchElement;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading sports...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading">
          Asmita 2026 Sports Disciplines
        </h1>
        <p className="text-slate-400 text-sm max-w-2xl">
          15 official sports disciplines at Asmita 2026. Explore rules, participating colleges, match fixtures, and championship leaderboards.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search sports by title or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

      </div>

      {/* Sports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((sport) => {
          const theme = elementThemeStyles[sport.element] || elementThemeStyles.ether;
          const Icon = theme.icon;

          return (
            <div
              key={sport.id}
              className={`rounded-3xl bg-slate-950/80 border ${theme.border} overflow-hidden shadow-xl flex flex-col justify-between group hover:border-amber-500/50 transition`}
            >
              <div className="relative h-48 overflow-hidden bg-slate-900">
                <img
                  src={sport.image_url || 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80'}
                  alt={sport.name}
                  className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
              </div>

              <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-white font-heading group-hover:text-amber-400 transition">
                    {sport.name}
                  </h3>
                  <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                    {sport.description}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-800 text-xs text-slate-400">
                  <div className="flex items-center justify-between">
                    <span>Rules:</span>
                    <span className="text-slate-200 truncate max-w-[180px]">{sport.rules_summary || 'Standard Tournament Rules'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Team Roster Size:</span>
                    <span className="text-slate-200">{sport.min_players_per_team} - {sport.max_players_per_team} Athletes</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Scoring Metric:</span>
                    <span className="text-amber-400 font-semibold uppercase font-mono">{sport.scoring_type}</span>
                  </div>
                </div>

                <Link
                  to={`/sports/${sport.id}`}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl font-bold text-xs text-slate-950 bg-amber-500 hover:bg-amber-400 text-center transition flex items-center justify-center gap-2 shadow-md shadow-amber-500/10"
                >
                  View Sport Hub & Fixtures
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
