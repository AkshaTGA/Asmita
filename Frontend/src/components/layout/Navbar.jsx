import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import BrandMark from '../brand/BrandMark';
import { NAV_LINKS } from '../../features/home/data/homeContent';

/** Smooth-scroll to the footer contact block (present on every page). */
function scrollToContact(e) {
  e.preventDefault();
  const el = document.getElementById('contact');
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function Navbar() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle('ax-lock', open);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('ax-lock');
    };
  }, [open]);

  const solid = scrolled || !isHome || open;

  const renderLink = (link, variant) => {
    const cls = `ax-nav__link ax-nav__link--${variant}`;
    if (link.to.startsWith('#')) {
      return (
        <a
          key={link.label}
          href={link.to}
          className={cls}
          onClick={(e) => {
            setOpen(false);
            scrollToContact(e);
          }}
        >
          <span>{link.label}</span>
        </a>
      );
    }
    return (
      <NavLink
        key={link.label}
        to={link.to}
        end={link.to === '/'}
        className={({ isActive }) => `${cls} ${isActive ? 'is-active' : ''}`}
      >
        <span>{link.label}</span>
      </NavLink>
    );
  };

  return (
    <header className={`ax-nav ${solid ? 'is-solid' : ''} ${open ? 'is-open' : ''}`}>
      <div className="ax-nav__inner">
        <Link to="/" className="ax-nav__brand" aria-label="ASMITA 2026 home">
          <BrandMark className="ax-nav__mark" />
          <span className="ax-nav__word">
            ASMITA<em>2026</em>
          </span>
        </Link>

        <nav className="ax-nav__links" aria-label="Main">
          {NAV_LINKS.map((l) => renderLink(l, 'bar'))}
        </nav>

        <button
          type="button"
          className="ax-nav__burger"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="ax-drawer"
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      <div id="ax-drawer" className="ax-nav__drawer" aria-hidden={!open}>
        <div className="ax-nav__drawer-stripes" aria-hidden="true">
          <i /> <i /> <i /> <i />
        </div>
        <nav className="ax-nav__drawer-links" aria-label="Mobile">
          {NAV_LINKS.map((l) => renderLink(l, 'drawer'))}
        </nav>
        <p className="ax-nav__drawer-meta">
          10–12 December 2026 · IIIT Allahabad, Prayagraj
        </p>
      </div>
    </header>
  );
}
