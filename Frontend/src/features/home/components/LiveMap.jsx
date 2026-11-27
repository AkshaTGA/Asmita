import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';

/** IIIT Allahabad (Jhalwa campus) — where the glowing dot sits. */
const CAMPUS = [25.4306, 81.7707];

const extract = (res) => (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : Array.isArray(res?.data?.data) ? res.data.data : []);

/** A venue's own pin is used only if its coordinates are actually on campus (~1.5 km). */
const onCampus = (lat, lng) => lat && lng && Math.abs(lat - CAMPUS[0]) < 0.014 && Math.abs(lng - CAMPUS[1]) < 0.014;

const glow = L.divIcon({
  className: 'ax-live-pin',
  html: '<span class="ax-live-pin__ring"></span><span class="ax-live-pin__ring ax-live-pin__ring--2"></span><span class="ax-live-pin__dot"></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

/** Shared live-match poll (also feeds the live bar under the navbar). */
export { useLiveMatches } from '../../../services/liveMatches';

/**
 * Live grounds map. Renders nothing until at least one match is LIVE;
 * then shows the campus with a glowing red dot per live ground.
 */
export default function LiveMap({ live }) {
  const navigate = useNavigate();
  // One dot per live game. Games that share a spot are fanned out in a
  // small ring (~50 m) so each dot can be clicked on its own.
  const pins = useMemo(() => {
    const byPlace = new Map();
    live.forEach((m) => {
      const lat = Number(m.venue_latitude);
      const lng = Number(m.venue_longitude);
      const pos = onCampus(lat, lng) ? [lat, lng] : CAMPUS;
      const key = pos.join(',');
      if (!byPlace.has(key)) byPlace.set(key, []);
      byPlace.get(key).push({ m, pos });
    });
    const out = [];
    byPlace.forEach((group) => {
      group.forEach(({ m, pos }, i) => {
        if (group.length === 1) return out.push({ m, pos });
        const angle = (i / group.length) * Math.PI * 2;
        out.push({ m, pos: [pos[0] + Math.sin(angle) * 0.00045, pos[1] + Math.cos(angle) * 0.00045] });
      });
    });
    return out;
  }, [live]);

  if (!live.length) return null;

  return (
    <section className="ax-live" aria-labelledby="ax-live-title">
      <div className="ax-live__head">
        <p className="ax-live__badge">
          <i aria-hidden="true" /> Live now
        </p>
        <h2 id="ax-live-title" className="ax-live__title">
          {live.length} {live.length === 1 ? 'game is' : 'games are'} on at IIIT Allahabad
        </h2>
        <ul className="ax-live__list">
          {live.map((m) => (
            <li key={m.id}>
              <Link to={`/matches/${m.id}`}>
                <span className="ax-live__sport">{m.sport_name || 'Match'}</span>
                <span className="ax-live__teams">
                  {m.team_a_name || 'TBD'} <b>{m.current_score_a ?? 0}</b> – <b>{m.current_score_b ?? 0}</b> {m.team_b_name || 'TBD'}
                </span>
                {m.venue_name && <span className="ax-live__venue">{m.venue_name}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="ax-live__map">
        <MapContainer center={CAMPUS} zoom={16} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {pins.map(({ m, pos }) => (
            <Marker
              key={m.id}
              position={pos}
              icon={glow}
              title={`${m.sport_name || 'Match'}: ${m.team_a_name || 'TBD'} vs ${m.team_b_name || 'TBD'} — open fixtures`}
              eventHandlers={{ click: () => navigate(m.sport_id != null ? `/sports/${m.sport_id}` : '/fixtures') }}
            />
          ))}
        </MapContainer>
      </div>
    </section>
  );
}
