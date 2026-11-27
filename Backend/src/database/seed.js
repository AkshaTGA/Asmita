const db = require('./db');
const { hashPassword, validateAdminInput } = require('./admin_account');

async function runSeeds() {
  console.log('🌱 Seeding Asmita 2026 demo database with sports fest data...');

  // 1. Roles (Single primary role: admin)
  const roles = [
    { id: 1, name: 'admin', description: 'Administrator with full management access' },
    { id: 2, name: 'sports_coordinator', description: 'Sports coordinator access' },
    { id: 3, name: 'scorekeeper', description: 'Scorekeeper access' },
    { id: 4, name: 'result_approver', description: 'Result approver access' },
    { id: 5, name: 'registration_manager', description: 'Registration manager access' },
    { id: 6, name: 'accommodation_manager', description: 'Accommodation manager access' },
    { id: 7, name: 'auditor', description: 'Auditor access' },
    { id: 8, name: 'public_visitor', description: 'Standard visitor access' }
  ];

  // 2. Users
  // No accounts with built-in passwords are ever seeded. Real administrators are created with
  // `npm run admin:create` (see create_admin.js). For the in-memory sandbox/test adapter only,
  // an admin is created if ADMIN_EMAIL and ADMIN_PASSWORD are provided in the environment.
  const users = [];
  if (db.isMemoryMode && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    try {
      validateAdminInput({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
      users.push({
        id: 1,
        email: process.env.ADMIN_EMAIL.trim().toLowerCase(),
        password_hash: hashPassword(process.env.ADMIN_PASSWORD),
        full_name: 'Administrator',
        phone: null,
        role_id: 1,
        is_active: true
      });
    } catch (err) {
      console.warn('Sandbox admin not created:', err.message);
    }
  }

  // 3. Sports
  const sports = [
    {
      id: 1,
      name: 'Basketball',
      element: 'fire',
      description: 'High-intensity 5v5 court basketball tournament under the Fire Element banner.',
      rules_summary: '4 quarters of 10 minutes each. Shot clock 24 seconds.',
      min_players_per_team: 5,
      max_players_per_team: 12,
      scoring_type: 'points',
      icon: 'Flame',
      image_url: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 2,
      name: 'Football',
      element: 'earth',
      description: 'The ultimate turf showdown. 11v11 football embodying the steadfast Earth Element.',
      rules_summary: '2 halves of 45 minutes. Standard FIFA rules apply with 3 points for a win.',
      min_players_per_team: 11,
      max_players_per_team: 18,
      scoring_type: 'goals',
      icon: 'Shield',
      image_url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 3,
      name: 'Aquatics',
      element: 'water',
      description: 'Aquatic supremacy: Freestyle, Butterfly, Breaststroke, and Relay races.',
      rules_summary: 'Olympic 50m pool regulations. Electronic touch-pad timing.',
      min_players_per_team: 1,
      max_players_per_team: 8,
      scoring_type: 'timing',
      icon: 'Waves',
      image_url: 'https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 4,
      name: 'Badminton',
      element: 'air',
      description: 'Lightning-fast rallies and aerial agility under the Air Element.',
      rules_summary: 'Best of 3 sets to 21 points. Rally point scoring system.',
      min_players_per_team: 1,
      max_players_per_team: 4,
      scoring_type: 'sets',
      icon: 'Wind',
      image_url: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 5,
      name: 'Athletics',
      element: 'ether',
      description: 'Track and field sprints, hurdles, high jump, and relays representing boundless Space/Ether.',
      rules_summary: 'Standard World Athletics event metrics. Photo finish precision.',
      min_players_per_team: 1,
      max_players_per_team: 15,
      scoring_type: 'points',
      icon: 'Sparkles',
      image_url: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 6,
      name: 'Cricket',
      element: 'earth',
      description: 'T20 inter-collegiate cricket tournament on floodlit main ground.',
      rules_summary: '20 overs per side, ICC T20 standard rules.',
      min_players_per_team: 11,
      max_players_per_team: 16,
      scoring_type: 'runs',
      icon: 'Shield',
      image_url: 'https://images.unsplash.com/photo-1531415074868-036b1c575351?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 7,
      name: 'Kabaddi',
      element: 'fire',
      description: 'High-octane mat kabaddi tournament testing raw endurance and strategy.',
      rules_summary: '2 halves of 20 minutes each with Pro Kabaddi raid rules.',
      min_players_per_team: 7,
      max_players_per_team: 12,
      scoring_type: 'points',
      icon: 'Flame',
      image_url: 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 8,
      name: 'Lawn Tennis',
      element: 'air',
      description: 'Synthetic hard court singles and doubles championship.',
      rules_summary: 'Best of 3 sets, ITF tournament rules.',
      min_players_per_team: 1,
      max_players_per_team: 4,
      scoring_type: 'sets',
      icon: 'Wind',
      image_url: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 9,
      name: 'Squash',
      element: 'air',
      description: 'Glass-back court squash singles championship.',
      rules_summary: 'Best of 5 games to 11 points (PAR 11).',
      min_players_per_team: 1,
      max_players_per_team: 3,
      scoring_type: 'games',
      icon: 'Wind',
      image_url: 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 10,
      name: 'Table Tennis',
      element: 'air',
      description: 'Indoor table tennis singles, doubles, and team events.',
      rules_summary: 'Best of 5 games to 11 points, ITTF regulations.',
      min_players_per_team: 1,
      max_players_per_team: 4,
      scoring_type: 'games',
      icon: 'Wind',
      image_url: 'https://images.unsplash.com/photo-1609710228159-0fa9bd7c0827?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 11,
      name: 'Volleyball',
      element: 'fire',
      description: 'Outdoor floodlit court 6v6 volleyball championship.',
      rules_summary: 'Best of 5 sets (25 pts each, deciding 15 pts).',
      min_players_per_team: 6,
      max_players_per_team: 12,
      scoring_type: 'sets',
      icon: 'Flame',
      image_url: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 12,
      name: 'Powerlifting',
      element: 'fire',
      description: 'Squat, Bench Press, and Deadlift powerlifting contest across weight categories.',
      rules_summary: 'IPF weight categories and lifting standards.',
      min_players_per_team: 1,
      max_players_per_team: 6,
      scoring_type: 'weight',
      icon: 'Flame',
      image_url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 13,
      name: 'Kho-Kho',
      element: 'earth',
      description: 'Traditional tag sport on outdoor clay arena with official federation guidelines.',
      rules_summary: '2 innings of 9 minutes chasing/defending per team.',
      min_players_per_team: 9,
      max_players_per_team: 12,
      scoring_type: 'points',
      icon: 'Shield',
      image_url: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 14,
      name: 'Chess',
      element: 'ether',
      description: 'FIDE standard classical and rapid chess championship.',
      rules_summary: 'FIDE Swiss system with digital clocks (15m + 10s increment).',
      min_players_per_team: 1,
      max_players_per_team: 4,
      scoring_type: 'points',
      icon: 'Sparkles',
      image_url: 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 15,
      name: 'Carrom',
      element: 'ether',
      description: 'Carrom singles and doubles championship on championship-grade boards.',
      rules_summary: 'All-India Carrom Federation (AICF) board rules.',
      min_players_per_team: 1,
      max_players_per_team: 2,
      scoring_type: 'boards',
      icon: 'Sparkles',
      image_url: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=800&q=80'
    }
  ];

  // 4. Venues (Demo Campus Locations)
  const venues = [
    // Sports Venues
    {
      id: 1,
      name: 'Fire Arena',
      type: 'sports_venue',
      element: 'fire',
      sport_id: 1,
      description: 'Indoor wooden court facility with 1200 capacity seating and electronic scoreboards.',
      directions_from_entrance: 'From Main Entrance, walk straight 120m, take the first right past the central fountain.',
      latitude: 28.5450,
      longitude: 77.1925,
      image_url: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 2,
      name: 'Earth Ground',
      type: 'sports_venue',
      element: 'earth',
      sport_id: 2,
      description: 'FIFA regulation grass football stadium with floodlights and spectator bleachers.',
      directions_from_entrance: 'From Main Entrance, take the North boulevard straight for 250m.',
      latitude: 28.5470,
      longitude: 77.1950,
      image_url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 3,
      name: 'Water Court',
      type: 'sports_venue',
      element: 'water',
      sport_id: 3,
      description: 'Olympic-size 50m temperature-controlled 8-lane competition swimming pool.',
      directions_from_entrance: 'From Main Entrance, proceed 100m East, adjacent to the Medical Centre.',
      latitude: 28.5435,
      longitude: 77.1940,
      image_url: 'https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 4,
      name: 'Air Arena',
      type: 'sports_venue',
      element: 'air',
      sport_id: 4,
      description: 'Multi-court air-conditioned indoor complex dedicated to Badminton and Volleyball.',
      directions_from_entrance: 'From Main Entrance, take the West pathway past Block A for 150m.',
      latitude: 28.5460,
      longitude: 77.1905,
      image_url: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 5,
      name: 'Ether Stadium',
      type: 'sports_venue',
      element: 'ether',
      sport_id: 5,
      description: 'Synthetic 400m 8-lane running track with grandstand and central field arena.',
      directions_from_entrance: 'From Main Entrance, follow North-West promenade to the outer ring (350m).',
      latitude: 28.5485,
      longitude: 77.1915,
      image_url: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    // Fictional Demo Facilities
    {
      id: 6,
      name: 'Main Entrance',
      type: 'facility',
      element: null,
      sport_id: null,
      description: 'Grand Campus Gate & Welcome Point. All participants arrive and begin walkthrough here.',
      directions_from_entrance: 'Starting benchmark at the campus boundary road.',
      latitude: 28.5420,
      longitude: 77.1910,
      image_url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 7,
      name: 'Registration Desk',
      type: 'facility',
      element: null,
      sport_id: null,
      description: 'Fest credentials, biometric badge pickup, and delegation check-in counter.',
      directions_from_entrance: 'Located 40m straight inside the Main Entrance under the reception canopy.',
      latitude: 28.5428,
      longitude: 77.1918,
      image_url: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 8,
      name: 'Accommodation Block A',
      type: 'facility',
      element: null,
      sport_id: null,
      description: 'North Hostel Wing providing demo participant lodging with 250 beds and Wi-Fi.',
      directions_from_entrance: 'From Registration Desk, head Northwest along Maple walkway for 180m.',
      latitude: 28.5440,
      longitude: 77.1890,
      image_url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 9,
      name: 'Accommodation Block B',
      type: 'facility',
      element: null,
      sport_id: null,
      description: 'South Hostel Wing providing demo participant lodging with 250 beds and study lounge.',
      directions_from_entrance: 'From Block A, cross the West garden path (50m South).',
      latitude: 28.5445,
      longitude: 77.1880,
      image_url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 10,
      name: 'Food Court',
      type: 'facility',
      element: null,
      sport_id: null,
      description: 'Multi-cuisine athlete dining hall serving nutritious meals, snacks, and electrolyte stations.',
      directions_from_entrance: 'Take the central concourse 180m northeast from Main Entrance.',
      latitude: 28.5455,
      longitude: 77.1935,
      image_url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 11,
      name: 'Medical Centre',
      type: 'facility',
      element: null,
      sport_id: null,
      description: '24/7 sports physiotherapists, paramedics, first-aid response, and emergency ambulance bay.',
      directions_from_entrance: 'Located 90m East of the Main Entrance, beside Water Court.',
      latitude: 28.5430,
      longitude: 77.1930,
      image_url: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 12,
      name: 'Help Desk',
      type: 'facility',
      element: null,
      sport_id: null,
      description: 'Central inquiry kiosk for lost and found, transport queries, and general fest guidance.',
      directions_from_entrance: 'Directly adjacent to the Registration Desk in the Welcome Plaza.',
      latitude: 28.5425,
      longitude: 77.1920,
      image_url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    },
    {
      id: 13,
      name: 'Main Auditorium',
      type: 'facility',
      element: null,
      sport_id: null,
      description: 'Opening and closing ceremony hall, captain briefings, and cultural award nights.',
      directions_from_entrance: 'Follow the East avenue 220m past the food court.',
      latitude: 28.5465,
      longitude: 77.1945,
      image_url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80',
      status: 'active',
      is_active: true
    }
  ];

  // 5. Teams (Collegiate Teams representing different colleges across the 5 sports)
  const teams = [
    // Basketball (Fire)
    { id: 1, name: 'Ignis Blazers', short_code: 'IGN', sport_id: 1, college_name: 'National Tech Institute', captain_name: 'Aditya Rao', captain_contact: 'aditya.r@demo.edu', logo_url: '🔥', matches_played: 3, wins: 2, losses: 1, draws: 0, points: 6, gold_medals: 0, silver_medals: 0, bronze_medals: 0 },
    { id: 2, name: 'Vulcan Hawks', short_code: 'VLK', sport_id: 1, college_name: 'Imperial College of Engg', captain_name: 'Karan Shah', captain_contact: 'karan.s@demo.edu', logo_url: '🦅', matches_played: 3, wins: 3, losses: 0, draws: 0, points: 9, gold_medals: 1, silver_medals: 0, bronze_medals: 0 },
    { id: 3, name: 'Pyro Kings', short_code: 'PYR', sport_id: 1, college_name: 'St. Xavier Institute', captain_name: 'Rohan Mehra', captain_contact: 'rohan.m@demo.edu', logo_url: '👑', matches_played: 2, wins: 0, losses: 2, draws: 0, points: 0, gold_medals: 0, silver_medals: 0, bronze_medals: 0 },
    { id: 4, name: 'Sol Strikers', short_code: 'SOL', sport_id: 1, college_name: 'Apex University', captain_name: 'Dev Malik', captain_contact: 'dev.m@demo.edu', logo_url: '☀️', matches_played: 2, wins: 1, losses: 1, draws: 0, points: 3, gold_medals: 0, silver_medals: 1, bronze_medals: 0 },

    // Football (Earth)
    { id: 5, name: 'Terra Titans', short_code: 'TER', sport_id: 2, college_name: 'National Tech Institute', captain_name: 'Vikrant Roy', captain_contact: 'vikrant.r@demo.edu', logo_url: '🛡️', matches_played: 3, wins: 2, losses: 0, draws: 1, points: 7, gold_medals: 1, silver_medals: 0, bronze_medals: 0 },
    { id: 6, name: 'Gaia Warriors', short_code: 'GAI', sport_id: 2, college_name: 'Apex University', captain_name: 'Samar Patel', captain_contact: 'samar.p@demo.edu', logo_url: '🌱', matches_played: 3, wins: 1, losses: 1, draws: 1, points: 4, gold_medals: 0, silver_medals: 1, bronze_medals: 0 },
    { id: 7, name: 'Stone United', short_code: 'STN', sport_id: 2, college_name: 'Imperial College of Engg', captain_name: 'Tariq Khan', captain_contact: 'tariq.k@demo.edu', logo_url: '⛰️', matches_played: 2, wins: 1, losses: 1, draws: 0, points: 3, gold_medals: 0, silver_medals: 0, bronze_medals: 1 },
    { id: 8, name: 'Boulder FC', short_code: 'BLD', sport_id: 2, college_name: 'St. Xavier Institute', captain_name: 'Manish Das', captain_contact: 'manish.d@demo.edu', logo_url: '🪨', matches_played: 2, wins: 0, losses: 2, draws: 0, points: 0, gold_medals: 0, silver_medals: 0, bronze_medals: 0 },

    // Swimming (Water)
    { id: 9, name: 'Aqua Mariners', short_code: 'AQU', sport_id: 3, college_name: 'National Tech Institute', captain_name: 'Nikhil Sen', captain_contact: 'nikhil.s@demo.edu', logo_url: '🌊', matches_played: 2, wins: 2, losses: 0, draws: 0, points: 6, gold_medals: 2, silver_medals: 0, bronze_medals: 0 },
    { id: 10, name: 'Ocean Wave', short_code: 'OCN', sport_id: 3, college_name: 'Imperial College of Engg', captain_name: 'Arjun Nair', captain_contact: 'arjun.n@demo.edu', logo_url: '💧', matches_played: 2, wins: 1, losses: 1, draws: 0, points: 3, gold_medals: 0, silver_medals: 2, bronze_medals: 0 },
    { id: 11, name: 'Hydro Rapids', short_code: 'HYD', sport_id: 3, college_name: 'Apex University', captain_name: 'Kavita Iyer', captain_contact: 'kavita.i@demo.edu', logo_url: '⚡', matches_played: 2, wins: 1, losses: 1, draws: 0, points: 3, gold_medals: 0, silver_medals: 0, bronze_medals: 1 },
    { id: 12, name: 'Coral Surge', short_code: 'CRL', sport_id: 3, college_name: 'St. Xavier Institute', captain_name: 'Sanya Gupta', captain_contact: 'sanya.g@demo.edu', logo_url: '🪸', matches_played: 2, wins: 0, losses: 2, draws: 0, points: 0, gold_medals: 0, silver_medals: 0, bronze_medals: 1 },

    // Badminton (Air)
    { id: 13, name: 'Zephyr Strikers', short_code: 'ZEP', sport_id: 4, college_name: 'Imperial College of Engg', captain_name: 'Pooja Bhat', captain_contact: 'pooja.b@demo.edu', logo_url: '🏸', matches_played: 2, wins: 2, losses: 0, draws: 0, points: 6, gold_medals: 1, silver_medals: 0, bronze_medals: 0 },
    { id: 14, name: 'Aero Falcons', short_code: 'AER', sport_id: 4, college_name: 'National Tech Institute', captain_name: 'Sneha Jain', captain_contact: 'sneha.j@demo.edu', logo_url: '🌪️', matches_played: 2, wins: 1, losses: 1, draws: 0, points: 3, gold_medals: 0, silver_medals: 1, bronze_medals: 0 },
    { id: 15, name: 'Mist Shuttlers', short_code: 'MST', sport_id: 4, college_name: 'Apex University', captain_name: 'Farhan Ali', captain_contact: 'farhan.a@demo.edu', logo_url: '🌫️', matches_played: 2, wins: 1, losses: 1, draws: 0, points: 3, gold_medals: 0, silver_medals: 0, bronze_medals: 1 },
    { id: 16, name: 'Gale Aces', short_code: 'GAL', sport_id: 4, college_name: 'St. Xavier Institute', captain_name: 'Aakash Roy', captain_contact: 'aakash.r@demo.edu', logo_url: '💨', matches_played: 2, wins: 0, losses: 2, draws: 0, points: 0, gold_medals: 0, silver_medals: 0, bronze_medals: 0 },

    // Athletics (Ether)
    { id: 17, name: 'Aether Comets', short_code: 'AET', sport_id: 5, college_name: 'National Tech Institute', captain_name: 'Pranav Joshi', captain_contact: 'pranav.j@demo.edu', logo_url: '☄️', matches_played: 3, wins: 2, losses: 1, draws: 0, points: 6, gold_medals: 2, silver_medals: 1, bronze_medals: 0 },
    { id: 18, name: 'Astral Sprinters', short_code: 'AST', sport_id: 5, college_name: 'Imperial College of Engg', captain_name: 'Harish R', captain_contact: 'harish.r@demo.edu', logo_url: '✨', matches_played: 3, wins: 2, losses: 1, draws: 0, points: 6, gold_medals: 1, silver_medals: 1, bronze_medals: 1 },
    { id: 19, name: 'Cosmos Flyers', short_code: 'CSM', sport_id: 5, college_name: 'Apex University', captain_name: 'Meera Menon', captain_contact: 'meera.m@demo.edu', logo_url: '🌌', matches_played: 2, wins: 1, losses: 1, draws: 0, points: 3, gold_medals: 0, silver_medals: 1, bronze_medals: 1 },
    { id: 20, name: 'Stellar Racers', short_code: 'STL', sport_id: 5, college_name: 'St. Xavier Institute', captain_name: 'Anand K', captain_contact: 'anand.k@demo.edu', logo_url: '⭐', matches_played: 2, wins: 0, losses: 2, draws: 0, points: 0, gold_medals: 0, silver_medals: 0, bronze_medals: 1 }
  ];

  // 6. Matches
  const now = new Date();
  const pastHour = new Date(now.getTime() - 3600000).toISOString();
  const nextHour = new Date(now.getTime() + 3600000).toISOString();
  const tomorrow = new Date(now.getTime() + 86400000).toISOString();
  const yesterday = new Date(now.getTime() - 86400000).toISOString();

  const matches = [
    // 1 LIVE Match: Basketball at Fire Arena
    {
      id: 1,
      sport_id: 1,
      team_a_id: 1, // Ignis Blazers
      team_b_id: 2, // Vulcan Hawks
      venue_id: 1, // Fire Arena
      scheduled_start: pastHour,
      scheduled_end: nextHour,
      status: 'LIVE',
      current_score_a: '68',
      current_score_b: '72',
      score_details: {
        quarter: 'Q4',
        timeRemaining: '02:45',
        foulsA: 4,
        foulsB: 3,
        quarterScores: { Q1: '18-20', Q2: '16-18', Q3: '22-19', Q4: '12-15' }
      },
      winner_team_id: null,
      round_name: 'Finals (Demo)',
      last_score_update: new Date().toISOString()
    },
    // 1 LIVE Match: Football at Earth Ground
    {
      id: 2,
      sport_id: 2,
      team_a_id: 5, // Terra Titans
      team_b_id: 6, // Gaia Warriors
      venue_id: 2, // Earth Ground
      scheduled_start: pastHour,
      scheduled_end: nextHour,
      status: 'LIVE',
      current_score_a: '1',
      current_score_b: '1',
      score_details: {
        half: '2nd Half',
        minute: "78'",
        yellowCardsA: 1,
        yellowCardsB: 2,
        scorers: ['Terra: Roy 34\'', 'Gaia: Patel 58\'']
      },
      winner_team_id: null,
      round_name: 'Semi-Final 1 (Demo)',
      last_score_update: new Date().toISOString()
    },
    // COMPLETED Match: Badminton at Air Arena (Approved result)
    {
      id: 3,
      sport_id: 4,
      team_a_id: 13, // Zephyr Strikers
      team_b_id: 14, // Aero Falcons
      venue_id: 4, // Air Arena
      scheduled_start: yesterday,
      scheduled_end: pastHour,
      status: 'COMPLETED',
      current_score_a: '2',
      current_score_b: '1',
      score_details: { sets: ['21-18', '19-21', '21-15'], durationMinutes: 52 },
      winner_team_id: 13,
      round_name: 'Quarter-Final 2 (Demo)',
      last_score_update: yesterday
    },
    // COMPLETED Match: Swimming at Water Court (Pending result approval)
    {
      id: 4,
      sport_id: 3,
      team_a_id: 9, // Aqua Mariners
      team_b_id: 10, // Ocean Wave
      venue_id: 3, // Water Court
      scheduled_start: yesterday,
      scheduled_end: pastHour,
      status: 'COMPLETED',
      current_score_a: '3:42.15',
      current_score_b: '3:45.80',
      score_details: { event: '4x100m Medley Relay', gold: 'Aqua Mariners', silver: 'Ocean Wave' },
      winner_team_id: 9,
      round_name: 'Medley Relay Final (Demo)',
      last_score_update: yesterday
    },
    // UPCOMING Match: Athletics at Ether Stadium
    {
      id: 5,
      sport_id: 5,
      team_a_id: 17, // Aether Comets
      team_b_id: 18, // Astral Sprinters
      venue_id: 5, // Ether Stadium
      scheduled_start: tomorrow,
      scheduled_end: new Date(now.getTime() + 90000000).toISOString(),
      status: 'UPCOMING',
      current_score_a: '0',
      current_score_b: '0',
      score_details: { trackEvent: '400m Sprint Finals', heatsCompleted: true },
      winner_team_id: null,
      round_name: 'Grand Championship Track Meet (Demo)',
      last_score_update: now.toISOString()
    },
    // UPCOMING Match: Basketball at Fire Arena
    {
      id: 6,
      sport_id: 1,
      team_a_id: 3, // Pyro Kings
      team_b_id: 4, // Sol Strikers
      venue_id: 1, // Fire Arena
      scheduled_start: tomorrow,
      scheduled_end: new Date(now.getTime() + 93600000).toISOString(),
      status: 'UPCOMING',
      current_score_a: '0',
      current_score_b: '0',
      score_details: {},
      winner_team_id: null,
      round_name: 'Bronze Medal Match (Demo)',
      last_score_update: now.toISOString()
    }
  ];

  // 7. Results
  const results = [
    {
      id: 1,
      match_id: 3,
      final_score_a: '2',
      final_score_b: '1',
      winner_team_id: 13,
      is_draw: false,
      submitted_by: null,
      approved_by: null,
      approval_status: 'APPROVED',
      remarks: 'Thrilling 3-setter. Officially verified by chief umpire.',
      submitted_at: yesterday,
      reviewed_at: yesterday
    },
    {
      id: 2,
      match_id: 4,
      final_score_a: '3:42.15',
      final_score_b: '3:45.80',
      winner_team_id: 9,
      is_draw: false,
      submitted_by: null,
      approved_by: null,
      approval_status: 'PENDING',
      remarks: 'Touchpad timing logs submitted. Awaiting result committee signoff.',
      submitted_at: pastHour,
      reviewed_at: null
    }
  ];

  // 8. Leaderboard Scoring Rules
  const leaderboardRules = [
    {
      id: 1,
      rule_name: 'Asmita 2026 Official Tournament Rule',
      win_points: 3,
      draw_points: 1,
      loss_points: 0,
      gold_points: 10,
      silver_points: 7,
      bronze_points: 5,
      tie_breaker_order: 'points,gold_medals,wins',
      is_active: true
    }
  ];

  // 9. Timeline Events
  
  const defaultEvents = [
    {
      id: 1,
      title: 'Asmita 2026 Grand Opening Ceremony & Torch Relay',
      description: 'Lighting of the Five Element Flame with all team contingents marching in Ether Stadium.',
      date: 'Day 1 - Dec 10',
      time: '10:00 AM',
      venue: 'Main Campus Stadium',
      image_url: '/images/cover.jpg',
      status: 'Upcoming',
      category: 'Ceremony'
    },
    {
      id: 2,
      title: 'Five Elements Cultural Night & DJ Arena',
      description: 'Grand cultural evening featuring musical performances, light show, and DJ night.',
      date: 'Day 2 - Dec 11',
      time: '07:00 PM',
      venue: 'Main Auditorium Ground',
      image_url: '/images/cover.jpg',
      status: 'Upcoming',
      category: 'Cultural'
    },
    {
      id: 3,
      title: 'Closing Ceremony & Trophy Presentation',
      description: 'Awarding the Asmita 2026 Overall Championship Shield and Medals.',
      date: 'Day 3 - Dec 12',
      time: '05:00 PM',
      venue: 'Main Athletic Arena',
      image_url: '/images/cover.jpg',
      status: 'Upcoming',
      category: 'Ceremony'
    }
  ];

  const timelineEvents = [
    {
      id: 1,
      title: 'Asmita 2026 Grand Opening Ceremony & Torch Relay',
      description: 'Lighting of the Five Element Flame with all team contingents marching in Ether Stadium.',
      venue_id: 5,
      sport_id: null,
      event_category: 'Ceremony',
      start_time: yesterday,
      end_time: pastHour,
      status: 'COMPLETED',
      is_published: true
    },
    {
      id: 2,
      title: 'Basketball Championship Final (Fire Arena)',
      description: 'High-octane showdown between Ignis Blazers and Vulcan Hawks.',
      venue_id: 1,
      sport_id: 1,
      event_category: 'Match',
      start_time: pastHour,
      end_time: nextHour,
      status: 'IN_PROGRESS',
      is_published: true
    },
    {
      id: 3,
      title: 'Football Semi-Final 1 (Earth Ground)',
      description: 'Terra Titans clash with Gaia Warriors on the grass turf.',
      venue_id: 2,
      sport_id: 2,
      event_category: 'Match',
      start_time: pastHour,
      end_time: nextHour,
      status: 'IN_PROGRESS',
      is_published: true
    },
    {
      id: 4,
      title: 'Athletics 400m Track Grand Sprint (Ether Stadium)',
      description: 'Championship final sprints with photo finish precision.',
      venue_id: 5,
      sport_id: 5,
      event_category: 'Match',
      start_time: tomorrow,
      end_time: new Date(now.getTime() + 90000000).toISOString(),
      status: 'SCHEDULED',
      is_published: true
    },
    {
      id: 5,
      title: 'Closing Ceremony & Trophy Presentation',
      description: 'Awarding the Asmita 2026 Overall Championship Shield.',
      venue_id: 13,
      sport_id: null,
      event_category: 'Ceremony',
      start_time: new Date(now.getTime() + 172800000).toISOString(),
      end_time: new Date(now.getTime() + 180000000).toISOString(),
      status: 'SCHEDULED',
      is_published: true
    }
  ];

  // 10. Accommodation Blocks
  const accommodationBlocks = [
    {
      id: 1,
      name: 'Accommodation Block A - North Wing',
      venue_id: 8,
      gender: 'Boys',
      capacity: 250,
      allocated: 185,
      check_in_time: '08:00 AM - 08:00 PM',
      check_out_time: '11:00 AM',
      amenities: ['High-speed Wi-Fi', '24x7 Hot Water', 'Filtered Drinking Water', 'Locker & Wardrobe', 'Physiotherapy Room', 'Emergency First Aid'],
      instructions: 'Please present your team registration QR pass at the entrance counter. Demo room keys are dispensed upon badge scan.',
      contact_person: 'Mr. Arvind Saxena (Hostel Warden)',
      contact_phone: '+91 98765 00001 (Demo Number)',
      is_published: true
    },
    {
      id: 2,
      name: 'Accommodation Block B - South Wing',
      venue_id: 9,
      gender: 'Girls',
      capacity: 250,
      allocated: 160,
      check_in_time: '08:00 AM - 08:00 PM',
      check_out_time: '11:00 AM',
      amenities: ['High-speed Wi-Fi', '24x7 Security & CCTV', 'Hot Water', 'Filtered Drinking Water', 'Recreation Lounge', 'Doctor-on-call'],
      instructions: 'Luggage drop facility available at the ground floor lobby. Curfew for participants is 10:30 PM.',
      contact_person: 'Dr. Sunita Sharma (Hostel Warden)',
      contact_phone: '+91 98765 00002 (Demo Number)',
      is_published: true
    }
  ];

  // 11. Accommodation Steps (Interactive Step-by-Step Walkthrough matching 7.2)
  const accommodationSteps = [
    {
      id: 1,
      step_number: 1,
      title: 'Start at the Main Entrance',
      description: 'Welcome to the Asmita 2026 Demo Campus! Arrive through the main campus arches. Security volunteers are stationed here to guide arriving teams and vehicles.',
      start_facility_id: 6,
      destination_facility_id: 6,
      distance_meters: 0,
      estimated_minutes: 0,
      landmarks: 'Welcome Banner Arch, Security Checkpoint, Parking Bay',
      image_url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=800&q=80',
      is_published: true
    },
    {
      id: 2,
      step_number: 2,
      title: 'Find the Registration Desk',
      description: 'Proceed 40 meters straight into the Welcome Plaza. Present your institutional letter and collect your official Asmita 2026 credential badges, wristbands, and fest kits.',
      start_facility_id: 6,
      destination_facility_id: 7,
      distance_meters: 40,
      estimated_minutes: 1,
      landmarks: 'Central Plaza Fountain, Glass Registration Canopy',
      image_url: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80',
      is_published: true
    },
    {
      id: 3,
      step_number: 3,
      title: 'Follow the Campus Path',
      description: 'Take the scenic pedestrian avenue towards the residential zone. Clear Asmita 2026 wayfinding signage marks the route with color-coded directional banners.',
      start_facility_id: 7,
      destination_facility_id: 8,
      distance_meters: 150,
      estimated_minutes: 3,
      landmarks: 'Maple Tree Avenue, Cycle Track, Information Kiosk',
      image_url: 'https://images.unsplash.com/photo-1519452635265-7b1fbfd1e4e0?auto=format&fit=crop&w=800&q=80',
      is_published: true
    },
    {
      id: 4,
      step_number: 4,
      title: 'Reach Accommodation Block A or B',
      description: 'Arrive at the residential quadrangle. Block A (North) accommodates male contingents and Block B (South) accommodates female contingents and official chaperones.',
      start_facility_id: 8,
      destination_facility_id: 9,
      distance_meters: 50,
      estimated_minutes: 1,
      landmarks: 'Residential Courtyard, Badminton Practice Court',
      image_url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
      is_published: true
    },
    {
      id: 5,
      step_number: 5,
      title: 'Complete Demo Check-in',
      description: 'Check in at the hostel reception desk. Verify your biometric ID, sign the demo room register, and collect your access card and linen package.',
      start_facility_id: 8,
      destination_facility_id: 8,
      distance_meters: 10,
      estimated_minutes: 2,
      landmarks: 'Hostel Reception Counter, Keycard Dispenser',
      image_url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      is_published: true
    },
    {
      id: 6,
      step_number: 6,
      title: 'Find Your Room',
      description: 'Use the elevator or staircase to your allocated floor. Floors are clearly divided into team wings with luggage storage areas and quiet study/briefing zones.',
      start_facility_id: 8,
      destination_facility_id: 8,
      distance_meters: 25,
      estimated_minutes: 2,
      landmarks: 'Elevator Lobby, Wing Signage, Common Room',
      image_url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
      is_published: true
    },
    {
      id: 7,
      step_number: 7,
      title: 'Explore Nearby Facilities',
      description: 'Familiarize yourself with campus amenities: Food Court (150m East), Medical Centre (100m South), and Help Desk (Welcome Plaza). You are now ready for the arena!',
      start_facility_id: 8,
      destination_facility_id: 10,
      distance_meters: 180,
      estimated_minutes: 4,
      landmarks: 'Food Court Concourse, 24x7 Ambulance Bay, Gym',
      image_url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      is_published: true
    }
  ];

  // 12. Announcements
  const announcements = [
    {
      id: 1,
      title: 'Welcome to Asmita 2026 — Annual Sports Fest of IIIT Allahabad',
      content: 'We welcome all 20 collegiate delegations to our demo campus. Please review your schedules and ensure captains attend the mandatory briefing at the Main Auditorium at 5:00 PM.',
      category: 'General',
      priority: 'HIGH',
      venue_id: 13,
      sport_id: null,
      match_id: null,
      is_published: true,
      publish_date: yesterday,
      expiry_date: null
    },
    {
      id: 2,
      title: 'Weather Update: Clear Skies Forecasted for Track & Field Events',
      content: 'The meteorological department confirms ideal dry conditions for tomorrow\'s 400m sprint championships at Ether Stadium. Hydration points have been doubled.',
      category: 'Weather',
      priority: 'NORMAL',
      venue_id: 5,
      sport_id: 5,
      match_id: 5,
      is_published: true,
      publish_date: now.toISOString(),
      expiry_date: null
    },
    {
      id: 3,
      title: 'Basketball Finals: Doors Open at Fire Arena',
      content: 'Spectator entry for the Ignis Blazers vs Vulcan Hawks championship clash is now open. Please adhere to student section seating protocols.',
      category: 'Schedule',
      priority: 'URGENT',
      venue_id: 1,
      sport_id: 1,
      match_id: 1,
      is_published: true,
      publish_date: now.toISOString(),
      expiry_date: null
    }
  ];

  // 13. Audit Logs
  const auditLogs = [
    {
      id: 1,
      user_id: 1,
      action: 'SYSTEM_SEED',
      entity: 'SYSTEM',
      entity_id: 1,
      details: { message: 'Initialized Asmita 2026 sports fest demo dataset' },
      ip_address: '127.0.0.1',
      created_at: now.toISOString()
    },
    {
      id: 2,
      user_id: 3,
      action: 'UPDATE_SCORE',
      entity: 'MATCH',
      entity_id: 1,
      details: { score_a: '68', score_b: '72', quarter: 'Q4' },
      ip_address: '127.0.0.1',
      created_at: now.toISOString()
    }
  ];

  // 7 Quick Page Modifiers Content for Asmita Sports Fest
  const siteContent = [
    { key: 'site_title', section: 'general', label: 'Site Title', value: "Asmita 2026 — Annual Sports Fest of IIIT Allahabad" },
    { key: 'site_tagline', section: 'general', label: 'Tagline', value: 'Divided by Games, United by Asmita' },
    { key: 'hero_title', section: 'hero', label: 'Hero Title', value: 'Asmita 2026' },
    { key: 'hero_subtitle', section: 'hero', label: 'Hero Subtitle', value: 'The Annual Sports Fest of IIIT Allahabad. December 10–12, 2026. Divided by Games, United by Asmita.' },
    { key: 'about_text', section: 'about', label: 'About Fest', value: 'Asmita is the Annual Sports Fest of IIIT Allahabad, scheduled for December 10–12, 2026. As one of the largest sports fests in India, it is a medium to promote sports and healthy sportsmanship across 15 sports disciplines.' },
    { key: 'contact_email', section: 'contact', label: 'Contact Email', value: 'asmita@iiita.ac.in' },
    { key: 'contact_phone', section: 'contact', label: 'Contact Phone', value: '+91 82698 89990 / +91 84206 34559 / +91 77428 49007' },
    { key: 'contact_address', section: 'contact', label: 'Address', value: 'Asmita Headquarters, IIIT-Allahabad, Devghat Jhalwa, Prayagraj, Uttar Pradesh - 211015' },
    { key: 'admin_email', section: 'admin', label: 'Admin Contact', value: 'osc@iiita.ac.in' }
  ];

  const speakers = [
    {
      id: 1,
      name: 'Dr. P. Nagabhushan',
      role: 'Patron & Director, IIIT Allahabad',
      bio: 'Leading scholar and institutional administrator dedicated to empowering youth through national collegiate athletics.',
      image_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      topic: 'Sportsmanship & Discipline in Higher Education',
      display_order: 1,
      is_active: true
    },
    {
      id: 2,
      name: 'Harsh Meena',
      role: 'Overall Coordinator, Asmita 2026',
      bio: 'Student athlete and chief organizer orchestrating the 2026 edition of Asmita sports fest.',
      image_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      topic: 'Collegiate Leadership and Team Athletics',
      display_order: 2,
      is_active: true
    },
    {
      id: 3,
      name: 'Hritik Chauhan',
      role: 'Chief Coordinator, Sports Council (SPIRITS)',
      bio: 'Steering the technical tournament committees, referee councils, and inter-IIIT sports meets.',
      image_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      topic: 'Modern Sports Infrastructure & Logistics',
      display_order: 3,
      is_active: true
    }
  ];

  const sponsors = [
    {
      id: 1,
      name: 'PaisaWapas',
      category: 'Title Sponsor',
      logo_url: 'https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?auto=format&fit=crop&w=400&q=80',
      website_url: 'https://www.paisawapas.com',
      display_order: 1,
      is_active: true
    },
    {
      id: 2,
      name: 'Safe Express',
      category: 'Logistics Partner',
      logo_url: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=400&q=80',
      website_url: 'https://www.safexpress.com',
      display_order: 2,
      is_active: true
    },
    {
      id: 3,
      name: 'insightONe',
      category: 'Associate Sponsor',
      logo_url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=400&q=80',
      website_url: 'https://insightone.com',
      display_order: 3,
      is_active: true
    },
    {
      id: 4,
      name: 'NoticeBard',
      category: 'Media Partner',
      logo_url: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=400&q=80',
      website_url: 'https://noticebard.com',
      display_order: 4,
      is_active: true
    },
    {
      id: 5,
      name: 'FirstToSports',
      category: 'Sports Equipment Partner',
      logo_url: 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=400&q=80',
      website_url: 'https://firsttosports.com',
      display_order: 5,
      is_active: true
    },
    {
      id: 6,
      name: 'Go4food',
      category: 'Food & Beverage Partner',
      logo_url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80',
      website_url: 'https://go4food.in',
      display_order: 6,
      is_active: true
    }
  ];

  const scheduleSlots = [
    {
      id: 1,
      title: 'Grand Inauguration & Torch Lighting',
      sport_category: 'Ceremony',
      event_date: 'Day 1 - March 15',
      start_time: '09:00 AM',
      end_time: '11:00 AM',
      venue: 'Main Athletic Arena',
      description: 'Official March Past of all collegiate delegations and lighting of the fest cauldron.'
    },
    {
      id: 2,
      title: 'Basketball Championship League Match',
      sport_category: 'Basketball',
      event_date: 'Day 1 - March 15',
      start_time: '11:30 AM',
      end_time: '02:00 PM',
      venue: 'Outdoor Basketball Complex',
      description: 'Inter-IIIT League fixtures featuring top collegiate basketball teams.'
    },
    {
      id: 3,
      title: 'Football Quarter-Final Clash',
      sport_category: 'Football',
      event_date: 'Day 2 - March 16',
      start_time: '03:00 PM',
      end_time: '05:00 PM',
      venue: 'Football Turf Ground',
      description: 'High-stakes knockout battle for semifinals entry.'
    },
    {
      id: 4,
      title: 'Badminton Men\'s & Women\'s Singles',
      sport_category: 'Badminton',
      event_date: 'Day 2 - March 16',
      start_time: '10:00 AM',
      end_time: '01:00 PM',
      venue: 'SAC Indoor Sports Complex',
      description: 'Round of 16 and Quarterfinals.'
    },
    {
      id: 5,
      title: 'Swimming Aquatics 50m Sprint Heats',
      sport_category: 'Swimming',
      event_date: 'Day 3 - March 17',
      start_time: '08:30 AM',
      end_time: '12:00 PM',
      venue: 'Olympic Standard Pool',
      description: 'Timed heats and medal podium races.'
    },
    {
      id: 6,
      title: 'Closing Ceremony & Shield Presentation',
      sport_category: 'Ceremony',
      event_date: 'Day 3 - March 17',
      start_time: '06:00 PM',
      end_time: '08:30 PM',
      venue: 'Main Auditorium',
      description: 'Awarding the coveted Asmita Overall Championship Shield.'
    }
  ];

  const teamMembers = [
    {
      id: 1,
      name: 'Rehan Farishta',
      role: 'President, Sports Council',
      phone: '+91 82698 89990',
      email: 'iit2024267@iiita.ac.in',
      image_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      social_link: '',
      display_order: 1
    },
    {
      id: 2,
      name: 'Ayush Anand',
      role: 'Overall Coordinator',
      phone: '+91 84206 34559',
      email: 'iit2024246@iiita.ac.in',
      image_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      social_link: '',
      display_order: 2
    },
    {
      id: 3,
      name: 'Himanshu Sharma',
      role: 'Overall Coordinator',
      phone: '+91 77428 49007',
      email: 'imb2025021@iiita.ac.in',
      image_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      social_link: '',
      display_order: 3
    },
    {
      id: 4,
      name: 'Akshay Kumar',
      role: 'Hospitality Coordinator',
      phone: '+91 74494 01773',
      email: 'iit2024204@iiita.ac.in',
      image_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
      social_link: '',
      display_order: 4
    },
    {
      id: 5,
      name: 'Sudhanshu',
      role: 'PR Coordinator',
      phone: '+91 98919 07290',
      email: 'iit2024081@iiita.ac.in',
      image_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
      social_link: '',
      display_order: 5
    }
  ];

  const registrationCards = [
    {
      id: 1,
      title: 'Official 3-Day Contingent Pass (Stay + Food + Transport)',
      event_name: 'All Events (Contingent)',
      team_size: 'Contingent / Squad',
      fee: '₹ 2,100 + GST / Person',
      deadline: 'Dec 05, 2026',
      registration_url: '/sports',
      description: 'Official 3-Day Pass as per ASMITA_26_Invitation.pdf. Includes 3 days accommodation, 3 days food, welcome goodies, and local transport.',
      is_open: true
    },
    {
      id: 2,
      title: 'Official 3-Day Participant Pass (Refreshments + Kit)',
      event_name: 'All Events (Direct Entry)',
      team_size: 'Individual / Squad',
      fee: '₹ 750 + GST / Person',
      deadline: 'Dec 05, 2026',
      registration_url: '/sports',
      description: 'Official 3-Day Pass as per local_ASMITA_26_INVITATION.pdf. Includes welcome goodies, refreshments, trophies, medals, and more.',
      is_open: true
    }
  ];

  const infoCards = [
    {
      id: 1,
      title: 'Campus Accommodations',
      category: 'Facilities',
      badge_text: 'Hostel A & B',
      content: 'Separate air-cooled hostel wings allocated for visiting boys and girls contingents with 24x7 security, Wi-Fi, and hot water.',
      link_url: '/accommodation',
      display_order: 1
    },
    {
      id: 2,
      title: 'Prize Pool & Medals',
      category: 'Awards',
      badge_text: '₹2,50,000+',
      content: 'Cash prizes, gold, silver, and bronze elemental medals awarded across all disciplines, plus the coveted Asmita Championship Shield.',
      link_url: '/leaderboard',
      display_order: 2
    },
    {
      id: 3,
      title: 'Sports Rulebook 2026',
      category: 'Rules',
      badge_text: 'Official',
      content: 'Comprehensive guideline document covering athlete eligibility, match formats, tie-breaker criteria, and disciplinary conduct.',
      link_url: '/sports',
      display_order: 3
    },
    {
      id: 4,
      title: 'Medical & Emergency Support',
      category: 'Safety',
      badge_text: '24x7 Ready',
      content: 'On-campus health center staffed with medical officers, physiotherapists, and an ambulance on standby throughout all matches.',
      link_url: '/contact',
      display_order: 4
    }
  ];

  // Populate memory storage directly (preserving any runtime updates)
  if (!db.memoryStorage.roles || db.memoryStorage.roles.length === 0) db.memoryStorage.roles = roles;
  if (!db.memoryStorage.users || db.memoryStorage.users.length === 0) db.memoryStorage.users = users;
  if (!db.memoryStorage.sports || db.memoryStorage.sports.length === 0) db.memoryStorage.sports = sports;
  if (!db.memoryStorage.venues || db.memoryStorage.venues.length === 0) db.memoryStorage.venues = venues;
  if (!db.memoryStorage.teams || db.memoryStorage.teams.length === 0) db.memoryStorage.teams = teams;
  if (!db.memoryStorage.matches || db.memoryStorage.matches.length === 0) db.memoryStorage.matches = matches;
  if (!db.memoryStorage.results || db.memoryStorage.results.length === 0) db.memoryStorage.results = results;
  if (!db.memoryStorage.leaderboard_rules || db.memoryStorage.leaderboard_rules.length === 0) db.memoryStorage.leaderboard_rules = leaderboardRules;
  if (!db.memoryStorage.events || db.memoryStorage.events.length === 0) db.memoryStorage.events = defaultEvents;
  if (!db.memoryStorage.timeline_events || db.memoryStorage.timeline_events.length === 0) db.memoryStorage.timeline_events = timelineEvents;
  if (!db.memoryStorage.accommodation_blocks || db.memoryStorage.accommodation_blocks.length === 0) db.memoryStorage.accommodation_blocks = accommodationBlocks;
  if (!db.memoryStorage.accommodation_steps || db.memoryStorage.accommodation_steps.length === 0) db.memoryStorage.accommodation_steps = accommodationSteps;
  if (!db.memoryStorage.announcements || db.memoryStorage.announcements.length === 0) db.memoryStorage.announcements = announcements;
  if (!db.memoryStorage.audit_logs || db.memoryStorage.audit_logs.length === 0) db.memoryStorage.audit_logs = auditLogs;
  if (!db.memoryStorage.site_content || db.memoryStorage.site_content.length === 0) db.memoryStorage.site_content = siteContent;
  if (!db.memoryStorage.speakers || db.memoryStorage.speakers.length === 0) db.memoryStorage.speakers = speakers;
  if (!db.memoryStorage.sponsors || db.memoryStorage.sponsors.length === 0) db.memoryStorage.sponsors = sponsors;
  if (!db.memoryStorage.schedule_slots || db.memoryStorage.schedule_slots.length === 0) db.memoryStorage.schedule_slots = scheduleSlots;
  if (!db.memoryStorage.team_members || db.memoryStorage.team_members.length === 0) db.memoryStorage.team_members = teamMembers;
  if (!db.memoryStorage.registration_cards || db.memoryStorage.registration_cards.length === 0) db.memoryStorage.registration_cards = registrationCards;
  if (!db.memoryStorage.info_cards || db.memoryStorage.info_cards.length === 0) db.memoryStorage.info_cards = infoCards;

  db.memoryStorage._counters = {
    roles: roles.length,
    users: users.length,
    sports: sports.length,
    venues: venues.length,
    teams: teams.length,
    matches: matches.length,
    results: results.length,
    leaderboard_rules: 1,
    timeline_events: timelineEvents.length,
    accommodation_blocks: accommodationBlocks.length,
    accommodation_steps: accommodationSteps.length,
    announcements: announcements.length,
    audit_logs: auditLogs.length,
    site_content: siteContent.length,
    speakers: speakers.length,
    sponsors: sponsors.length,
    schedule_slots: scheduleSlots.length,
    team_members: teamMembers.length,
    registration_cards: registrationCards.length,
    info_cards: infoCards.length
  };

  // If connected to a real PostgreSQL database, execute SQL inserts
  if (!db.isMemoryMode) {
    try {
      console.log('Inserting seed records into PostgreSQL...');
      for (const r of roles) {
        if (db.isMemoryMode) break;
        await db.query(
          'INSERT INTO roles (id, name, description) VALUES ($1, $2, $3) ON CONFLICT (name) DO NOTHING',
          [r.id, r.name, r.description]
        );
      }
      // Users are intentionally not seeded into PostgreSQL (use `npm run admin:create`).
      if (!db.isMemoryMode) {
        for (const sc of siteContent) {
          if (db.isMemoryMode) break;
          await db.query(
            'INSERT INTO site_content (key, section, value, label) VALUES ($1, $2, $3, $4) ON CONFLICT (key) DO NOTHING',
            [sc.key, sc.section, sc.value, sc.label]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const sp of speakers) {
          if (db.isMemoryMode) break;
          await db.query(
            'INSERT INTO speakers (id, name, role, bio, image_url, topic, display_order) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING',
            [sp.id, sp.name, sp.role, sp.bio, sp.image_url, sp.topic, sp.display_order]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const sn of sponsors) {
          if (db.isMemoryMode) break;
          await db.query(
            'INSERT INTO sponsors (id, name, category, logo_url, website_url, display_order) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING',
            [sn.id, sn.name, sn.category, sn.logo_url, sn.website_url, sn.display_order]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const ss of scheduleSlots) {
          if (db.isMemoryMode) break;
          await db.query(
            'INSERT INTO schedule_slots (id, title, sport_category, event_date, start_time, end_time, venue, description) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING',
            [ss.id, ss.title, ss.sport_category, ss.event_date, ss.start_time, ss.end_time, ss.venue, ss.description]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const tm of teamMembers) {
          if (db.isMemoryMode) break;
          await db.query(
            'INSERT INTO team_members (id, name, role, image_url, phone, email, social_link, display_order) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING',
            [tm.id, tm.name, tm.role, tm.image_url, tm.phone, tm.email, tm.social_link, tm.display_order]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const rc of registrationCards) {
          if (db.isMemoryMode) break;
          await db.query(
            'INSERT INTO registration_cards (id, title, event_name, team_size, fee, deadline, registration_url, description, is_open) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING',
            [rc.id, rc.title, rc.event_name, rc.team_size, rc.fee, rc.deadline, rc.registration_url, rc.description, rc.is_open]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const ic of infoCards) {
          if (db.isMemoryMode) break;
          await db.query(
            'INSERT INTO info_cards (id, title, category, content, link_url, badge_text, display_order) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING',
            [ic.id, ic.title, ic.category, ic.content, ic.link_url, ic.badge_text, ic.display_order]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const s of sports) {
          if (db.isMemoryMode) break;
          await db.query(
            'INSERT INTO sports (id, name, element, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (name) DO NOTHING',
            [s.id, s.name, s.element, s.description, s.rules_summary, s.min_players_per_team, s.max_players_per_team, s.scoring_type, s.icon, s.image_url]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const v of venues) {
          if (db.isMemoryMode) break;
          await db.query(
            'INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT (name) DO NOTHING',
            [v.id, v.name, v.type, v.element, v.sport_id, v.description, v.directions_from_entrance, v.latitude, v.longitude, v.image_url, v.status, v.is_active]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const t of teams) {
          if (db.isMemoryMode) break;
          await db.query(
            `INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
             ON CONFLICT DO NOTHING`,
            [t.id, t.name, t.short_code, t.sport_id, t.college_name, t.captain_name, t.captain_contact, t.logo_url, t.matches_played, t.wins, t.losses, t.draws, t.points, t.gold_medals, t.silver_medals, t.bronze_medals]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const lr of leaderboardRules) {
          if (db.isMemoryMode) break;
          await db.query(
            `INSERT INTO leaderboard_rules (id, rule_name, win_points, draw_points, loss_points, gold_points, silver_points, bronze_points, tie_breaker_order, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             ON CONFLICT DO NOTHING`,
            [lr.id, lr.rule_name, lr.win_points, lr.draw_points, lr.loss_points, lr.gold_points, lr.silver_points, lr.bronze_points, lr.tie_breaker_order, lr.is_active]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const an of announcements) {
          if (db.isMemoryMode) break;
          await db.query(
            `INSERT INTO announcements (id, title, content, priority, is_published, venue_id, sport_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT (id) DO NOTHING`,
            [an.id, an.title, an.content, an.priority, an.is_published, an.venue_id || null, an.sport_id || null]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const b of accommodationBlocks) {
          if (db.isMemoryMode) break;
          await db.query(
            `INSERT INTO accommodation_blocks (id, name, venue_id, gender, capacity, allocated, check_in_time)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT (name) DO NOTHING`,
            [b.id, b.name, b.venue_id, b.gender, b.capacity, b.allocated, b.check_in_time]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const st of accommodationSteps) {
          if (db.isMemoryMode) break;
          await db.query(
            `INSERT INTO accommodation_steps (id, step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
             ON CONFLICT (id) DO NOTHING`,
            [st.id, st.step_number, st.title, st.description, st.start_facility_id || null, st.destination_facility_id || null, st.distance_meters || 0, st.estimated_minutes || 0, st.landmarks, st.image_url, st.is_published]
          );
        }
      }
      if (!db.isMemoryMode) {
        // Sync sequences
              if (!db.isMemoryMode) {
        for (const m of matches) {
          if (db.isMemoryMode) break;
          await db.query(
            `INSERT INTO matches (id, sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, winner_team_id, round_name, last_score_update)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
             ON CONFLICT (id) DO NOTHING`,
            [m.id, m.sport_id, m.team_a_id, m.team_b_id, m.venue_id, m.scheduled_start, m.scheduled_end, m.status, m.current_score_a, m.current_score_b, JSON.stringify(m.score_details || {}), m.winner_team_id || null, m.round_name, m.last_score_update]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const res of results) {
          if (db.isMemoryMode) break;
          await db.query(
            `INSERT INTO results (id, match_id, final_score_a, final_score_b, winner_team_id, is_draw, submitted_by, approved_by, approval_status, remarks, submitted_at, reviewed_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
             ON CONFLICT (id) DO NOTHING`,
            [res.id, res.match_id, res.final_score_a, res.final_score_b, res.winner_team_id || null, res.is_draw, res.submitted_by || null, res.approved_by || null, res.approval_status, res.remarks, res.submitted_at, res.reviewed_at]
          );
        }
      }
      if (!db.isMemoryMode) {
        for (const te of timelineEvents) {
          if (db.isMemoryMode) break;
          await db.query(
            `INSERT INTO timeline_events (id, title, description, venue_id, sport_id, event_category, start_time, end_time, status, is_published)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             ON CONFLICT (id) DO NOTHING`,
            [te.id, te.title, te.description, te.venue_id || null, te.sport_id || null, te.event_category, te.start_time, te.end_time, te.status, te.is_published]
          );
        }
      }

        const tablesToSync = ['users', 'sports', 'matches', 'results', 'timeline_events', 'events', 'venues', 'speakers', 'sponsors', 'schedule_slots', 'team_members', 'registration_cards', 'info_cards', 'site_content', 'teams', 'announcements', 'accommodation_blocks', 'accommodation_steps'];
        for (const tbl of tablesToSync) {
          try {
            await db.query(`SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), coalesce(max(id), 1)) FROM ${tbl}`);
          } catch (e) {}
        }
        console.log('✅ PostgreSQL seeded and all sequences synchronized successfully!');
      }
    } catch (err) {
      console.warn('⚠️ Seed to PostgreSQL encountered warning (memory fallback is active):', err.message);
    }
  }

  console.log('✅ Seed completed! Asmita 2026 demo data is ready.');
  return true;
}

if (require.main === module) {
  runSeeds()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { runSeeds };

