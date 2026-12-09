import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Flame, Shield, Waves, Wind, Sparkles, Info } from "lucide-react";
import { contentService } from "../../services/content.service";

export default function Footer() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [counts, setCounts] = React.useState({
    coordinators: 0,
    speakers: 0,
    sponsors: 0,
  });

  React.useEffect(() => {
    Promise.allSettled([
      contentService.getTeamMembers(),
      contentService.getSpeakers(),
      contentService.getSponsors(),
    ])
      .then(([cRes, spkRes, spnRes]) => {
        setCounts({
          coordinators:
            cRes.status === "fulfilled" && cRes.value?.data?.data
              ? cRes.value.data.data.filter((c) => c.is_published !== false)
                  .length
              : 0,
          speakers:
            spkRes.status === "fulfilled" && spkRes.value?.data?.data
              ? spkRes.value.data.data.filter(
                  (s) => s.is_published !== false && s.is_active !== false,
                ).length
              : 0,
          sponsors:
            spnRes.status === "fulfilled" && spnRes.value?.data?.data
              ? spnRes.value.data.data.filter(
                  (s) => s.is_published !== false && s.is_active !== false,
                ).length
              : 0,
        });
      })
      .catch(() => {});
  }, []);

  const handleHashNav = (e, id) => {
    e.preventDefault();
    const scrollToTarget = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    if (pathname === "/") {
      scrollToTarget();
    } else {
      navigate("/");
      requestAnimationFrame(() => setTimeout(scrollToTarget, 50));
    }
  };
  const elements = [
    { name: "FIRE", sport: "Basketball", color: "var(--fire)", icon: Flame },
    { name: "EARTH", sport: "Football", color: "var(--earth)", icon: Shield },
    { name: "WATER", sport: "Swimming", color: "var(--water)", icon: Waves },
    { name: "AIR", sport: "Badminton", color: "var(--air)", icon: Wind },
    {
      name: "ETHER",
      sport: "Athletics",
      color: "var(--ether)",
      icon: Sparkles,
    },
  ];

  return (
    <footer className="asmita-footer">
      <div className="asmita-footer-inner">
        {/* 1. Five Tournament Elements Section */}
        <div className="asmita-footer-elements-section">
          <div className="asmita-footer-elements-label">
            THE FIVE TOURNAMENT ELEMENTS
          </div>
          <div className="asmita-footer-elements-grid">
            {elements.map((el) => (
              <div
                key={el.name}
                className="asmita-footer-element-cell"
                style={{ "--cell-color": el.color }}
              >
                <div
                  className="asmita-footer-element-topbar"
                  style={{ background: el.color }}
                />
                <div className="asmita-footer-element-content">
                  <div className="flex items-center gap-1.5">
                    <el.icon
                      className="w-4 h-4 shrink-0"
                      style={{ color: el.color, strokeWidth: 1.5 }}
                    />
                    <span className="asmita-footer-element-name">
                      {el.name}
                    </span>
                  </div>
                  <span className="asmita-footer-element-sport">
                    {el.sport}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Five-segment 4px Divider */}
        <div className="asmita-footer-divider">
          <span style={{ background: "var(--fire)" }} />
          <span style={{ background: "var(--earth)" }} />
          <span style={{ background: "var(--water)" }} />
          <span style={{ background: "var(--air)" }} />
          <span style={{ background: "var(--ether)" }} />
        </div>

        {/* 3. Main Footer 4-Column Grid */}
        <div className="asmita-footer-main">
          {/* Col 1: Brand */}
          <div className="asmita-footer-brand-col">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/Asmita_light.png"
                alt="Asmita Logo"
                className="h-9 w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
              <span className="asmita-footer-brand-title">
                ASMITA <span className="asmita-footer-brand-year">2026</span>
              </span>
            </div>
            <p className="asmita-footer-tagline">
              &ldquo;Divided by Games, United by Asmita&rdquo;
            </p>
            <p className="asmita-footer-desc">
              Premier inter-collegiate sports championship fest management
              platform tracking fixtures, live scores, campus navigation, and
              accommodation.
            </p>
          </div>

          {/* Col 2: Navigation */}
          <div className="asmita-footer-nav-col">
            <h4 className="asmita-footer-col-title">EXPLORE ARENA</h4>
            <ul className="asmita-footer-links">
              <li>
                <Link to="/sports">Elemental Sports</Link>
              </li>
              <li>
                <Link to="/live" className="flex items-center gap-2">
                  Live Scores
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: "var(--fire)" }}
                  />
                </Link>
              </li>
              <li>
                <Link to="/fixtures">Fixtures &amp; Schedule</Link>
              </li>
              <li>
                <Link to="/leaderboard">Overall Leaderboard</Link>
              </li>
              <li>
                <Link to="/teams">Participating Teams</Link>
              </li>

              <li>
                <a
                  href="#/"
                  onClick={(e) => handleHashNav(e, "coordinators")}
                >
                  Official Coordinators ({counts.coordinators})
                </a>
              </li>
              <li>
                <a
                  href="#/"
                  onClick={(e) => handleHashNav(e, "speakers")}
                >
                  Speakers &amp; Guests ({counts.speakers})
                </a>
              </li>
              <li>
                <a
                  href="#/"
                  onClick={(e) => handleHashNav(e, "sponsors")}
                >
                  Sponsors &amp; Partners ({counts.sponsors})
                </a>
              </li>
            </ul>
            <ul className="asmita-footer-links">
              <li>
                <Link to="/sports">Elemental Sports</Link>
              </li>
              <li>
                <Link to="/live" className="flex items-center gap-2">
                  Live Scores
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: "var(--fire)" }}
                  />
                </Link>
              </li>
              <li>
                <Link to="/fixtures">Fixtures &amp; Schedule</Link>
              </li>
              <li>
                <Link to="/leaderboard">Overall Leaderboard</Link>
              </li>
              <li>
                <Link to="/teams">Participating Teams</Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Campus & Logistics */}
          <div className="asmita-footer-nav-col">
            <h4 className="asmita-footer-col-title">CAMPUS LOGISTICS</h4>
            <ul className="asmita-footer-links">
              <li>
                <Link to="/map">Interactive Demo Map</Link>
              </li>
              <li>
                <Link to="/accommodation">Accommodation Walkthrough</Link>
              </li>
              <li>
                <Link to="/timeline">Fest Timeline</Link>
              </li>
              <li>
                <Link to="/announcements">Announcements</Link>
              </li>
              <li>
                <Link to="/login">Organizer Sign In</Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Important Demo Notice */}
          <div className="asmita-footer-notice-col">
            <h4 className="asmita-footer-notice-title">DEMO CAMPUS NOTICE</h4>
            <p className="asmita-footer-notice-text">
              All campus coordinates, hostel rooms, schedules, and scores in
              this platform are fictional demo sample data created for
              evaluation. Actual college locations and rules will be finalized
              by organizers.
            </p>
          </div>
        </div>

        {/* 4. Bottom bar */}
        <div className="asmita-footer-bottom">
          <p className="asmita-footer-copy">
            &copy; 2026 Asmita Sports Fest. IIIT Allahabad. December
            10&ndash;12, 2026.
          </p>
          <p className="asmita-footer-sub">
            Asmita 2026 &middot; Official Sports Festival
          </p>
        </div>
      </div>
    </footer>
  );
}
