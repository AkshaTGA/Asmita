import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';

// Layouts
import RootLayout from '../components/layout/RootLayout';
import ProtectedRoute from '../components/common/ProtectedRoute';
import NotFoundPage from '../components/common/NotFoundPage';
import ErrorBoundary from '../components/common/ErrorBoundary';

// Public Pages
import HomePage from '../features/home/pages/HomePage';
import SportDetailPage from '../features/sports/pages/SportDetailPage';
import TeamsPage from '../features/teams/pages/TeamsPage';
import TeamDetailPage from '../features/teams/pages/TeamDetailPage';
import FixturesPage from '../features/matches/pages/FixturesPage';
import MatchDetailPage from '../features/matches/pages/MatchDetailPage';
import LiveSportsPage from '../features/live-sports/pages/LiveSportsPage';
import LeaderboardPage from '../features/leaderboard/pages/LeaderboardPage';
import ResultsPage from '../features/results/pages/ResultsPage';
import CampusMapPage from '../features/campus-map/pages/CampusMapPage';
import AccommodationPage from '../features/accommodation/pages/AccommodationPage';
import TimelinePage from '../features/timeline/pages/TimelinePage';
import EventsPage from '../features/events/pages/EventsPage';
import AnnouncementsPage from '../features/announcements/pages/AnnouncementsPage';

// Auth Pages (Admin only)
import LoginPage from '../features/auth/pages/LoginPage';

// Admin Control Panel
import AdminQuickToolsPage from '../features/admin/pages/AdminQuickToolsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <ErrorBoundary />,
    children: [
      { index: true, element: <HomePage /> },
      // The sports list lives on Schedule now; keep old links working.
      { path: 'sports', element: <Navigate to="/fixtures" replace /> },
      { path: 'sports/:id', element: <SportDetailPage /> },
      { path: 'teams', element: <TeamsPage /> },
      { path: 'teams/:id', element: <TeamDetailPage /> },
      { path: 'fixtures', element: <FixturesPage /> },
      { path: 'matches/:id', element: <MatchDetailPage /> },
      { path: 'live', element: <LiveSportsPage /> },
      { path: 'leaderboard', element: <LeaderboardPage /> },
      { path: 'results', element: <ResultsPage /> },
      { path: 'map', element: <CampusMapPage /> },
      { path: 'accommodation', element: <AccommodationPage /> },
      { path: 'events', element: <EventsPage /> },
      { path: 'timeline', element: <EventsPage /> },
      { path: 'announcements', element: <AnnouncementsPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute staffOnly={true}>
        <AdminQuickToolsPage />
      </ProtectedRoute>
    ),
    errorElement: <ErrorBoundary />,
  },
]);
