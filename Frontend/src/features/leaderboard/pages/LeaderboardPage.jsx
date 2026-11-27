import PageHeader from '../../../components/common/PageHeader';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { leaderboardService } from '../services/leaderboard.service';
import { sportsService } from '../../sports/services/sports.service';
import { RefreshCw, Award, Shield, Star, Users, ChevronLeft, ChevronRight } from 'lucide-react';
import { teamsService } from '../../teams/services/teams.service';
import { useReveal, useParallax } from '../../home/hooks/useScrollFx';

/* Tab accent colours (poster palette) */
const ELEMENT_COLORS = [
  'var(--lb-fire)', 'var(--lb-earth)', 'var(--lb-water)',
  'var(--lb-air)',  'var(--lb-ether)',
];
const MEDAL_COLORS = {
  gold:   'var(--lb-gold)',
  silver: 'var(--lb-silver)',
  bronze: 'var(--lb-bronze)',
};
const RANK_COLORS = ['var(--lb-gold)', 'var(--lb-silver)', 'var(--lb-bronze)'];

/* ── Animated count-up (display only, never mutates data) ── */
function useCountUp(target, duration = 600) {
  const [value, setValue] = useState(0);
  const reduced = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduced.current = mq.matches;
  }, []);
  useEffect(() => {
    if (reduced.current || target === 0) { setValue(target); return; }
    let start = 0;
    const startTime = performance.now();
    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);
  return value;
}

/* ── Small count-up wrapper ── */
function AnimatedScore({ value, className }) {
  const display = useCountUp(value);
  return <span className={className}>{display}</span>;
}

/* ── Medal dot + number ── */
function MedalValue({ count, color }) {
  const isZero = count === 0;
  return (
    <span className={`lb-medal-val${isZero ? ' zero' : ''}`}>
      <span className="lb-medal-dot" style={{ background: color }} />
      {count}
    </span>
  );
}

/* ── College Podium panel ── */
function PodiumPanel({ college, rank }) {
  const medalColor = RANK_COLORS[rank - 1];
  const rankStr = String(rank).padStart(2, '0');
  const collegeName = college.college || college.college_name || 'Independent Contingent';
  const totalScore = college.championship_points ?? college.total_points ?? college.points ?? 0;

  return (
    <div
      className={`lb-podium-panel lb-podium-panel--${rank}`}
      style={{ borderTop: `3px solid ${medalColor}` }}
    >
      <span
        className="lb-podium-rank"
        style={{ WebkitTextStrokeColor: medalColor }}
      >
        {rankStr}
      </span>
      <div className="lb-podium-college">{collegeName}</div>
      <AnimatedScore
        value={totalScore}
        className={`lb-podium-score lb-podium-score--${rank}`}
      />
      <div className="lb-podium-medals">
        <span className="lb-medal-item">
          <span className="lb-medal-dot" style={{ background: MEDAL_COLORS.gold }} />
          {college.gold_medals ?? 0}
        </span>
        <span className="lb-medal-item">
          <span className="lb-medal-dot" style={{ background: MEDAL_COLORS.silver }} />
          {college.silver_medals ?? 0}
        </span>
        <span className="lb-medal-item">
          <span className="lb-medal-dot" style={{ background: MEDAL_COLORS.bronze }} />
          {college.bronze_medals ?? 0}
        </span>
      </div>
    </div>
  );
}

