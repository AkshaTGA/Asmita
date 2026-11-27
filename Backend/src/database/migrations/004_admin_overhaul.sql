-- Migration 004: ASMITA '26 Admin Panel Overhaul & Centralized Media Integration
-- Safe, non-destructive migration extending PostgreSQL schema

-- 1. Create Media Assets Table for Centralized Media Management
CREATE TABLE IF NOT EXISTS media_assets (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) NOT NULL,
  url TEXT NOT NULL,
  placement VARCHAR(100) DEFAULT 'general',
  alt_text VARCHAR(255),
  file_size INTEGER,
  mime_type VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Extend Teams Table for Registration Workflow
ALTER TABLE teams ADD COLUMN IF NOT EXISTS registration_status VARCHAR(50) DEFAULT 'CONFIRMED';

-- 3. Extend Participants Table
ALTER TABLE participants ADD COLUMN IF NOT EXISTS email VARCHAR(150);
ALTER TABLE participants ADD COLUMN IF NOT EXISTS phone VARCHAR(50);

-- 4. Extend Team Members (Coordinators)
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT TRUE;
UPDATE team_members SET is_published = TRUE WHERE is_published IS NULL;

-- 5. Extend Venues
ALTER TABLE venues ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT TRUE;
UPDATE venues SET is_published = TRUE WHERE is_published IS NULL;

-- 6. Extend Info Cards
ALTER TABLE info_cards ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE info_cards ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT TRUE;
UPDATE info_cards SET is_published = TRUE WHERE is_published IS NULL;

-- 7. Extend Speakers and Sponsors
ALTER TABLE speakers ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT TRUE;
UPDATE speakers SET is_published = is_active WHERE is_published IS NULL;

ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT TRUE;
UPDATE sponsors SET is_published = is_active WHERE is_published IS NULL;

-- 8. Upsert Official Site Configuration from Official ASMITA '26 Brief
INSERT INTO site_content (key, section, value, label, updated_at) VALUES
('site_title', 'general', 'ASMITA ’26 — Annual Sports Fest of IIIT Allahabad', 'Site Title', NOW()),
('site_tagline', 'general', 'Divided by Games, United by Asmita', 'Event Tagline', NOW()),
('institution', 'general', 'IIIT Allahabad', 'Institution Name', NOW()),
('event_dates', 'general', '10–12 December 2026', 'Event Dates', NOW()),
('event_duration', 'general', '3 Days', 'Duration', NOW()),
('contact_email', 'contact', 'asmita@iiita.ac.in', 'Official Contact Email', NOW()),
('registration_fee', 'general', '₹2,100 + GST', 'Registration Fee', NOW()),
('registration_inclusions', 'general', 'Accommodation for 3 days, Food for 3 days, Welcome goodies, Local transport', 'Registration Inclusions', NOW()),
('hero_title', 'hero', 'ASMITA ’26', 'Hero Banner Title', NOW()),
('hero_subtitle', 'hero', 'Annual Inter-College Sports Fest • IIIT Allahabad • 10–12 December 2026. Divided by Games, United by Asmita.', 'Hero Subtitle', NOW()),
('about_text', 'about', 'Asmita is the Annual Sports Fest of IIIT Allahabad. As one of the largest collegiate sports fests in India, it is a medium to promote sports and healthy sportsmanship in young minds. Featuring 15 sports over 3 days (10–12 December 2026).', 'About Event Description', NOW()),
('college_logo', 'branding', '/images/iiita_logo.png', 'College Logo', NOW()),
('asmita_logo', 'branding', '/images/Asmita_light.png', 'ASMITA Logo', NOW()),
('hero_banner', 'branding', '/images/cover.jpg', 'Hero Banner Image', NOW()),
('event_poster', 'branding', '/images/cover.jpg', 'Official Event Poster', NOW()),
('theme_assets', 'branding', '{"element_theme": "five_elements", "accent_color": "#E8552B"}', 'Theme and Branding Assets', NOW())
ON CONFLICT (key) DO NOTHING;

-- 9. Ensure the 5 Official Coordinators are Registered with Official Details
INSERT INTO team_members (id, name, role, phone, email, image_url, social_link, display_order, is_published)
VALUES
(1, 'Ayush Anand', 'Overall Coordinator', '+91 84206 34559', 'iit2024246@iiita.ac.in', '/images/cover.jpg', '', 1, TRUE),
(2, 'Himanshu Sharma', 'Overall Coordinator', '+91 77428 49007', 'imb2025021@iiita.ac.in', '/images/cover.jpg', '', 2, TRUE),
(3, 'Akshay Kumar', 'Hospitality Coordinator', '+91 74494 01773', 'iit2024204@iiita.ac.in', '/images/cover.jpg', '', 3, TRUE),
(4, 'Sudhanshu', 'PR Coordinator', '+91 98919 07290', 'iit2024081@iiita.ac.in', '/images/cover.jpg', '', 4, TRUE),
(5, 'Rehan Farishta', 'President, Sports Council', '+91 82698 89990', 'iit2024267@iiita.ac.in', '/images/cover.jpg', '', 5, TRUE)
ON CONFLICT (id) DO NOTHING;

SELECT setval('team_members_id_seq', (SELECT GREATEST(MAX(id), 5) FROM team_members));

-- 10. Populate Preset Media Assets in media_assets if empty
INSERT INTO media_assets (filename, url, placement, alt_text, mime_type)
SELECT 'Asmita_light.png', '/images/Asmita_light.png', 'asmita_logo', 'Official Asmita Light Logo', 'image/png'
WHERE NOT EXISTS (SELECT 1 FROM media_assets WHERE filename = 'Asmita_light.png');

INSERT INTO media_assets (filename, url, placement, alt_text, mime_type)
SELECT 'cover.jpg', '/images/cover.jpg', 'hero_banner', 'Asmita Fest Hero Cover Banner', 'image/jpeg'
WHERE NOT EXISTS (SELECT 1 FROM media_assets WHERE filename = 'cover.jpg');

INSERT INTO media_assets (filename, url, placement, alt_text, mime_type)
SELECT 'basketball.jpg', '/images/basketball.jpg', 'sports_posters', 'Basketball Discipline Poster', 'image/jpeg'
WHERE NOT EXISTS (SELECT 1 FROM media_assets WHERE filename = 'basketball.jpg');

INSERT INTO media_assets (filename, url, placement, alt_text, mime_type)
SELECT 'football.jpg', '/images/football.jpg', 'sports_posters', 'Football Discipline Poster', 'image/jpeg'
WHERE NOT EXISTS (SELECT 1 FROM media_assets WHERE filename = 'football.jpg');

INSERT INTO media_assets (filename, url, placement, alt_text, mime_type)
SELECT 'swimming.jpg', '/images/swimming.jpg', 'sports_posters', 'Aquatics Discipline Poster', 'image/jpeg'
WHERE NOT EXISTS (SELECT 1 FROM media_assets WHERE filename = 'swimming.jpg');

INSERT INTO media_assets (filename, url, placement, alt_text, mime_type)
SELECT 'kabbadi.jpg', '/images/kabbadi.jpg', 'sports_posters', 'Kabaddi Discipline Poster', 'image/jpeg'
WHERE NOT EXISTS (SELECT 1 FROM media_assets WHERE filename = 'kabbadi.jpg');

INSERT INTO media_assets (filename, url, placement, alt_text, mime_type)
SELECT 'volleyball.jpg', '/images/volleyball.jpg', 'sports_posters', 'Volleyball Discipline Poster', 'image/jpeg'
WHERE NOT EXISTS (SELECT 1 FROM media_assets WHERE filename = 'volleyball.jpg');
