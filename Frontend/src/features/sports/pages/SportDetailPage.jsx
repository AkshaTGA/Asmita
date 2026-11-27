import TeamLogo from '../../../components/common/TeamLogo';
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { sportsService } from '../services/sports.service';
import { teamsService } from '../../teams/services/teams.service';
import { matchesService } from '../../matches/services/matches.service';
import { leaderboardService } from '../../leaderboard/services/leaderboard.service';
import Bracket from '../../matches/components/Bracket';
import { SPORTS_FALLBACK, slug } from '../../home/data/homeContent';

// Card copy without the old element wording ("…under the Fire banner").
const CLEAN_COPY = Object.fromEntries(SPORTS_FALLBACK.map((s) => [slug(s.name), s.description]));
import {
  Flame,
  Shield,
  Waves,
  Wind,
  Sparkles,
  Calendar,
  Trophy,
  Users,
  ArrowLeft,
  ChevronRight,
  Clock,
  Radio
} from 'lucide-react';

export default function SportDetailPage() {
  const { id } = useParams();
  // Show the page at once from the built-in sport list; live data replaces it.
  const builtIn = SPORTS_FALLBACK.find((x) => String(x.id) === String(id)) || null;
  const [sport, setSport] = useState(builtIn);
  const [status, setStatus] = useState('loading'); // loading | ready | slow
  const [attempt, setAttempt] = useState(0);
  const [teams, setTeams] = useState([]);
  const [matches, setMatches] = useState([]);
  const [standings, setStandings] = useState([]);

  useEffect(() => {
    setSport(builtIn);
    let alive = true;
    const fetchData = async () => {
      setStatus('loading');
      try {
        const [sRes, tRes, mRes, lbRes] = await Promise.allSettled([
          sportsService.getById(id),
          teamsService.getAll({ sportId: id }),
          matchesService.getAll({ sportId: id }),
          leaderboardService.getBySport(id),
        ]);

        if (!alive) return;
        if (sRes.status === 'fulfilled' && sRes.value?.data) setSport(sRes.value.data);
        // every request failed or timed out → backend asleep/unreachable
        const allFailed = [sRes, tRes, mRes, lbRes].every((r) => r.status === 'rejected');
        setStatus(allFailed ? 'slow' : 'ready');
        if (tRes.status === 'fulfilled' && tRes.value?.data) setTeams(tRes.value.data);
        if (mRes.status === 'fulfilled' && mRes.value?.data) setMatches(mRes.value.data);
        if (lbRes.status === 'fulfilled' && lbRes.value?.data?.standings) setStandings(lbRes.value.data.standings);
      } catch (e) {
        console.error(e);
        if (alive) setStatus('slow');
      }
    };

    fetchData();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, attempt]);

  if (status === 'loading' && !sport) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading sport details...</p>
      </div>
    );
  }

  if (!sport) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-2xl font-bold text-white">Sport Not Found</h2>
        <Link to="/fixtures" className="text-amber-400 hover:underline text-sm font-semibold">
          ← Back to the schedule
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <Link
        to="/fixtures"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to the schedule
      </Link>

      {status !== 'ready' && (
        <div className="ax-net" role="status" aria-live="polite">
          {status === 'loading' ? (
            <>
              <span className="ax-net__dot" aria-hidden="true" /> Loading the latest fixtures and scores…
            </>
          ) : (
            <>
              Scores are taking a while to load.
              <button type="button" className="ax-net__retry" onClick={() => setAttempt((n) => n + 1)}>
                Retry
              </button>
            </>
          )}
        </div>
      )}

      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 p-8 sm:p-10 shadow-2xl">
        <div className="relative z-10 max-w-3xl space-y-4">
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30">
            ASMITA 2026 · Fixtures
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-white font-heading">
            {sport.name}
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            {CLEAN_COPY[slug(sport.name)] || sport.description}
          </p>

          <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-400">
            <div className="bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
              Scoring: <span className="font-bold text-amber-400 uppercase">{sport.scoring_type || '—'}</span>
            </div>
            <div className="bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
              Participating Teams: <span className="font-bold text-white">{teams.length}</span>
            </div>
            <div className="bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
              Roster: <span className="font-bold text-white">{sport.min_players_per_team ? `${sport.min_players_per_team} - ${sport.max_players_per_team} players` : '—'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Fixtures — the bracket, then every match */}
      <section className="space-y-4" aria-label="Fixtures">
        <div className="flex items-end justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div>
            <div className="text-[11px] font-bold text-[var(--ember)] uppercase tracking-widest font-mono">{sport.name} · Knockout draw</div>
            <h2 className="text-2xl sm:text-3xl text-[var(--text)] uppercase">Fixtures</h2>
          </div>
        </div>
        <div className="space-y-4">
          <Bracket matches={matches} />
          {matches.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs bg-slate-950/60 rounded-2xl border border-slate-800">
              No fixtures scheduled yet for {sport.name}.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matches.map((m) => (
                <div
                  key={m.id}
                  className={`p-5 rounded-2xl bg-slate-950/70 border ${
                    m.status === 'LIVE' ? 'border-red-500/40 bg-red-950/10' : 'border-slate-800'
                  } space-y-3`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                      m.status === 'LIVE'
                        ? 'bg-red-500 text-white animate-pulse'
                        : m.status === 'COMPLETED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-300'
                    }`}>
                      {m.status}
                    </span>
                    <span className="text-slate-400">{m.venue_name}</span>
                  </div>

                  <div className="flex items-center justify-between py-1">
                    <div className="flex-1">
                      <p className="font-bold text-white text-base">{m.team_a_name}</p>
                      <p className="text-xs text-slate-400">{m.team_a_code}</p>
                    </div>

                    <div className="px-4 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-center font-mono font-bold text-amber-400 text-lg">
                      {m.status === 'UPCOMING' ? 'VS' : `${m.current_score_a} - ${m.current_score_b}`}
                    </div>

                    <div className="flex-1 text-right">
                      <p className="font-bold text-white text-base">{m.team_b_name}</p>
                      <p className="text-xs text-slate-400">{m.team_b_code}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>{new Date(m.scheduled_start).toLocaleString()}</span>
                    <Link
                      to={`/matches/${m.id}`}
                      className="text-amber-400 hover:underline font-semibold flex items-center gap-1"
                    >
                      Match Center <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. This sport's leaderboard */}
      <section className="space-y-4" aria-label="Leaderboard">
        <div className="flex items-end justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div>
            <div className="text-[11px] font-bold text-[var(--ember)] uppercase tracking-widest font-mono">{sport.name} only</div>
            <h2 className="text-2xl sm:text-3xl text-[var(--text)] uppercase">Leaderboard</h2>
          </div>
        </div>
      {standings.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs bg-slate-950/60 rounded-2xl border border-slate-800">
          Standings for {sport.name} appear here once results are approved.
        </div>
      ) : (
        <div className="bg-slate-950/80 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900 text-slate-400 uppercase text-[11px] font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">Rank</th>
                  <th className="py-3.5 px-4">Team</th>
                  <th className="py-3.5 px-4">College</th>
                  <th className="py-3.5 px-4 text-center">Played</th>
                  <th className="py-3.5 px-4 text-center">W</th>
                  <th className="py-3.5 px-4 text-center">L</th>
                  <th className="py-3.5 px-4 text-center">D</th>
                  <th className="py-3.5 px-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {standings.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-900/40 transition">
                    <td className="py-3.5 px-4 font-bold text-amber-400">#{t.rank}</td>
                    <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                      <TeamLogo src={t.logo_url} alt={t.name} className="w-5 h-5" />
                      <Link to={`/teams/${t.id}`} className="hover:underline">
                        {t.name}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">{t.college_name}</td>
                    <td className="py-3.5 px-4 text-center font-mono">{t.matches_played || 0}</td>
                    <td className="py-3.5 px-4 text-center text-emerald-400 font-mono font-semibold">{t.wins || 0}</td>
                    <td className="py-3.5 px-4 text-center text-rose-400 font-mono">{t.losses || 0}</td>
                    <td className="py-3.5 px-4 text-center text-slate-400 font-mono">{t.draws || 0}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-amber-400 font-mono text-sm">{t.calculated_points || t.points || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      </section>

      {/* 3. Teams */}
      <section className="space-y-4" aria-label="Teams">
        <div className="flex items-end justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div>
            <div className="text-[11px] font-bold text-[var(--ember)] uppercase tracking-widest font-mono">Contingents</div>
            <h2 className="text-2xl sm:text-3xl text-[var(--text)] uppercase">Teams</h2>
          </div>
        </div>
      {teams.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs bg-slate-950/60 rounded-2xl border border-slate-800">
          Teams for {sport.name} will be listed here.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {teams.map((t) => (
            <Link
              key={t.id}
              to={`/teams/${t.id}`}
              className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-900 transition flex flex-col justify-between group"
            >
              <div className="space-y-2">
                <TeamLogo src={t.logo_url} alt={t.name} className="w-10 h-10" />
                <h4 className="font-bold text-base text-white group-hover:text-amber-400 transition">
                  {t.name}
                </h4>
                <p className="text-xs text-slate-400">{t.college_name}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>Captain: {t.captain_name || 'TBD'}</span>
                <span className="font-mono font-bold text-amber-400">{t.points} pts</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      </section>

      {/* 4. Rules */}
      <section className="space-y-4" aria-label="Rules">
        <div className="flex items-end justify-between gap-3 border-b border-[var(--line)] pb-3">
          <div>
            <div className="text-[11px] font-bold text-[var(--ember)] uppercase tracking-widest font-mono">How it's played</div>
            <h2 className="text-2xl sm:text-3xl text-[var(--text)] uppercase">Rules & format</h2>
          </div>
        </div>
      {true && (
        <div className="p-6 rounded-3xl bg-slate-950 border border-slate-800 space-y-4">
          <h3 className="font-bold text-lg text-white">Tournament Rules & Guidelines</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {sport.rules_summary || 'Standard inter-collegiate sports regulations apply.'}
          </p>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 space-y-2">
            <div className="font-semibold text-white">General Competition Code:</div>
            <ul className="list-disc pl-5 space-y-1">
              <li>Captains must report to the scorekeeper table 15 minutes prior to scheduled start.</li>
              <li>Official timing is governed by the electronic match controllers.</li>
              <li>Protests or appeals must be submitted to the Result Approver within 30 minutes of match completion.</li>
            </ul>
          </div>
        </div>
      )}
      </section>
    </div>
  );
}
