import TeamLogo from '../../../components/common/TeamLogo';
import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { matchesService } from '../services/matches.service';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  Radio,
  Trophy,
  Shield,
  Activity,
  CheckCircle2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

export default function MatchDetailPage() {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isFetchingRef = useRef(false);

  const fetchMatch = async (isManual = false) => {
    if (isFetchingRef.current) return;
    try {
      isFetchingRef.current = true;
      if (isManual) setRefreshing(true);
      const res = await matchesService.getById(id);
      if (res?.data) {
        setMatch(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMatch();

    // Auto-polling every 10 seconds via HTTP (no WebSockets)
    const interval = setInterval(() => {
      fetchMatch(false);
    }, 10000);

    return () => clearInterval(interval);
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading live match details...</p>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-2xl font-bold text-white">Match Not Found</h2>
        <Link to="/fixtures" className="text-amber-400 hover:underline text-sm font-semibold">
          ← Back to the schedule
        </Link>
      </div>
    );
  }

  const details = match.score_details || {};
  const entries = Array.isArray(match.entries) && match.entries.length
    ? match.entries
    : (Array.isArray(details.entries) ? details.entries : []);
  const isMulti = !match.team_a_id && !match.team_b_id && entries.length >= 2;
  const orderedEntries = isMulti
    ? [...entries].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || (a.lane ?? 0) - (b.lane ?? 0))
    : [];

  return (
    <div className="space-y-8 pb-12">
      <Link
        to="/fixtures"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to the schedule
      </Link>

      {/* Main Match Header & Scoreboard */}
      <div className={`rounded-3xl bg-slate-950 border ${
        match.status === 'LIVE' ? 'border-red-500/50 shadow-2xl shadow-red-500/10' : 'border-slate-800'
      } p-6 sm:p-10 relative overflow-hidden space-y-8`}>
        {/* Match Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full font-bold uppercase text-xs flex items-center gap-1.5 ${
              match.status === 'LIVE'
                ? 'bg-red-500 text-white animate-pulse'
                : match.status === 'COMPLETED'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-slate-800 text-slate-300'
            }`}>
              {match.status === 'LIVE' && <span className="w-2 h-2 rounded-full bg-white animate-ping" />}
              {match.status}
            </span>
            <span className="font-semibold text-white">{match.sport_name}</span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400">{match.round_name}</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400 font-mono">
            <div className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>{new Date(match.scheduled_start).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-sky-400" />
              <span>{new Date(match.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>
        </div>

        {/* Big Athletic Scoreboard */}
        {isMulti ? (
          <div className="space-y-4 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-white font-heading">
                {match.round_name || match.sport_name} — {entries.length} Competitors
              </h2>
              {match.status === 'LIVE' && (
                <div className="flex items-center gap-2">
                  <p className="text-xs font-semibold text-red-400 animate-pulse flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" />
                    Live Auto-Sync Active
                  </p>
                  <button
                    onClick={() => fetchMatch(true)}
                    disabled={refreshing}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                    title="Manual refresh"
                  >
                    <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              )}
              {match.status === 'COMPLETED' && (
                <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Official Final Results
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {orderedEntries.map((entry, idx) => (
                <div
                  key={`${entry.lane || idx}-${entry.name}`}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                    entry.rank === 1 && match.status === 'COMPLETED'
                      ? 'bg-amber-500/10 border-amber-500/40'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {entry.rank ? `#${entry.rank} ` : `Lane ${entry.lane || idx + 1} · `}{entry.name}
                    </p>
                    {entry.college && (
                      <p className="text-xs text-slate-400 truncate">{entry.college}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    {entry.score && (
                      <p className="font-mono font-bold text-amber-400 text-sm">{entry.score}</p>
                    )}
                    {entry.medal && (
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">{entry.medal}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6 py-4">
          {/* Team A */}
          <div className="text-center md:text-left space-y-2">
            <TeamLogo src={match.team_a_logo} alt={match.team_a_name} />
            <h2 className="text-2xl sm:text-3xl font-black text-white font-heading">
              {match.team_a_name}
            </h2>
            <p className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              {match.team_a_code}
            </p>
          </div>

          {/* Central Score */}
          <div className="text-center space-y-2">
            <div className="inline-block px-8 py-4 rounded-3xl bg-slate-900 border border-slate-700/80 shadow-2xl">
              <div className="font-mono text-4xl sm:text-6xl font-black text-amber-400 tracking-tight">
                {match.status === 'UPCOMING' ? 'VS' : `${match.current_score_a} - ${match.current_score_b}`}
              </div>
            </div>
            {match.status === 'LIVE' && (
              <div className="flex items-center justify-center gap-2">
                <p className="text-xs font-semibold text-red-400 animate-pulse flex items-center justify-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  Live Auto-Sync Active (HTTP Polling)
                </p>
                <button
                  onClick={() => fetchMatch(true)}
                  disabled={refreshing}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                  title="Manual refresh"
                >
                  <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            )}
            {match.status === 'COMPLETED' && (
              <p className="text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Official Final Score
              </p>
            )}
          </div>

          {/* Team B */}
          <div className="text-center md:text-right space-y-2">
            <TeamLogo src={match.team_b_logo} alt={match.team_b_name} />
            <h2 className="text-2xl sm:text-3xl font-black text-white font-heading">
              {match.team_b_name}
            </h2>
            <p className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              {match.team_b_code}
            </p>
          </div>
        </div>
        )}

        {/* Venue link & timestamp */}
        <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            <span>Venue: <strong className="text-white">{match.venue_name}</strong></span>
            <Link to="/map" className="text-sky-400 hover:underline font-semibold ml-2">
              View on Demo Map →
            </Link>
          </div>

          <div className="text-[11px] text-slate-500 font-mono">
            Last updated: {match.last_score_update ? new Date(match.last_score_update).toLocaleTimeString() : 'N/A'}
          </div>
        </div>
      </div>

      {/* Sport Specific Score Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-slate-950 border border-slate-800 space-y-4">
          <h3 className="font-bold text-lg text-white font-heading">
            Sport Score Details ({match.sport_name})
          </h3>

          {/* Basketball breakdown */}
          {details.quarter && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Active Period:</span>
                <span className="font-bold text-amber-400">{details.quarter} ({details.timeRemaining || '00:00'})</span>
              </div>
              {details.quarterScores && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <span className="text-slate-400 font-semibold block">Quarter Split:</span>
                  <div className="grid grid-cols-4 gap-2 text-center font-mono">
                    {Object.entries(details.quarterScores).map(([q, s]) => (
                      <div key={q} className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                        <div className="text-[10px] text-slate-500">{q}</div>
                        <div className="font-bold text-white text-xs">{s}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Football breakdown */}
          {details.half && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Match Clock:</span>
                <span className="font-bold text-amber-400">{details.half} • {details.minute}</span>
              </div>
              {details.scorers && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-400 font-semibold block">Goal Scorers:</span>
                  <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                    {details.scorers.map((scorer, i) => (
                      <li key={i}>{scorer}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Badminton sets */}
          {details.sets && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
              <span className="text-slate-400 font-semibold block">Set Breakdown:</span>
              <div className="flex gap-2">
                {details.sets.map((setScore, i) => (
                  <span key={i} className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 font-mono font-bold text-amber-400">
                    Set {i + 1}: {setScore}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Swimming timings */}
          {details.event && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
              <div className="text-slate-400 font-semibold">Event: {details.event}</div>
              <div className="text-slate-300">Gold: {details.gold}</div>
              <div className="text-slate-300">Silver: {details.silver}</div>
            </div>
          )}

          {/* Multi-entry competitor table */}
          {isMulti && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Lane</th>
                    <th className="py-2 pr-3">Athlete</th>
                    <th className="py-2 pr-3">College</th>
                    <th className="py-2 pr-3">Result</th>
                    <th className="py-2 text-right">Rank / Medal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {orderedEntries.map((entry, idx) => (
                    <tr key={`${entry.lane || idx}-${entry.name}`}>
                      <td className="py-2 pr-3 font-mono text-slate-400">{entry.lane || idx + 1}</td>
                      <td className="py-2 pr-3 font-semibold text-white">{entry.name}</td>
                      <td className="py-2 pr-3 text-slate-400">{entry.college || '—'}</td>
                      <td className="py-2 pr-3 font-mono text-amber-400">{entry.score || '—'}</td>
                      <td className="py-2 text-right font-mono">
                        {entry.rank ? `#${entry.rank}` : '—'}
                        {entry.medal ? ` (${entry.medal.toUpperCase()})` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!isMulti && !details.quarter && !details.half && !details.sets && !details.event && (
            <div className="p-6 text-center text-slate-500 text-xs">
              Standard scoring active. No additional sub-period details reported.
            </div>
          )}
        </div>

        {/* Leaderboard Impact preview */}
        <div className="p-6 rounded-3xl bg-slate-950 border border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="font-bold text-lg text-white font-heading flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              Tournament Leaderboard Stakes
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Wins award official tournament points governed by active tournament rules. Approved final results recalculate rankings automatically.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Winner Award:</span>
              <span className="font-bold text-emerald-400">+3 Tournament Points</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Draw Award:</span>
              <span className="font-bold text-amber-400">+1 Point Each</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Result Signoff:</span>
              <span className="text-slate-300 font-mono">Result Committee Required</span>
            </div>
          </div>

          <Link
            to="/leaderboard"
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-xs text-center text-white transition"
          >
            Check Complete Championship Leaderboard →
          </Link>
        </div>
      </div>
    </div>
  );
}
