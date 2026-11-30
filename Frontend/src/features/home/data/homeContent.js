/**
 * Homepage content for ASMITA 2026.
 *
 * Everything here mirrors data that already exists in the project
 * (backend seed + public/images). The API is the source of truth;
 * these values are only used while it loads or when it is offline.
 */

export const FEST = {
  name: 'ASMITA',
  year: '2026',
  host: 'IIIT Allahabad',
  hostFull: 'Indian Institute of Information Technology Allahabad',
  city: 'Prayagraj',
  tagline: 'Five Elements. One Spirit.',
  headline: 'Divided by games, united by Asmita',
  description:
    'The premier annual inter-collegiate sports championship fest of IIIT Allahabad. Three days. Multiple sporting disciplines. University delegations. One unstoppable spirit.',
  // Opening day, 00:00 IST
  startsAt: '2026-12-10T00:00:00+05:30',
  endsAt: '2026-12-12T23:59:59+05:30',
  days: [
    { day: '01', date: '10', month: 'December', weekday: 'Thursday', iso: '2026-12-10' },
    { day: '02', date: '11', month: 'December', weekday: 'Friday', iso: '2026-12-11' },
    { day: '03', date: '12', month: 'December', weekday: 'Saturday', iso: '2026-12-12' },
  ],
};

/** Poster artwork, cut from the official ASMITA 2026 poster. */
export const POSTER_ART = {
  run: '/images/poster/panel-run.webp?v=6',
  shuttle: '/images/poster/panel-shuttle.webp?v=6',
  leap: '/images/poster/panel-leap.webp?v=6',
  hoop: '/images/poster/panel-hoop.webp?v=6',
  reach: '/images/poster/panel-reach.webp?v=6',
  skyline: '/images/poster/skyline.jpg',
};

/**
 * The 15 disciplines in the project's sports data (Backend seed, ids 1–15).
 * Blurbs are the seed descriptions, trimmed to read cleanly on a card.
 */
export const SPORTS_FALLBACK = [
  { id: 1, name: 'Basketball', description: 'High-intensity 5v5 court basketball tournament.' },
  { id: 2, name: 'Football', description: 'The ultimate turf showdown. 11v11 football.' },
  { id: 3, name: 'Aquatics', description: 'Freestyle, butterfly, breaststroke and relay races.' },
  { id: 4, name: 'Badminton', description: 'Lightning-fast rallies and aerial agility.' },
  { id: 5, name: 'Athletics', description: 'Track and field sprints, hurdles, high jump and relays.' },
  { id: 6, name: 'Cricket', description: 'T20 inter-collegiate cricket tournament on the floodlit main ground.' },
  { id: 7, name: 'Kabaddi', description: 'High-octane mat kabaddi testing raw endurance and strategy.' },
  { id: 8, name: 'Lawn Tennis', description: 'Synthetic hard court singles and doubles championship.' },
  { id: 9, name: 'Squash', description: 'Glass-back court squash singles championship.' },
  { id: 10, name: 'Table Tennis', description: 'Indoor table tennis singles, doubles and team events.' },
  { id: 11, name: 'Volleyball', description: 'Outdoor floodlit court 6v6 volleyball championship.' },
  { id: 12, name: 'Powerlifting', description: 'Squat, bench press and deadlift across weight categories.' },
  { id: 13, name: 'Kho-Kho', description: 'Traditional tag sport on the outdoor clay arena.' },
  { id: 14, name: 'Chess', description: 'FIDE standard classical and rapid chess championship.' },
  { id: 15, name: 'Carrom', description: 'Singles and doubles on championship-grade boards.' },
];

/**
 * Visual treatment per sport. Sports listed here get a large feature card,
 * in this order; every other sport gets a compact tile.
 * `kind: 'photo'` = a photograph from public/images,
 * `kind: 'art'`   = a panel from the official poster.
 */
export const SPORT_ART = {
  basketball: { kind: 'photo', src: '/images/basketball-court.jpg', color: '#E0262B', ink: '#FFF8EC', pos: '40% 50%' },
  football: { kind: 'photo', src: '/images/football.jpg', color: '#1E63D6', ink: '#FFF8EC', pos: '50% 45%' },
  athletics: { kind: 'photo', src: '/images/athletics-track.jpg?v=2', color: '#C9862F', ink: '#FFF8EC', pos: '53% 55%' },
  volleyball: { kind: 'photo', src: '/images/volleyball.jpg', color: '#6A3FD1', ink: '#FFF8EC', pos: '50% 30%' },
  aquatics: { kind: 'photo', src: '/images/swimming.jpg', color: '#0FA3D6', ink: '#FFF8EC', pos: '50% 50%' },
  kabaddi: { kind: 'photo', src: '/images/kabbadi.jpg', color: '#EE6A23', ink: '#FFF8EC', pos: '50% 55%' },
  badminton: { kind: 'photo', src: '/images/badminton-court.jpg', color: '#1CB5E8', ink: '#FFF8EC', pos: '62% 55%' },
};

