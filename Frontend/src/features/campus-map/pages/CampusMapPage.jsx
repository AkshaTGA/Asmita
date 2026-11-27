import React, { useEffect, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { venuesService } from '../../venues/services/venues.service';
import {
  MapPin,
  Search,
  Navigation,
  Radio,
  ChevronRight,
  RotateCcw,
  Clock,
  Crosshair,
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';

const CAMPUS_CENTER = [25.4300, 81.7700];
const DEFAULT_ZOOM = 16;

// Minimal, professional map markers.
const venueIcon = L.divIcon({
  className: 'asmita-map-marker',
  html: `
    <div style="
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #06b6d4;
      border: 2px solid white;
      box-shadow: 0 1px 5px rgba(0,0,0,.45);
    "></div>
  `,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

const liveIcon = L.divIcon({
  className: 'asmita-live-marker',
  html: `
    <div style="
      display:flex;
      flex-direction:column;
      align-items:center;
      gap:5px;
      cursor:pointer;
      width:100px;
    ">
      <div style="
        display:flex;
        align-items:center;
        gap:6px;
        background:#dc2626;
        color:white;
        border:1px solid rgba(255,255,255,.7);
        border-radius:7px;
        padding:6px 9px;
        box-shadow:0 3px 12px rgba(0,0,0,.35);
        font:700 11px system-ui,sans-serif;
        white-space:nowrap;
      ">
        <span style="
          width:7px;height:7px;border-radius:50%;
          background:white;display:inline-block;
        "></span>
        LIVE FIXTURES
      </div>
      <div style="
        width:13px;height:13px;border-radius:50%;
        background:#ef4444;border:3px solid white;
        box-shadow:0 0 0 5px rgba(239,68,68,.2);
      "></div>
    </div>
  `,
  iconSize: [100, 47],
  iconAnchor: [50, 47],
});

function ResetMapButton() {
  const map = useMap();

  return (
    <button
      type="button"
      onClick={() => map.setView(CAMPUS_CENTER, DEFAULT_ZOOM)}
      title="Reset map"
      className="absolute right-4 top-4 z-[500] flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/95 px-3 py-2.5 text-xs font-medium text-white shadow-lg transition hover:bg-slate-800"
    >
      <RotateCcw size={14} />
      Reset view
    </button>
  );
}

function LocateCampusButton() {
  const map = useMap();

  return (
    <button
      type="button"
      onClick={() => map.flyTo(CAMPUS_CENTER, 17, { duration: 0.8 })}
      title="Center on IIIT Allahabad"
      className="absolute right-4 top-[66px] z-[500] rounded-xl border border-slate-700 bg-slate-950/95 p-3 text-white shadow-lg transition hover:bg-slate-800"
    >
      <Crosshair size={16} />
    </button>
  );
}

export default function CampusMapPage() {
  const navigate = useNavigate();

  const [venues, setVenues] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState(null);
  const [venueDetails, setVenueDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchVenues = async () => {
      try {
        const res = await venuesService.getAll();

        if (res?.data) {
          setVenues(res.data.filter((v) => v.is_published !== false && v.is_active !== false));
        }
      } catch (error) {
        console.error('Failed to load campus venues:', error);
      }
    };

    fetchVenues();
  }, []);

  const handleSelectVenue = async (venueId) => {
    setSelectedVenueId(venueId);
    setDetailsLoading(true);

    try {
      const res = await venuesService.getVenueDetails(venueId);

      if (res?.data) {
        setVenueDetails(res.data);
      }
    } catch (error) {
      console.error('Failed to load venue details:', error);
      setVenueDetails(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  const filteredVenues = venues.filter((venue) => {
    const query = searchQuery.trim().toLowerCase();

    return (
      String(venue.name || '').toLowerCase().includes(query) ||
      String(venue.description || '').toLowerCase().includes(query)
    );
  });

  const selectedVenue = venueDetails?.venue;

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ember)]">
            <Navigation size={14} />
            Asmita 2026 · Campus navigation
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Campus Map
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Explore IIIT Allahabad, locate sports venues, and open the tournament fixtures.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/fixtures')}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-500 sm:self-auto"
        >
          <Radio size={16} />
          Live fixtures
          <ChevronRight size={15} />
        </button>
      </header>

      {/* Map and location list */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        <section className="relative h-[520px] overflow-hidden rounded-sm border border-slate-800 bg-slate-900 sm:h-[650px]">
          <MapContainer
            center={CAMPUS_CENTER}
            zoom={DEFAULT_ZOOM}
            scrollWheelZoom
            className="h-full w-full"
          >
            {/* Real geographic map tiles, not a drawn campus illustration */}
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
            />

            <ResetMapButton />
            <LocateCampusButton />

            {/* Tournament navigation marker */}
            <Marker
              position={[25.4300, 81.7700]}
              icon={liveIcon}
              zIndexOffset={1000}
              eventHandlers={{
                click: () => navigate('/fixtures'),
              }}
            >
              <Popup>
                <div style={{ minWidth: 160, color: '#0f172a' }}>
                  <strong>Asmita 2026</strong>
                  <p style={{ margin: '5px 0', fontSize: 12 }}>
                    Open tournament fixtures and match schedules.
                  </p>
                  <button
                    onClick={() => navigate('/fixtures')}
                    style={{
                      background: '#dc2626',
                      color: 'white',
                      border: 0,
                      borderRadius: 6,
                      padding: '7px 10px',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    View fixtures →
                  </button>
                </div>
              </Popup>
            </Marker>

            {/* Actual venue coordinates from the existing backend */}
            {filteredVenues.map((venue) => {
              const lat = Number(venue.latitude);
              const lng = Number(venue.longitude);

              if (
                !Number.isFinite(lat) ||
                !Number.isFinite(lng) ||
                lat < -90 ||
                lat > 90 ||
                lng < -180 ||
                lng > 180
              ) {
                return null;
              }

              return (
                <Marker
                  key={venue.id}
                  position={[lat, lng]}
                  icon={venueIcon}
                  eventHandlers={{
                    click: () => handleSelectVenue(venue.id),
                  }}
                >
                  <Popup>
                    <div style={{ color: '#0f172a', minWidth: 130 }}>
                      <strong>{venue.name}</strong>
                      <p style={{ marginTop: 5, fontSize: 12 }}>
                        {venue.type === 'sports_venue'
                          ? 'Sports venue'
                          : 'Campus facility'}
                      </p>
                      <button
                        onClick={() => handleSelectVenue(venue.id)}
                        style={{
                          color: '#0891b2',
                          fontWeight: 600,
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        View location details →
                      </button>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>

          {/* Map caption */}
          <div className="pointer-events-none absolute bottom-4 left-4 z-[400] rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 shadow-lg">
            <p className="flex items-center gap-2 text-xs font-semibold text-white">
              <MapPin size={14} className="text-[var(--ember)]" />
              IIIT Allahabad
            </p>
            <p className="mt-1 text-[10px] text-slate-400">
              OpenStreetMap · Interactive map
            </p>
          </div>
        </section>

        {/* Clean venue sidebar */}
        <aside className="flex min-h-[400px] flex-col overflow-hidden rounded-sm border border-slate-800 bg-slate-950/70">
          <div className="border-b border-slate-800 p-4">
            <h2 className="text-base font-semibold text-white">
              Campus locations
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Select a venue to view its details.
            </p>

            <div className="relative mt-4">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search locations..."
                className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="max-h-[330px] divide-y divide-slate-800 overflow-y-auto">
            {filteredVenues.map((venue) => (
              <button
                key={venue.id}
                type="button"
                onClick={() => handleSelectVenue(venue.id)}
                className={`flex w-full items-start gap-3 p-4 text-left transition hover:bg-slate-900 ${
                  selectedVenueId === venue.id
                    ? 'bg-slate-900'
                    : ''
                }`}
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-[var(--ember)]">
                  <MapPin size={15} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">
                    {venue.name}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {venue.type === 'sports_venue'
                      ? 'Sports venue'
                      : 'Campus facility'}
                  </span>
                </span>

                <ChevronRight
                  size={15}
                  className="mt-1 shrink-0 text-slate-600"
                />
              </button>
            ))}

            {filteredVenues.length === 0 && (
              <p className="p-5 text-sm text-slate-500">
                No locations found.
              </p>
            )}
          </div>

          <div className="flex-1 border-t border-slate-800 p-4">
            {detailsLoading ? (
              <p className="text-sm text-slate-400">
                Loading location details...
              </p>
            ) : selectedVenue ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ember)]">
                  Selected location
                </p>

                <h3 className="text-lg font-semibold text-white">
                  {selectedVenue.name}
                </h3>

                <p className="text-sm leading-6 text-slate-400">
                  {selectedVenue.description || 'No description available.'}
                </p>

                {selectedVenue.directions_from_entrance && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                    <p className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-300">
                      <Navigation size={13} />
                      Directions
                    </p>
                    <p className="text-xs leading-5 text-slate-400">
                      {selectedVenue.directions_from_entrance}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => navigate('/fixtures')}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/20"
                >
                  <Radio size={15} />
                  Open fixtures
                  <ChevronRight size={15} />
                </button>
              </div>
            ) : (
              <div className="flex h-full min-h-[120px] flex-col justify-center">
                <p className="text-sm font-medium text-slate-300">
                  Explore the campus
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Select a location on the map or from this list to see more information.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/fixtures')}
            className="flex items-center justify-between border-t border-slate-800 px-4 py-4 text-sm font-medium text-slate-300 transition hover:bg-slate-900 hover:text-white"
          >
            Tournament schedule
            <ChevronRight size={16} />
          </button>
        </aside>
      </div>
    </div>
  );
}
