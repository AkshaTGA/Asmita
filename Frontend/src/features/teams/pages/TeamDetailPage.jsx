import TeamLogo from '../../../components/common/TeamLogo';
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { teamsService } from '../services/teams.service';
import { matchesService } from '../../matches/services/matches.service';
import { ArrowLeft, Trophy, Calendar, Users, Shield, Award } from 'lucide-react';

export default function TeamDetailPage() {
  const { id } = useParams();
  const [team, setTeam] = useState(null);
  const [matches, setMatches] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tRes, mRes, pRes] = await Promise.allSettled([
          teamsService.getById(id),
          matchesService.getAll(),
          teamsService.getParticipants(id),
        ]);
        if (tRes.status === 'fulfilled' && tRes.value?.data) setTeam(tRes.value.data);
        if (mRes.status === 'fulfilled' && mRes.value?.data) {
          const teamId = parseInt(id, 10);
          setMatches(mRes.value.data.filter(m => m.team_a_id === teamId || m.team_b_id === teamId));
        }
        if (pRes.status === 'fulfilled') {
          const pData = pRes.value?.data?.data || pRes.value?.data || [];
          setParticipants(Array.isArray(pData) ? pData : []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading team roster and record...</p>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-2xl font-bold text-white">Team Not Found</h2>
        <Link to="/teams" className="text-amber-400 hover:underline text-sm font-semibold">
          ← Back to all teams
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <Link
        to="/teams"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Teams
      </Link>

      {/* Team Header Banner */}
      <div className="rounded-3xl bg-slate-950 border border-slate-800 p-8 sm:p-10 shadow-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <TeamLogo src={team.logo_url} alt={team.name} className="w-20 h-20" />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                {team.short_code}
              </span>
              <span className="text-xs uppercase tracking-wider font-bold text-slate-400">
                {team.sport_name} ({team.sport_element} element)
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white font-heading">
              {team.name}
            </h1>
            <p className="text-sm text-slate-300 font-medium">
              {team.college_name}
            </p>
          </div>
        </div>

        {/* Stats Summary Card */}
        <div className="flex items-center gap-4 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
          <div className="text-center px-3 border-r border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Matches</span>
            <span className="font-mono font-bold text-xl text-white">{team.matches_played || 0}</span>
          </div>
          <div className="text-center px-3 border-r border-slate-800">
            <span className="text-[10px] uppercase font-bold text-emerald-400 block">Wins</span>
            <span className="font-mono font-bold text-xl text-emerald-400">{team.wins || 0}</span>
          </div>
          <div className="text-center px-3 border-r border-slate-800">
            <span className="text-[10px] uppercase font-bold text-rose-400 block">Losses</span>
            <span className="font-mono font-bold text-xl text-rose-400">{team.losses || 0}</span>
          </div>
          <div className="text-center px-3">
            <span className="text-[10px] uppercase font-bold text-amber-400 block">Points</span>
            <span className="font-mono font-extrabold text-2xl text-amber-400">{team.points || 0}</span>
          </div>
        </div>
      </div>

      {/* Leadership & Delegations metadata */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs space-y-1">
          <span className="text-slate-400 text-[11px] block font-semibold">Team Captain:</span>
          <span className="text-base font-bold text-white block">{team.captain_name || 'Assigned by contingent'}</span>
          <span className="text-[11px] text-slate-500 font-mono">Verified Delegated Captain</span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs space-y-1">
          <span className="text-slate-400 text-[11px] block font-semibold">Medal Count:</span>
          <div className="flex items-center gap-3 pt-1 text-sm font-bold">
            <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full" style={{ background: '#C9862F' }} />{team.gold_medals || 0} Gold</span>
            <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full" style={{ background: '#A2A6AF' }} />{team.silver_medals || 0} Silver</span>
            <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full" style={{ background: '#9A6236' }} />{team.bronze_medals || 0} Bronze</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs space-y-1">
          <span className="text-slate-400 text-[11px] block font-semibold">Tournament Sport Hub:</span>
          <Link
            to={`/sports/${team.sport_id}`}
            className="text-amber-400 hover:underline font-bold text-sm block pt-1"
          >
            {team.sport_name} Tournament Details →
          </Link>
        </div>
      </div>

      {/* Official Athlete Squad Roster */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white font-heading flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-400" />
            Registered Athlete Squad ({participants.length})
          </h3>
          <span className="text-xs text-slate-400">Official Roster</span>
        </div>

        {participants.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs bg-slate-950/60 rounded-2xl border border-slate-800">
            No athlete squad members registered yet for this team.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {participants.map((athlete) => (
              <div
                key={athlete.id}
                className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between hover:border-slate-700 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center font-mono font-bold text-amber-400 text-sm">
                    {athlete.jersey_number ? `#${athlete.jersey_number}` : '•'}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white flex items-center gap-1.5">
                      {athlete.name}
                      {athlete.is_captain && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold">
                          CAPTAIN
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-400">{athlete.role_in_team || 'Athlete'}</p>
                  </div>
                </div>
                <div className="text-right">
                  {athlete.student_id && (
                    <span className="text-[11px] font-mono text-slate-400 block">{athlete.student_id}</span>
                  )}
                  {athlete.phone && (
                    <span className="text-[10px] text-slate-500 font-mono block">{athlete.phone}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Team Matches */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-white font-heading flex items-center gap-2">
          <Calendar className="w-5 h-5 text-amber-400" />
          Scheduled Matches & Past Results
        </h3>

        {matches.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs bg-slate-950/60 rounded-2xl border border-slate-800">
            No fixtures recorded yet for this team.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matches.map((m) => (
              <div
                key={m.id}
                className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                    m.status === 'LIVE'
                      ? 'bg-red-500 text-white animate-pulse'
                      : m.status === 'COMPLETED'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-slate-800 text-slate-300'
                  }`}>
                    {m.status}
                  </span>
                  <span className="text-slate-400">{m.venue_name}</span>
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="font-bold text-white">{m.team_a_name}</span>
                  <span className="font-mono font-bold text-amber-400 px-3 py-1 bg-slate-900 rounded-lg">
                    {m.status === 'UPCOMING' ? 'VS' : `${m.current_score_a} - ${m.current_score_b}`}
                  </span>
                  <span className="font-bold text-white">{m.team_b_name}</span>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                  <span>{new Date(m.scheduled_start).toLocaleString()}</span>
                  <Link
                    to={`/matches/${m.id}`}
                    className="text-amber-400 hover:underline font-semibold"
                  >
                    Match Center →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
