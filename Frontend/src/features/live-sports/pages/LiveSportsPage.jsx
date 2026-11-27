import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { liveSportsService } from '../services/live-sports.service';
import { sportsService } from '../../sports/services/sports.service';
import {
  Radio,
  Clock,
  ChevronRight,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

export default function LiveSportsPage() {
  const [liveMatches, setLiveMatches] = useState([]);
  const [sports, setSports] = useState([]);
  const [selectedSport, setSelectedSport] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  const isFetchingRef = useRef(false);

  const fetchLiveMatches = async (isManual = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (isManual) setRefreshing(true);

    try {
      const sportParam = selectedSport === 'ALL' ? undefined : selectedSport;
      const [lRes, sRes] = await Promise.allSettled([
        liveSportsService.getLiveMatches({ sportId: sportParam }),
        sportsService.getAll()
      ]);

      if (lRes.status === 'fulfilled' && lRes.value?.data) {
        setLiveMatches(lRes.value.data);
      }
      if (sRes.status === 'fulfilled' && sRes.value?.data) {
        setSports(sRes.value.data);
      }
      setLastRefreshed(new Date());
    } catch (e) {
      console.error(e);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLiveMatches();
    const interval = setInterval(() => {
      fetchLiveMatches(false);
    }, 15000);
    return () => clearInterval(interval);
  }, [selectedSport]);

  return (
    <div className="space-y-8 pb-16 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold text-[var(--fire)] uppercase tracking-widest font-mono">
            <span className="w-2 h-2 rounded-full bg-[var(--fire)] animate-pulse" />
            LIVE COURTS &amp; FIELDS TICKER
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-[var(--text)] font-display uppercase leading-tight">
            Live Matches
          </h1>
          <p className="text-[var(--muted)] text-sm max-w-xl leading-relaxed">
            Real-time score updates, match quarters, and court momentum straight from authorized tournament scorekeepers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-[var(--muted)] font-mono">
            Updated {lastRefreshed.toLocaleTimeString()}
          </span>
          <button
            onClick={() => fetchLiveMatches(true)}
            disabled={refreshing}
            className="px-3.5 py-1.5 rounded-sm border border-[var(--line-strong)] text-[var(--text)] text-xs font-medium hover:bg-[var(--surface-2)] flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Sport Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[var(--line)]">
        <button
          onClick={() => setSelectedSport('ALL')}
          className={`px-3 py-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider transition ${
            selectedSport === 'ALL'
              ? 'bg-[var(--ember)] text-white'
              : 'bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)] border border-[var(--line)]'
          }`}
        >
          All Sports
        </button>
        {sports.map((sp) => (
          <button
            key={sp.id}
            onClick={() => setSelectedSport(sp.id)}
            className={`px-3 py-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition ${
              selectedSport === sp.id
                ? 'bg-[var(--ember)] text-white'
                : 'bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)] border border-[var(--line)]'
            }`}
          >
            {sp.name}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-3">
          <div className="w-8 h-8 border-2 border-[var(--ember)] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-[var(--muted)]">Checking arena courts...</p>
        </div>
      ) : liveMatches.length === 0 ? (
        <div className="text-center py-20 bg-[var(--surface)] border border-[var(--line)] rounded-sm space-y-4">
          <AlertCircle className="w-10 h-10 text-[var(--muted)] mx-auto opacity-60" />
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-[var(--text)] font-display uppercase">
              No Matches Live Right Now
            </h3>
            <p className="text-xs text-[var(--muted)] max-w-md mx-auto">
              There are currently no scheduled matches actively in progress. Check the fixtures calendar for upcoming match timings.
            </p>
          </div>
          <Link
            to="/fixtures"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-sm bg-[var(--ember)] hover:bg-[var(--ember-strong)] text-white text-xs font-semibold uppercase tracking-wider transition"
          >
            Browse Upcoming Fixtures
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {liveMatches.map((match) => (
            <div
              key={match.id}
              className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--line-strong)] rounded-sm p-6 space-y-4 transition flex flex-col justify-between"
              style={{ borderTop: '3px solid var(--fire)' }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--fire)] flex items-center gap-1.5 font-mono uppercase">
                    <Radio className="w-3.5 h-3.5 animate-pulse" /> LIVE NOW
                  </span>
                  <span className="text-[var(--muted)] font-mono">{match.venue_name || 'Main Arena'}</span>
                </div>

                <div className="text-xs text-[var(--muted)] uppercase font-mono tracking-wider border-b border-[var(--line)] pb-2">
                  {match.sport_name || 'Tournament Fixture'}
                </div>

                {/* Teams & Scores */}
                <div className="space-y-3 py-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-base text-[var(--text)]">{match.team_a_name}</h4>
                      <p className="text-[11px] text-[var(--muted)]">{match.team_a_college || 'Contingent A'}</p>
                    </div>
                    <span className="font-display font-black text-3xl text-[var(--text)]">
                      {match.current_score_a ?? 0}
                    </span>
                  </div>

                  <div className="border-t border-[var(--line)] pt-3 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-base text-[var(--text)]">{match.team_b_name}</h4>
                      <p className="text-[11px] text-[var(--muted)]">{match.team_b_college || 'Contingent B'}</p>
                    </div>
                    <span className="font-display font-black text-3xl text-[var(--text)]">
                      {match.current_score_b ?? 0}
                    </span>
                  </div>
                </div>
              </div>

              <Link
                to={`/matches/${match.id}`}
                className="w-full mt-2 py-2.5 rounded-sm bg-[var(--surface-2)] hover:bg-[var(--line)] text-[var(--text)] border border-[var(--line-strong)] text-xs font-semibold uppercase tracking-wider text-center transition flex items-center justify-center gap-1.5"
              >
                Match Scoreboard &amp; Timeline <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
