import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import SiteFooter from './SiteFooter';
import LiveBar from './LiveBar';
import '../../styles/poster.css';
import { warmUpBackend } from '../../services/api';

export default function RootLayout() {
  const { pathname, hash } = useLocation();
  const isHome = pathname === '/';

  // Start waking the backend while the visitor is still on the first page.
  useEffect(() => {
    warmUpBackend();
  }, []);

  // Start each page at the top (unless navigating to an anchor).
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="ax-root">
      <a href="#ax-main" className="ax-skip">
        Skip to content
      </a>
      <Navbar />
      <LiveBar />
      <main id="ax-main" key={pathname} className={isHome ? "ax-main-home" : "ax-page ax-enter"}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
