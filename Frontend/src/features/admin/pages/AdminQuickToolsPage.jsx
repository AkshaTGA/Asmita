import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  ExternalLink,
  Home,
  LayoutDashboard,
  Layers,
  LogOut,
  Medal,
  Menu,
  Network,
  Radio,
  Trophy,
  Users,
  UserCog,
  X
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { ToastProvider, cx } from '../components/ui';
import OverviewSection from '../sections/OverviewSection';
import QuickScoreSection from '../sections/QuickScoreSection';
import TournamentSection from '../sections/TournamentSection';
import LeaderboardSection from '../sections/LeaderboardSection';
import ScheduleSection from '../sections/ScheduleSection';
import TeamsSection from '../sections/TeamsSection';
import SportsSection from '../sections/SportsSection';
import AnnouncementsSection from '../sections/AnnouncementsSection';
import HomepageSection from '../sections/HomepageSection';
import SiteContentSection from '../sections/SiteContentSection';
import UsersActivitySection from '../sections/UsersActivitySection';

// Navigation, grouped by what the administrator is doing. Add a section here to add it to the menu.
const GROUPS = [
  {
    label: 'Tournament',
    sections: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard, Component: OverviewSection },
      { id: 'quick-score', label: 'Live & Quick Score', icon: Radio, Component: QuickScoreSection },
      { id: 'tournament', label: 'Fixtures & Bracket', icon: Network, Component: TournamentSection },
      { id: 'leaderboard', label: 'Leaderboard', icon: Medal, Component: LeaderboardSection },
      { id: 'schedule', label: 'Schedule', icon: CalendarDays, Component: ScheduleSection },
      { id: 'teams', label: 'Teams & Players', icon: Users, Component: TeamsSection },
      { id: 'sports', label: 'Sports', icon: Trophy, Component: SportsSection }
    ]
  },
  {
    label: 'Website',
    sections: [
      { id: 'homepage', label: 'Homepage', icon: Home, Component: HomepageSection },
      { id: 'announcements', label: 'Announcements', icon: Bell, Component: AnnouncementsSection },
      { id: 'content', label: 'People, Venues & Stay', icon: Layers, Component: SiteContentSection }
    ]
  },
  {
    label: 'Administration',
    sections: [{ id: 'users', label: 'Users & Activity', icon: UserCog, Component: UsersActivitySection }]
  }
];

const ALL_SECTIONS = GROUPS.flatMap((g) => g.sections);

export default function AdminQuickToolsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState(ALL_SECTIONS[0].id);
  const [menuOpen, setMenuOpen] = useState(false);
  const active = ALL_SECTIONS.find((s) => s.id === activeId) || ALL_SECTIONS[0];
  const ActiveSection = active.Component;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const nav = (
    <nav aria-label="Admin sections" className="space-y-4">
      {GROUPS.map((group) => (
        <div key={group.label}>
          <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">{group.label}</p>
          <div className="flex flex-col gap-1">
            {group.sections.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={id === active.id ? 'page' : undefined}
                onClick={() => {
                  setActiveId(id);
                  setMenuOpen(false);
                }}
                className={cx(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                  id === active.id
                    ? 'bg-[var(--ember)] text-white'
                    : 'text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[var(--line)] bg-[var(--surface)] px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded p-1 text-[var(--text)] lg:hidden"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <h1 className="text-base font-extrabold tracking-wide">
              ASMITA ’26 <span className="font-medium text-[var(--muted)]">Admin</span>
            </h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/" className="hidden items-center gap-1 text-[var(--muted)] hover:text-[var(--text)] sm:inline-flex">
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> View site
            </Link>
            <span className="hidden text-[var(--muted)] md:inline">{user?.fullName || user?.full_name || user?.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--line-strong)] px-3 py-1.5 font-semibold hover:bg-[var(--surface-2)]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
            </button>
          </div>
        </header>

        <div className="mx-auto flex max-w-[1500px] gap-6 px-4 py-6">
          <aside className="hidden w-60 shrink-0 lg:block">{nav}</aside>
          {menuOpen && (
            <div className="fixed inset-x-0 top-[57px] z-30 max-h-[80vh] overflow-y-auto border-b border-[var(--line)] bg-[var(--surface)] p-3 lg:hidden">
              {nav}
            </div>
          )}
          <main className="min-w-0 flex-1">
            <h2 className="mb-4 text-xl font-extrabold">{active.label}</h2>
            <ActiveSection />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
