import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Globe } from 'lucide-react';
import BrandMark from '../brand/BrandMark';
import { FEST } from '../../features/home/data/homeContent';

const MAP_QUERY = 'Indian Institute of Information Technology Allahabad, Jhalwa, Prayagraj';
const MAP_EMBED = `https://maps.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}&z=15&output=embed`;
const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAP_QUERY)}`;

const FOOT_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Schedule', to: '/fixtures' },
  { label: 'Standings', to: '/leaderboard' },
  { label: 'Accommodation', to: '/accommodation' },
];

/**
 * Site-wide footer with the college location map (every page). The live
 * grounds map is separate: it appears in the homepage hero only while a
 * match is live (see features/home/components/LiveMap).
 */
export default function SiteFooter() {
  return (
    <footer id="contact" className="ax-foot">
      <div className="ax-foot__stripe" aria-hidden="true">
        <i /> <i /> <i /> <i /> <i />
      </div>

      <div className="ax-foot__inner">
        <div className="ax-foot__brand">
          <Link to="/" className="ax-foot__logo" aria-label="ASMITA 2026 home">
            <BrandMark tone="cream" className="ax-foot__mark" />
            <span>
              ASMITA<em>2026</em>
            </span>
          </Link>
          <p className="ax-foot__tag">{FEST.tagline}</p>
          <p className="ax-foot__line">
            The annual inter-collegiate sports fest of {FEST.host}.
            <br />
            10–12 December 2026 · {FEST.city}
          </p>
        </div>

        <nav className="ax-foot__col" aria-label="Footer">
          <h3 className="ax-foot__h">Explore</h3>
          <ul>
            {FOOT_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to}>{l.label}</Link>
              </li>
            ))}
            <li>
              <Link to="/login" className="ax-foot__quiet">
                Organiser sign in
              </Link>
            </li>
          </ul>
        </nav>

        <div className="ax-foot__col">
          <h3 className="ax-foot__h">Contact</h3>
          <address className="ax-foot__addr">
            <MapPin aria-hidden="true" />
            <span>
              {FEST.hostFull}
              <br />
              Devghat, Jhalwa, Prayagraj
              <br />
              Uttar Pradesh 211015, India
            </span>
          </address>
          <a className="ax-foot__ext" href="https://www.iiita.ac.in" target="_blank" rel="noreferrer">
            <Globe aria-hidden="true" /> iiita.ac.in
          </a>
        </div>

        <div className="ax-foot__map">
          <div className="ax-foot__map-frame">
            <iframe
              title="IIIT Allahabad campus location"
              src={MAP_EMBED}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
          <a className="ax-foot__map-link" href={MAP_LINK} target="_blank" rel="noreferrer">
            Open in Google Maps <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="ax-foot__bottom">
        <span>© 2026 ASMITA · {FEST.host}</span>
        <span>Divided by games, united by Asmita</span>
      </div>
    </footer>
  );
}
