import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { teamsService } from '../services/teams.service';
import { Users, Search, ChevronRight } from 'lucide-react';

export default function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const res = await teamsService.getAll();
        if (res?.data) {
          setTeams(res.data);
        }
      } catch (err) {
        console.error('Failed to load teams:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTeams();
  }, []);

  const filteredTeams = (Array.isArray(teams) ? teams : []).filter((t) => {
    if (!t) return false;
    const q = (search || '').toLowerCase();
    return (
      (t.name || '').toLowerCase().includes(q) ||
      (t.college_name || '').toLowerCase().includes(q) ||
      (t.sport_name || '').toLowerCase().includes(q) ||
      (t.short_code || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8 pb-16 font-sans">
      {/* Header */}
      <div className="space-y-2 border-b border-[var(--line)] pb-6">
        <div className="text-[11px] font-bold text-[var(--ember)] uppercase tracking-widest font-mono">
          COLLEGIATE DELEGATIONS &amp; SQUADS
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-[var(--text)] font-display uppercase leading-tight">
          Participating Teams
        </h1>
        <p className="text-[var(--muted)] text-sm max-w-2xl leading-relaxed">
          Explore athlete squads, registered institutional delegations, and competitive teams contending for the Asmita 2026 Championship Shield.
        </p>
      </div>

      {/* Search Input */}
      <div className="bg-[var(--surface)] border border-[var(--line)] p-3 rounded-sm flex items-center gap-3">
        <Search className="w-4 h-4 text-[var(--muted)] shrink-0 ml-2" />
        <input
          type="text"
          placeholder="Filter squads by university, college name, or team name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full py-1 bg-transparent text-xs text-[var(--text)] placeholder-[var(--muted)] focus:outline-none"
        />
      </div>

      {/* Teams Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-3">
          <div className="w-8 h-8 border-2 border-[var(--ember)] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-[var(--muted)]">Loading contingent rosters...</p>
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="text-center py-20 bg-[var(--surface)] border border-[var(--line)] rounded-sm space-y-2">
          <h3 className="text-lg font-bold text-[var(--text)] font-display uppercase">
            No Teams Found
          </h3>
          <p className="text-xs text-[var(--muted)]">
            Try searching for a different college or delegation name.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeams.map((team) => (
            <div
              key={team.id}
              className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--line-strong)] rounded-sm p-6 space-y-4 transition flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase font-mono tracking-wider px-2 py-0.5 rounded-sm bg-[var(--surface-2)] text-[var(--ember)] border border-[var(--line)]">
                    {team.sport_name || 'Sport Category'}
                  </span>
                  <span className="text-xs text-[var(--muted)] font-mono">
                    Code: {team.short_code || (typeof team.id === 'string' ? team.id.slice(0, 6) : team.id ? `SQD-${team.id}` : 'SQD')}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="font-bold text-xl text-[var(--text)] leading-snug">
                    {team.name}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    {team.college_name || 'Affiliated Institution'}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--line)] text-xs text-[var(--muted)] space-y-1">
                  {team.coach_name && (
                    <div className="flex items-center justify-between">
                      <span>Coach / Lead:</span>
                      <span className="text-[var(--text)] font-medium">{team.coach_name}</span>
                    </div>
                  )}
                  {team.captain_name && (
                    <div className="flex items-center justify-between">
                      <span>Squad Captain:</span>
                      <span className="text-[var(--text)] font-medium">{team.captain_name}</span>
                    </div>
                  )}
                </div>
              </div>

              <Link
                to={`/teams/${team.id}`}
                className="w-full mt-2 py-2.5 rounded-sm bg-[var(--surface-2)] hover:bg-[var(--line)] text-[var(--text)] border border-[var(--line-strong)] text-xs font-semibold uppercase tracking-wider text-center transition flex items-center justify-center gap-1.5"
              >
                Squad Roster &amp; History <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
