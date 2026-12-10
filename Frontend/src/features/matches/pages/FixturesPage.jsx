import PageHeader from "../../../components/common/PageHeader";
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { matchesService } from "../services/matches.service";
import { sportsService } from "../../sports/services/sports.service";
import { venuesService } from "../../venues/services/venues.service";
import { Tile } from "../../home/components/SportsSection";
import { SPORTS_FALLBACK, TILE_COLORS, slug } from "../../home/data/homeContent";
import {
  Calendar,
  Search,
  MapPin,
  Clock,
  Radio,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

export default function FixturesPage() {
  const [matches, setMatches] = useState([]);
  const [sports, setSports] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [sportFilter, setSportFilter] = useState("ALL");
  const [venueFilter, setVenueFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [mRes, sRes, vRes] = await Promise.allSettled([
          matchesService.getAll(),
          sportsService.getAll(),
          venuesService.getAll({ type: "sports_venue" }),
        ]);

        if (mRes.status === "fulfilled" && mRes.value?.data) {
          setMatches(mRes.value.data);
        }
        if (sRes.status === "fulfilled" && sRes.value?.data) {
          setSports(sRes.value.data);
        }
        if (vRes.status === "fulfilled" && vRes.value?.data) {
          setVenues(vRes.value.data);
        }
      } catch (err) {
        console.error("Failed to load fixtures:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Sports for the games grid: API list, or the seed list offline.
  const gamesRef = useRef(null);
  const slideGames = (dir) => {
    const el = gamesRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  const COPY = Object.fromEntries(SPORTS_FALLBACK.map((x) => [slug(x.name), x.description]));
  const gameSports = (sports.length ? sports : SPORTS_FALLBACK).map((x) => ({
    id: x.id,
    name: x.name,
    description: COPY[slug(x.name)] || x.description || "",
  }));

  const filteredMatches = matches.filter((m) => {
    const matchSearch =
      m.team_a_name?.toLowerCase().includes(search.toLowerCase()) ||
      m.team_b_name?.toLowerCase().includes(search.toLowerCase()) ||
      m.sport_name?.toLowerCase().includes(search.toLowerCase()) ||
      m.venue_name?.toLowerCase().includes(search.toLowerCase());

    const matchSport = sportFilter === "ALL" || m.sport_id === sportFilter;
    const matchVenue = venueFilter === "ALL" || m.venue_id === venueFilter;
    const matchStatus = statusFilter === "ALL" || m.status === statusFilter;
    const matchDate =
      dateFilter === "ALL" ||
      ((m.start_time || m.scheduled_start) && (m.start_time || m.scheduled_start).startsWith(dateFilter));

    return matchSearch && matchSport && matchVenue && matchStatus && matchDate;
  });

  return (
    <div className="space-y-8 pb-16 font-sans">
      <PageHeader
        kicker="Tournament calendar & court schedule"
        title="Fixtures & Schedule"
        description="Official match fixtures across all 15 sporting disciplines. Real-time court status, delegation pairings, and final results verification."
      />

      {/* Games: every sport — opening one goes to that sport's fixtures */}
      <section aria-labelledby="games-title" className="space-y-4">
        <div>
          <div className="text-[11px] font-bold text-[var(--ember)] uppercase tracking-widest font-mono">The games</div>
          <h2 id="games-title" className="text-2xl sm:text-3xl text-[var(--text)] uppercase">
            Pick a sport
          </h2>
        </div>
        <div className="ax-slider ax-slider--tiles">
          <button type="button" className="ax-slider__btn" aria-label="Previous sports" onClick={() => slideGames(-1)}>
            <ChevronLeft />
          </button>
          <div className="ax-sports__tiles ax-tiles-row" ref={gamesRef}>
            {gameSports.map((s, i) => (
              <Tile key={s.id} sport={s} index={i} color={TILE_COLORS[i % TILE_COLORS.length]} />
            ))}
          </div>
          <button type="button" className="ax-slider__btn" aria-label="More sports" onClick={() => slideGames(1)}>
            <ChevronRight />
          </button>
        </div>
      </section>

      <h2 className="text-2xl sm:text-3xl text-[var(--text)] uppercase pt-4" style={{ fontFamily: "'Anton', sans-serif" }}>
        Timetable
      </h2>

      {/* Filter and Search Bar */}
      <div className="bg-[var(--surface)] border border-[var(--line)] p-4 rounded-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Input */}
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--muted)]" />
            <input
              type="text"
              placeholder="Search team, sport, or court..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-[var(--text)] placeholder-[var(--muted)] focus:outline-none focus:border-[var(--ember)]"
            />
          </div>

          {/* Sport Filter */}
          <div>
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              className="w-full px-3 py-1.5 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--ember)]"
            >
              <option value="ALL">All Sports</option>
              {sports.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Venue Filter */}
          <div>
            <select
              value={venueFilter}
              onChange={(e) => setVenueFilter(e.target.value)}
              className="w-full px-3 py-1.5 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--ember)]"
            >
              <option value="ALL">All Venues</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-1.5 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--ember)]"
            >
              <option value="ALL">All Statuses</option>
              <option value="SCHEDULED">Upcoming / Scheduled</option>
              <option value="LIVE">Live Now</option>
              <option value="COMPLETED">Completed</option>
              <option value="POSTPONED">Postponed</option>
            </select>
          </div>

          {/* Date Filter */}
          <div>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-3 py-1.5 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--ember)]"
            >
              <option value="ALL">All Festival Days</option>
              <option value="2026-12-10">Day 1: Dec 10, 2026</option>
              <option value="2026-12-11">Day 2: Dec 11, 2026</option>
              <option value="2026-12-12">Day 3: Dec 12, 2026</option>
            </select>
          </div>
        </div>
      </div>

      {/* Fixtures List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-3">
          <div className="w-8 h-8 border-2 border-[var(--ember)] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-[var(--muted)]">Loading tournament schedule...</p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="text-center py-20 bg-[var(--surface)] border border-[var(--line)] rounded-sm space-y-2">
          <h3 className="text-lg font-bold text-[var(--text)] font-display uppercase">
            No Fixtures Found
          </h3>
          <p className="text-xs text-[var(--muted)]">
            Try adjusting your search criteria or filter selections above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((m) => {
            const isLive = m.status === "LIVE";
            const isCompleted = m.status === "COMPLETED";

            return (
              <div
                key={m.id}
                className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--line-strong)] rounded-sm p-5 space-y-4 transition"
                style={{
                  borderLeft: isLive
                    ? "3px solid var(--fire)"
                    : isCompleted
                    ? "3px solid var(--earth)"
                    : "3px solid var(--line-strong)",
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[var(--ember)] uppercase font-mono">
                      {m.sport_name}
                    </span>
                    <span className="text-[var(--muted)]">&middot;</span>
                    <span className="text-[var(--muted)]">{m.round || m.round_name || "Prelims"}</span>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase font-mono tracking-wider ${
                      isLive
                        ? "bg-[var(--fire)] text-white animate-pulse"
                        : isCompleted
                        ? "bg-[var(--surface-2)] text-[var(--earth)] border border-[var(--earth)]/40"
                        : "bg-[var(--surface-2)] text-[var(--muted)] border border-[var(--line)]"
                    }`}
                  >
                    {m.status}
                  </span>
                </div>

                {/* Match Up Teams */}
                <div className="space-y-2 py-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--text)] truncate">
                      {m.team_a_name}
                    </span>
                    <span className="font-display font-black text-xl text-[var(--text)]">
                      {isLive || isCompleted ? m.current_score_a ?? 0 : "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm border-t border-[var(--line)] pt-2">
                    <span className="font-semibold text-[var(--text)] truncate">
                      {m.team_b_name}
                    </span>
                    <span className="font-display font-black text-xl text-[var(--text)]">
                      {isLive || isCompleted ? m.current_score_b ?? 0 : "-"}
                    </span>
                  </div>
                </div>

                {/* Logistics & Link */}
                <div className="flex items-center justify-between pt-3 border-t border-[var(--line)] text-xs text-[var(--muted)]">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5 text-[var(--muted)]" />
                      {(m.start_time || m.scheduled_start)
                        ? new Date(m.start_time || m.scheduled_start).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "TBD"}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[var(--muted)]" />
                      {m.venue_name || "Court Arena"}
                    </span>
                  </div>

                  <Link
                    to={`/matches/${m.id}`}
                    className="text-[var(--ember)] hover:underline font-semibold flex items-center gap-1 uppercase tracking-wider text-[11px]"
                  >
                    Details <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
