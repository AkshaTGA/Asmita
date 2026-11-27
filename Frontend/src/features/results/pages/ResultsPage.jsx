import React, { useEffect, useState } from 'react';
import { resultsService } from '../services/results.service';
import { sportsService } from '../../sports/services/sports.service';
import { CheckCircle2, Clock, Search, Filter, ShieldCheck, AlertCircle, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ResultsPage() {
  const [results, setResults] = useState([]);
  const [sports, setSports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [approvalFilter, setApprovalFilter] = useState('ALL'); // ALL, APPROVED, PENDING
  const [sportFilter, setSportFilter] = useState('ALL');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [rRes, sRes] = await Promise.allSettled([
          resultsService.getAll(),
          sportsService.getAll()
        ]);
        if (rRes.status === 'fulfilled' && rRes.value?.data) setResults(rRes.value.data);
        if (sRes.status === 'fulfilled' && sRes.value?.data) setSports(sRes.value.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filtered = results.filter((r) => {
    const q = (search || '').toLowerCase();
    const matchSearch =
      (r.team_a_name || '').toLowerCase().includes(q) ||
      (r.team_b_name || '').toLowerCase().includes(q) ||
      (r.sport_name || '').toLowerCase().includes(q);
    const matchApproval = approvalFilter === 'ALL' || r.approval_status === approvalFilter;
    const matchSport = sportFilter === 'ALL' || String(r.sport_id) === String(sportFilter);
    return matchSearch && matchApproval && matchSport;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading verified tournament results...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-heading flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-amber-400" />
          Official Match Results
        </h1>
        <p className="text-slate-400 text-sm max-w-2xl">
          Completed championship matches submitted by scorekeepers and validated by the result approval committee.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search teams or sport results..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <select
          value={approvalFilter}
          onChange={(e) => setApprovalFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
        >
          <option value="ALL">All Statuses</option>
          <option value="APPROVED">Approved & Ratified</option>
          <option value="PENDING">Pending Committee Signoff</option>
          <option value="REJECTED">Rejected / Corrections</option>
        </select>

        <select
          value={sportFilter}
          onChange={(e) => setSportFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
        >
          <option value="ALL">All Sports</option>
          {sports.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <span className="text-xs text-slate-400 font-mono ml-auto">
          {filtered.length} results
        </span>
      </div>

      {/* Results List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs bg-slate-950/60 rounded-3xl border border-slate-800">
            No match results matching current filters.
          </div>
        ) : (
          filtered.map((r) => (
            <div
              key={r.id}
              className={`p-6 rounded-3xl bg-slate-950/80 border ${
                r.approval_status === 'APPROVED'
                  ? 'border-emerald-500/30'
                  : r.approval_status === 'PENDING'
                  ? 'border-amber-500/40'
                  : 'border-red-500/40'
              } shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6`}
            >
              <div className="space-y-1.5 min-w-[200px]">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      r.approval_status === 'APPROVED'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : r.approval_status === 'PENDING'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-red-500/20 text-red-300 border border-red-500/30'
                    }`}
                  >
                    {r.approval_status === 'APPROVED' ? '✓ Officially Approved' : 'Awaiting Approval'}
                  </span>
                  <span className="font-semibold text-white text-xs">{r.sport_name}</span>
                </div>
                <div className="text-xs text-slate-400 font-mono">
                  Round: {r.round_name} • Submitted: {new Date(r.submitted_at).toLocaleDateString()}
                </div>
                {r.remarks && (
                  <p className="text-[11px] text-slate-400 italic">“{r.remarks}”</p>
                )}
              </div>

              {/* Score comparison */}
              <div className="flex-1 flex items-center justify-center gap-6">
                <div className="flex-1 text-right">
                  <p className="font-bold text-white text-base md:text-lg">{r.team_a_name}</p>
                  <p className="text-xs text-slate-400">{r.team_a_code}</p>
                </div>

                <div className="px-6 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-center font-mono font-black text-2xl text-amber-400 min-w-[130px]">
                  {r.final_score_a} - {r.final_score_b}
                </div>

                <div className="flex-1 text-left">
                  <p className="font-bold text-white text-base md:text-lg">{r.team_b_name}</p>
                  <p className="text-xs text-slate-400">{r.team_b_code}</p>
                </div>
              </div>

              {/* Winner badge & match details link */}
              <div className="flex flex-col md:items-end justify-between gap-2 min-w-[180px]">
                <div className="text-xs font-semibold">
                  {r.is_draw ? (
                    <span className="text-amber-400">Result: Draw</span>
                  ) : (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5" />
                      Winner: {r.winner_team_name}
                    </span>
                  )}
                </div>

                <Link
                  to={`/matches/${r.match_id}`}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition"
                >
                  View Match Record →
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