/* ── Participant Podium panel ── */
function ParticipantPodiumPanel({ user, rank }) {
  const medalColor = RANK_COLORS[rank - 1];
  const rankStr = String(user.rank ?? rank).padStart(2, '0');
  const userName = user.name || 'Participant';
  const tierColor = user.tier === 'Gold' ? 'var(--lb-gold)' : user.tier === 'Silver' ? 'var(--lb-silver)' : 'var(--lb-bronze)';

  return (
    <div
      className={`lb-podium-panel lb-podium-panel--${rank}`}
      style={{ borderTop: `3px solid ${medalColor}` }}
    >
      <span
        className="lb-podium-rank"
        style={{ WebkitTextStrokeColor: medalColor }}
      >
        {rankStr}
      </span>
      <div className="lb-podium-college">{userName}</div>
      {user.team_name && <div className="text-xs text-[var(--lb-muted)] mb-1">{user.team_name}</div>}
      <div className="text-[11px] font-mono uppercase tracking-wider font-bold mb-2" style={{ color: tierColor }}>
        {user.tier} Tier
      </div>
      <AnimatedScore
        value={user.points}
        className={`lb-podium-score lb-podium-score--${rank}`}
      />
    </div>
  );
}

export default function LeaderboardPage() {
  /* ── State & data logic connected to PostgreSQL backend ── */
  const [data, setData] = useState(null);
  const [sports, setSports] = useState([]);
  const [viewMode, setViewMode] = useState('colleges'); // 'colleges' | 'teams'
  const [allTeams, setAllTeams] = useState([]);
  const rootRef = useRef(null);
  const tabsRef = useRef(null);
  const slideTabs = (dir) => {
    const el = tabsRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' });
  };

  // Every team (the overall table groups teams by college).
  useEffect(() => {
    teamsService
      .getAll()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res?.data?.data) ? res.data.data : [];
        setAllTeams(list);
      })
      .catch(() => {});
  }, []);
  const [selectedSport, setSelectedSport] = useState('OVERALL'); // OVERALL or sportId
  const [sportStandings, setSportStandings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const isFetchingRef = useRef(false);

  const fetchLeaderboard = async (isManual = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (isManual) setRefreshing(true);

    try {
      const [lbRes, sRes] = await Promise.allSettled([
        leaderboardService.getOverall(),
        sportsService.getAll()
      ]);

      if (lbRes.status === 'fulfilled' && lbRes.value?.data) {
        const payload = lbRes.value.data?.data || lbRes.value.data;
        setData(payload);
        setError('');
        setLastUpdated(new Date());
      } else if (lbRes.status === 'rejected') {
        setError('Failed to fetch latest standings.');
      }

      if (sRes.status === 'fulfilled' && sRes.value?.data) {
        const sList = sRes.value.data?.data || sRes.value.data;
        if (Array.isArray(sList)) {
          setSports(sList);
        }
      }
    } catch (err) {
      console.error('Leaderboard fetch error:', err);
      setError('An error occurred while loading leaderboard.');
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();

    // Background auto-refresh polling every 12 seconds
    const interval = setInterval(() => {
      fetchLeaderboard(false);
    }, 12000);

    return () => clearInterval(interval);
  }, []);

  const handleSportChange = async (sportId) => {
    setSelectedSport(sportId);
    if (sportId === 'OVERALL') {
      setSportStandings(null);
      return;
    }

    setLoading(true);
    try {
      const res = await leaderboardService.getBySport(sportId);
      if (res?.data) {
        setSportStandings(res.data?.data || res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  /* ── Derived presentation helpers ── */
  const rawColleges = data?.collegeChampionship || data?.colleges || [];
  const colleges = rawColleges.map((c) => ({
    ...c,
    college: c.college || c.college_name || 'Independent Contingent',
    championship_points: c.championship_points ?? c.total_points ?? c.points ?? 0,
    gold_medals: c.gold_medals ?? 0,
    silver_medals: c.silver_medals ?? 0,
    bronze_medals: c.bronze_medals ?? 0,
    wins: c.wins ?? 0,
  }));

  // Individual standings: every roster member with their OWN points and server-computed rank
  // (independent of team points).
  const rawUsers = Array.isArray(data?.participants) ? data.participants : [];
  const users = rawUsers
    .filter((u) => u && u.id != null)
    .map((u) => ({
      ...u,
      name: (u.full_name || '').trim() || 'Unnamed participant',
      points: Number(u.points) || 0,
      tier: u.tier || 'Bronze',
      rank: Number(u.rank) || Number.MAX_SAFE_INTEGER,
    }))
    .sort((a, b) => a.rank - b.rank);

  const podium = users.slice(0, 3);

  const activeRules = data?.activeRules || {
    win_points: 3,
    draw_points: 1,
    gold_points: 10,
    silver_points: 7,
    bronze_points: 5,
  };

  // Team standings: server ranking by team points (includes admin-pinned team ranks).
  // Fallback for an older API: rank client-side from the published teams list.
  const rankedTeams = Array.isArray(data?.teams)
    ? data.teams.map((t) => ({ ...t, pts: Number(t.points) || 0 })).sort((a, b) => a.rank - b.rank)
    : allTeams
    .map((t) => ({
      ...t,
      pts:
        (t.wins || 0) * (activeRules.win_points ?? 3) +
        (t.draws || 0) * (activeRules.draw_points ?? 1) +
        (t.gold_medals || 0) * (activeRules.gold_points ?? 10) +
        (t.silver_medals || 0) * (activeRules.silver_points ?? 7) +
        (t.bronze_medals || 0) * (activeRules.bronze_points ?? 5) +
        (t.adjust_points || 0),
    }))
    .sort((a, b) => b.pts - a.pts || (b.gold_medals || 0) - (a.gold_medals || 0) || (b.wins || 0) - (a.wins || 0));

  // scroll reveal + parallax, same system as the homepage
  useReveal(rootRef, [viewMode, selectedSport, data, allTeams.length]);
  useParallax(rootRef, [viewMode, data]);

  // Tabs use the real sport name — no element labels (poster brief).
  const getElementInfo = useCallback((sport, i = 0) => ({
    label: sport.name,
    sport: 'Standings',
    color: ELEMENT_COLORS[i % ELEMENT_COLORS.length],
  }), []);

  /* Build tab list: Overall + every sport */
  const tabs = [
    { id: 'OVERALL', label: 'Overall', sport: 'Shield', color: 'var(--lb-text)' },
    ...(Array.isArray(sports) ? sports : []).map((sp, i) => {
      const info = getElementInfo(sp, i);
      return { id: sp.id, label: info.label, sport: info.sport, color: info.color };
    }),
  ];

  /* ── LOADING STATE ── */
  if (loading && !data) {
    return (
      <div className="lb-page">
        <PageHeader kicker="ASMITA 2026 · Official standings" title="Standings" description="Overall college rankings, with every sport added together." />
        <div className="lb-divider">
          {ELEMENT_COLORS.map((c, i) => (
            <span key={i} style={{ background: c }} />
          ))}
        </div>
        {[...Array(6)].map((_, i) => (
          <div key={i} className="lb-skeleton-row" />
        ))}
      </div>
    );
  }

  /* ── MAIN RENDER ── */
  return (
    <div className="lb-page ax-lb" ref={rootRef}>
      <div className="ax-lb__ribbon" aria-hidden="true" data-parallax>
        <i /> <i /> <i />
      </div>

      {/* ─── 1. Page Header ─── */}
      <PageHeader
        kicker="ASMITA 2026 · Official standings"
        title="Standings"
        description="Overall college rankings, with every sport added together."
        aside={
        <div className="lb-meta">
          <span className="lb-updated">
            <span className="lb-pulse-dot" />
            Updated {lastUpdated.toLocaleTimeString()}
          </span>
          <button
            className="lb-refresh-btn"
            onClick={() => fetchLeaderboard(true)}
            disabled={refreshing}
            aria-label="Refresh standings"
          >
            <RefreshCw
              size={14}
              className={refreshing ? 'lb-spin' : ''}
              style={{ strokeWidth: 2 }}
            />
            Refresh
          </button>
        </div>
        }
      />

      {/* ─── 2. Colour divider ─── */}
      <div className="lb-divider">
        {ELEMENT_COLORS.map((c, i) => (
          <span key={i} style={{ background: c }} />
        ))}
      </div>

      {/* ─── Error ─── */}
      {error && (
        <div className="lb-error-strip">
          <span>Couldn't load standings. Retrying automatically.</span>
          <button className="lb-retry-link" onClick={() => fetchLeaderboard(true)}>
            Retry
          </button>
        </div>
      )}

      {/* ─── Standings Mode Switcher ─── */}
      <div className="flex items-center gap-2 mb-6 mt-4">
        <button
          type="button"
          onClick={() => setViewMode('colleges')}
          className={`px-4 py-2 rounded-sm text-xs font-mono uppercase tracking-wider font-bold transition flex items-center gap-2 border ${
            viewMode === 'colleges'
              ? 'bg-[#14213D] text-[#FFF8EC] border-[#14213D] shadow-md'
              : 'bg-[var(--lb-surface)] text-[var(--lb-muted)] border-[var(--lb-line)] hover:text-[#E0262B]'
          }`}
        >
          <Shield size={14} /> College Championship
        </button>
        <button
          type="button"
          onClick={() => setViewMode('teams')}
          className={`px-4 py-2 rounded-sm text-xs font-mono uppercase tracking-wider font-bold transition flex items-center gap-2 border ${
            viewMode === 'teams'
              ? 'bg-[#14213D] text-[#FFF8EC] border-[#14213D] shadow-md'
              : 'bg-[var(--lb-surface)] text-[var(--lb-muted)] border-[var(--lb-line)] hover:text-[#E0262B]'
          }`}
        >
          <Users size={14} /> All teams ({allTeams.length})
        </button>
      </div>

      {/* ══════════════════════════════════════════════════
          VIEW MODE 1: COLLEGE CHAMPIONSHIP
      ══════════════════════════════════════════════════ */}
      {viewMode === 'colleges' && (
        <>
          {/* ─── Sport Tab Strip ─── */}
          <div className="ax-slider">
            <button type="button" className="ax-slider__btn ax-slider__btn--prev" aria-label="Previous sports" onClick={() => slideTabs(-1)}>
              <ChevronLeft />
            </button>
              <div className="lb-tabs" role="tablist" aria-label="Standings category" ref={tabsRef}>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  className="lb-tab"
                  role="tab"
                  aria-selected={selectedSport === tab.id}
                  onClick={() => handleSportChange(tab.id)}
                  style={{ '--tab-color': tab.color }}
                >
                  <span
                    className="lb-tab-name"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '3px',
                      background: tab.color,
                      opacity: selectedSport === tab.id ? 1 : 0.3,
                      transition: 'opacity 150ms',
                      borderRadius: 0,
                    }}
                  />
                  <span className="lb-tab-name" style={{ position: 'relative' }}>
                    {tab.label}
                  </span>
                  {tab.sport && (
                    <span className="lb-tab-sport">{tab.sport}</span>
                  )}
                </button>
              ))}
            </div>
            <button type="button" className="ax-slider__btn ax-slider__btn--next" aria-label="More sports" onClick={() => slideTabs(1)}>
              <ChevronRight />
            </button>
          </div>

          {/* ─── OVERALL VIEW ─── */}
          {selectedSport === 'OVERALL' && (
            <>
              {/* Empty state */}
              {colleges.length === 0 && (
                <div className="lb-empty">
                  <div className="lb-empty-title">No approved results yet.</div>
                  <div className="lb-empty-sub">
                    Standings appear here after the first match is approved.
                  </div>
                  <div className="lb-empty-dots">
                    {ELEMENT_COLORS.map((c, i) => (
                      <span key={i} style={{ background: c }} />
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Podium (top 3) */}
              {colleges.length > 0 && (
                <div className="lb-podium" data-reveal>
                  {colleges.length >= 2 && <PodiumPanel college={colleges[1]} rank={2} />}
                  {colleges.length >= 1 && <PodiumPanel college={colleges[0]} rank={1} />}
                  {colleges.length >= 3 && <PodiumPanel college={colleges[2]} rank={3} />}
                </div>
              )}

              {/* 5. Standings Table */}
              {colleges.length > 0 && (
                <div className="lb-table-wrap">
                  <table className="lb-table">
                    <thead>
                      <tr>
                        <th className="center" style={{ width: 80 }}>Rank</th>
                        <th>College</th>
                        <th className="center" style={{ width: 100 }}>Gold</th>
                        <th className="center lb-hide-mobile" style={{ width: 100 }}>Silver</th>
                        <th className="center lb-hide-mobile" style={{ width: 100 }}>Bronze</th>
                        <th className="center lb-hide-mobile" style={{ width: 100 }}>Wins</th>
                        <th className="right" style={{ width: 140 }}>Total Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {colleges.map((c, idx) => (
                        <tr
                          key={c.college}
                          data-reveal
                          style={{ '--d': `${Math.min(idx, 11) * 60}ms` }}
                        >
                          <td className="lb-rank" style={{ color: idx < 3 ? RANK_COLORS[idx] : 'var(--lb-muted)' }}>
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="lb-college-name">{c.college}</td>
                          <td className="lb-medal-col">
                            <MedalValue count={c.gold_medals} color={MEDAL_COLORS.gold} />
                          </td>
                          <td className="lb-medal-col lb-hide-mobile">
                            <MedalValue count={c.silver_medals} color={MEDAL_COLORS.silver} />
                          </td>
                          <td className="lb-medal-col lb-hide-mobile">
                            <MedalValue count={c.bronze_medals} color={MEDAL_COLORS.bronze} />
                          </td>
                          <td className="lb-wins-col lb-hide-mobile">{c.wins}</td>
                          <td className="lb-total-col">
                            <AnimatedScore value={c.championship_points} className="lb-total-score" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 6. Scoring Rules (below table) */}
              {colleges.length > 0 && (
                <div className="lb-rules" data-reveal>
                  <div>
                    <div className="lb-rules-title">How points are counted</div>
                    <div className="lb-chips">
                      <span className="lb-chip">{activeRules.win_points || 3} × Win</span>
                      <span className="lb-chip">{activeRules.draw_points || 1} × Draw</span>
                      <span className="lb-chip">
                        <span className="lb-medal-dot" style={{ background: MEDAL_COLORS.gold }} />
                        {activeRules.gold_points || 10} × Gold
                      </span>
                      <span className="lb-chip">
                        <span className="lb-medal-dot" style={{ background: MEDAL_COLORS.silver }} />
                        {activeRules.silver_points || 7} × Silver
                      </span>
                      <span className="lb-chip">
                        <span className="lb-medal-dot" style={{ background: MEDAL_COLORS.bronze }} />
                        {activeRules.bronze_points || 5} × Bronze
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="lb-rules-title">Tie-breakers</div>
                    <ol className="lb-tiebreak-list">
                      <li>Total points</li>
                      <li>Gold medals</li>
                      <li>Silver medals</li>
                      <li>Match wins</li>
                    </ol>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ─── SPORT-SPECIFIC VIEW (EACH TEAM: GOLD, SILVER, BRONZE & POINTS) ─── */}
          {selectedSport !== 'OVERALL' && sportStandings && (
            <div className="lb-table-wrap" style={{ marginTop: 24 }}>
              <table className="lb-table">
                <thead>
                  <tr>
                    <th className="center" style={{ width: 70 }}>Rank</th>
                    <th>Team</th>
                    <th>College</th>
                    <th className="center lb-hide-mobile" style={{ width: 70 }}>Played</th>
                    <th className="center" style={{ width: 60 }}>W</th>
                    <th className="center lb-hide-mobile" style={{ width: 60 }}>L</th>
                    <th className="center" style={{ width: 80 }}>Gold</th>
                    <th className="center lb-hide-mobile" style={{ width: 80 }}>Silver</th>
                    <th className="center lb-hide-mobile" style={{ width: 80 }}>Bronze</th>
                    <th className="right" style={{ width: 110 }}>Total Points</th>
                  </tr>
                </thead>
                <tbody>
                  {sportStandings.standings?.map((team, idx) => (
                    <tr
                      key={team.id}
                      className="lb-row-animate"
                      style={{ animationDelay: `${Math.min(idx, 11) * 40}ms` }}
                    >
                      <td className="lb-rank" style={{ color: idx < 3 ? RANK_COLORS[idx] : 'var(--lb-muted)' }}>
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="lb-sport-team font-bold text-white">{team.name}</td>
                      <td className="lb-sport-college">{team.college_name}</td>
                      <td className="lb-sport-stat lb-hide-mobile">{team.matches_played || 0}</td>
                      <td className="lb-sport-stat font-bold text-emerald-400">{team.wins || 0}</td>
                      <td className="lb-sport-stat lb-hide-mobile text-slate-400">{team.losses || 0}</td>
                      <td className="lb-medal-col">
                        <MedalValue count={team.gold_medals ?? 0} color={MEDAL_COLORS.gold} />
                      </td>
                      <td className="lb-medal-col lb-hide-mobile">
                        <MedalValue count={team.silver_medals ?? 0} color={MEDAL_COLORS.silver} />
                      </td>
                      <td className="lb-medal-col lb-hide-mobile">
                        <MedalValue count={team.bronze_medals ?? 0} color={MEDAL_COLORS.bronze} />
                      </td>
                      <td className="lb-sport-points font-black text-cyan-400">
                        {team.calculated_points ?? team.points ?? 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Sport-specific empty */}
          {selectedSport !== 'OVERALL' && !sportStandings && !loading && (
            <div className="lb-empty">
              <div className="lb-empty-title">No standings available.</div>
              <div className="lb-empty-sub">Select a different sport or check back later.</div>
            </div>
          )}
        </>
      )}

      {/* ══════════════════════════════════════════════════
          VIEW MODE: ALL TEAMS (every team, ranked individually)
      ══════════════════════════════════════════════════ */}
      {viewMode === 'teams' && (
        rankedTeams.length === 0 ? (
          <div className="lb-empty">
            <div className="lb-empty-title">No teams registered yet.</div>
            <div className="lb-empty-sub">Teams appear here as soon as they are added.</div>
          </div>
        ) : (
          <div className="lb-table-wrap">
            <table className="lb-table">
              <thead>
                <tr>
                  <th className="center" style={{ width: 80 }}>Rank</th>
                  <th>Team</th>
                  <th className="lb-hide-mobile">College</th>
                  <th className="lb-hide-mobile">Sport</th>
                  <th className="center" style={{ width: 80 }}>W</th>
                  <th className="center lb-hide-mobile" style={{ width: 90 }}>Gold</th>
                  <th className="right" style={{ width: 120 }}>Points</th>
                </tr>
              </thead>
              <tbody>
                {rankedTeams.map((t, idx) => (
                  <tr key={t.id} data-reveal style={{ '--d': `${Math.min(idx, 11) * 50}ms` }}>
                    <td className="lb-rank" style={{ color: (t.rank ?? idx + 1) <= 3 ? RANK_COLORS[(t.rank ?? idx + 1) - 1] : 'var(--lb-muted)' }}>
                      {String(t.rank ?? idx + 1).padStart(2, '0')}
                    </td>
                    <td className="lb-college-name">
                      {t.name}
                      <span className="ax-lb__sub">{t.college_name}</span>
                    </td>
                    <td className="lb-hide-mobile">{t.college_name || '—'}</td>
                    <td className="lb-hide-mobile">{t.sport_name || '—'}</td>
                    <td className="lb-wins-col" style={{ textAlign: 'center' }}>{t.wins || 0}</td>
                    <td className="lb-medal-col lb-hide-mobile">
                      <MedalValue count={t.gold_medals || 0} color={MEDAL_COLORS.gold} />
                    </td>
                    <td className="lb-total-col">
                      <AnimatedScore value={t.pts} className="lb-total-score" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}


    </div>
  );
}