export const TILE_COLORS = ['#E0262B', '#1E63D6', '#C9862F', '#6A3FD1', '#0FA3D6', '#EE6A23', '#14213D', '#8B5CF6'];

/** Photographs and artwork already in the project, for the gallery. */
export const GALLERY = [
  { src: '/images/kabbadi.jpg', title: 'Kabaddi', note: 'On the grounds', kind: 'photo', area: 'a' },
  { src: '/images/volleyball.jpg', title: 'Volleyball', note: 'Serve', kind: 'photo', area: 'b' },
  { src: '/images/basketball.jpg', title: 'Basketball', note: 'On court', kind: 'photo', area: 'c' },
  { src: POSTER_ART.reach, title: 'ASMITA 2026', note: 'Poster art', kind: 'art', area: 'd' },
  { src: '/images/football.jpg', title: 'Football', note: 'Matchday', kind: 'photo', area: 'e' },
  { src: '/images/swimming.jpg', title: 'Aquatics', note: 'In the pool', kind: 'photo', area: 'f' },
  { src: '/images/cover.jpg', title: 'The beautiful game', note: 'Illustration', kind: 'art', area: 'g' },
];

/**
 * Past sponsors as recorded in the project's content data.
 * Logos are deliberately not used: the stored logo URLs are stock photos,
 * not the companies' marks, so names are set as wordmarks instead.
 */
export const PAST_SPONSORS = [
  { id: 1, name: 'PaisaWapas', category: 'Title Sponsor', website_url: 'https://www.paisawapas.com' },
  { id: 3, name: 'insightONe', category: 'Associate Sponsor', website_url: 'https://insightone.com' },
  { id: 2, name: 'Safe Express', category: 'Logistics Partner', website_url: 'https://www.safexpress.com' },
  { id: 4, name: 'NoticeBard', category: 'Media Partner', website_url: 'https://noticebard.com' },
  { id: 5, name: 'FirstToSports', category: 'Sports Equipment Partner', website_url: 'https://firsttosports.com' },
  { id: 6, name: 'Go4food', category: 'Food & Beverage Partner', website_url: 'https://go4food.in' },
];

/** Answers are drawn from the site plan (updations.md) and the poster — no invented policy. */
export const buildFaqs = (sports) => {
  const names = sports.map((s) => s.name);
  const list =
    names.length > 4 ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more` : names.join(', ');
  return [
    {
      q: 'What is ASMITA?',
      a: 'ASMITA is the annual inter-collegiate sports championship fest of IIIT Allahabad. University delegations come together for three days of competition across multiple sporting disciplines.',
    },
    {
      q: 'When and where is ASMITA 2026?',
      a: 'From 10 to 12 December 2026, on the IIIT Allahabad campus in Prayagraj. The campus location is on the map at the foot of every page.',
    },
    {
      q: 'Which sports are being played?',
      a: names.length
        ? `${names.length} disciplines are listed for this edition: ${list}. Open any sport on this page to go to its fixtures.`
        : 'Sporting disciplines for this edition will be listed here once published.',
    },
    {
      q: 'Where can I find the match timetable?',
      a: 'The Schedule page lists every sport and the full timetable: date, time, sport and the two sides. Opening a row takes you to that match.',
    },
    {
      q: 'How will live scores work?',
      a: 'Every game has its own Match page. While a game is on it shows the live score, and once it is over it shows the result.',
    },
    {
      q: 'How are colleges ranked?',
      a: 'Standings is the overall table: every college, with every sport added together. Opening a college shows the medals it won in each sport and the athletes in its contingent.',
    },
    {
      q: 'I am a visiting student. What happens on arrival day?',
      a: 'The Accommodation page walks you through arrival day: how to enter the campus, then the registration steps, in order.',
    },
  ];
};

export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Schedule', to: '/fixtures' },
  { label: 'Standings', to: '/leaderboard' },
  { label: 'Accommodation', to: '/accommodation' },
  { label: 'Contact', to: '#contact' },
];

export const slug = (name = '') => name.toLowerCase().replace(/[^a-z0-9]+/g, '');
