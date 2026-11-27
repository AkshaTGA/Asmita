--
-- PostgreSQL database dump
--

\restrict HoYJrVCjYdbDmRPE1Y4v5103Yj4ixOqYoqU5ABqm0ibjVREcwnL2LFIifeue1GN

-- Dumped from database version 18.4
-- Dumped by pg_dump version 18.4

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: accommodation_blocks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.accommodation_blocks (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    venue_id integer,
    gender character varying(20) DEFAULT 'All'::character varying,
    capacity integer DEFAULT 250,
    allocated integer DEFAULT 0,
    check_in_time character varying(50) DEFAULT '08:00 AM - 08:00 PM'::character varying,
    check_out_time character varying(50) DEFAULT '11:00 AM'::character varying,
    amenities jsonb DEFAULT '[]'::jsonb,
    instructions text,
    contact_person character varying(100),
    contact_phone character varying(50),
    is_published boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.accommodation_blocks OWNER TO postgres;

--
-- Name: accommodation_blocks_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.accommodation_blocks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.accommodation_blocks_id_seq OWNER TO postgres;

--
-- Name: accommodation_blocks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.accommodation_blocks_id_seq OWNED BY public.accommodation_blocks.id;


--
-- Name: accommodation_steps; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.accommodation_steps (
    id integer NOT NULL,
    step_number integer NOT NULL,
    title character varying(150) NOT NULL,
    description text NOT NULL,
    start_facility_id integer,
    destination_facility_id integer,
    distance_meters integer DEFAULT 100,
    estimated_minutes integer DEFAULT 2,
    landmarks text,
    image_url text,
    is_published boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.accommodation_steps OWNER TO postgres;

--
-- Name: accommodation_steps_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.accommodation_steps_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.accommodation_steps_id_seq OWNER TO postgres;

--
-- Name: accommodation_steps_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.accommodation_steps_id_seq OWNED BY public.accommodation_steps.id;


--
-- Name: announcements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.announcements (
    id integer NOT NULL,
    title character varying(150) NOT NULL,
    content text NOT NULL,
    category character varying(50) DEFAULT 'General'::character varying,
    priority character varying(20) DEFAULT 'NORMAL'::character varying,
    venue_id integer,
    sport_id integer,
    match_id integer,
    is_published boolean DEFAULT true,
    publish_date timestamp with time zone DEFAULT now(),
    expiry_date timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT announcements_priority_check CHECK (((priority)::text = ANY ((ARRAY['LOW'::character varying, 'NORMAL'::character varying, 'HIGH'::character varying, 'URGENT'::character varying])::text[])))
);


ALTER TABLE public.announcements OWNER TO postgres;

--
-- Name: announcements_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.announcements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.announcements_id_seq OWNER TO postgres;

--
-- Name: announcements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.announcements_id_seq OWNED BY public.announcements.id;


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs (
    id integer NOT NULL,
    user_id integer,
    action character varying(100) NOT NULL,
    entity character varying(50) NOT NULL,
    entity_id integer,
    details jsonb,
    ip_address character varying(50),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.audit_logs OWNER TO postgres;

--
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.audit_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.audit_logs_id_seq OWNER TO postgres;

--
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.audit_logs_id_seq OWNED BY public.audit_logs.id;


--
-- Name: info_cards; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.info_cards (
    id integer NOT NULL,
    title character varying(200) NOT NULL,
    category character varying(100) NOT NULL,
    content text NOT NULL,
    link_url text,
    badge_text character varying(50),
    display_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.info_cards OWNER TO postgres;

--
-- Name: info_cards_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.info_cards_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.info_cards_id_seq OWNER TO postgres;

--
-- Name: info_cards_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.info_cards_id_seq OWNED BY public.info_cards.id;


--
-- Name: leaderboard_rules; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.leaderboard_rules (
    id integer NOT NULL,
    rule_name character varying(100) NOT NULL,
    win_points integer DEFAULT 3,
    draw_points integer DEFAULT 1,
    loss_points integer DEFAULT 0,
    gold_points integer DEFAULT 10,
    silver_points integer DEFAULT 7,
    bronze_points integer DEFAULT 5,
    tie_breaker_order character varying(100) DEFAULT 'points,gold_medals,wins'::character varying,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.leaderboard_rules OWNER TO postgres;

--
-- Name: leaderboard_rules_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.leaderboard_rules_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.leaderboard_rules_id_seq OWNER TO postgres;

--
-- Name: leaderboard_rules_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.leaderboard_rules_id_seq OWNED BY public.leaderboard_rules.id;


--
-- Name: matches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.matches (
    id integer NOT NULL,
    sport_id integer,
    team_a_id integer,
    team_b_id integer,
    venue_id integer,
    scheduled_start timestamp with time zone NOT NULL,
    scheduled_end timestamp with time zone,
    status character varying(20) DEFAULT 'UPCOMING'::character varying,
    current_score_a character varying(50) DEFAULT '0'::character varying,
    current_score_b character varying(50) DEFAULT '0'::character varying,
    score_details jsonb DEFAULT '{}'::jsonb,
    winner_team_id integer,
    round_name character varying(50) DEFAULT 'Group Stage'::character varying,
    last_score_update timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT check_different_teams CHECK ((team_a_id <> team_b_id)),
    CONSTRAINT matches_status_check CHECK (((status)::text = ANY ((ARRAY['UPCOMING'::character varying, 'LIVE'::character varying, 'COMPLETED'::character varying, 'POSTPONED'::character varying, 'CANCELLED'::character varying])::text[])))
);


ALTER TABLE public.matches OWNER TO postgres;

--
-- Name: matches_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.matches_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.matches_id_seq OWNER TO postgres;

--
-- Name: matches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.matches_id_seq OWNED BY public.matches.id;


--
-- Name: participants; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.participants (
    id integer NOT NULL,
    team_id integer,
    full_name character varying(100) NOT NULL,
    jersey_number integer,
    role character varying(50) DEFAULT 'player'::character varying,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.participants OWNER TO postgres;

--
-- Name: participants_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.participants_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.participants_id_seq OWNER TO postgres;

--
-- Name: participants_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.participants_id_seq OWNED BY public.participants.id;


--
-- Name: registration_cards; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.registration_cards (
    id integer NOT NULL,
    title character varying(200) NOT NULL,
    event_name character varying(150) NOT NULL,
    team_size character varying(50),
    fee character varying(50),
    deadline character varying(50),
    registration_url text,
    description text,
    is_open boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.registration_cards OWNER TO postgres;

--
-- Name: registration_cards_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.registration_cards_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.registration_cards_id_seq OWNER TO postgres;

--
-- Name: registration_cards_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.registration_cards_id_seq OWNED BY public.registration_cards.id;


--
-- Name: results; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.results (
    id integer NOT NULL,
    match_id integer,
    final_score_a character varying(50) NOT NULL,
    final_score_b character varying(50) NOT NULL,
    winner_team_id integer,
    is_draw boolean DEFAULT false,
    submitted_by integer,
    approved_by integer,
    approval_status character varying(20) DEFAULT 'PENDING'::character varying,
    remarks text,
    submitted_at timestamp with time zone DEFAULT now(),
    reviewed_at timestamp with time zone,
    CONSTRAINT results_approval_status_check CHECK (((approval_status)::text = ANY ((ARRAY['PENDING'::character varying, 'APPROVED'::character varying, 'REJECTED'::character varying])::text[])))
);


ALTER TABLE public.results OWNER TO postgres;

--
-- Name: results_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.results_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.results_id_seq OWNER TO postgres;

--
-- Name: results_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.results_id_seq OWNED BY public.results.id;


--
-- Name: roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.roles (
    id integer NOT NULL,
    name character varying(50) NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.roles OWNER TO postgres;

--
-- Name: roles_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.roles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.roles_id_seq OWNER TO postgres;

--
-- Name: roles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.roles_id_seq OWNED BY public.roles.id;


--
-- Name: schedule_slots; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.schedule_slots (
    id integer NOT NULL,
    title character varying(200) NOT NULL,
    sport_category character varying(100) NOT NULL,
    event_date character varying(50) NOT NULL,
    start_time character varying(20) NOT NULL,
    end_time character varying(20),
    venue character varying(150) NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.schedule_slots OWNER TO postgres;

--
-- Name: schedule_slots_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.schedule_slots_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.schedule_slots_id_seq OWNER TO postgres;

--
-- Name: schedule_slots_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.schedule_slots_id_seq OWNED BY public.schedule_slots.id;


--
-- Name: site_content; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.site_content (
    id integer NOT NULL,
    key character varying(100) NOT NULL,
    section character varying(50) NOT NULL,
    value text NOT NULL,
    label character varying(150),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.site_content OWNER TO postgres;

--
-- Name: site_content_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.site_content_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.site_content_id_seq OWNER TO postgres;

--
-- Name: site_content_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.site_content_id_seq OWNED BY public.site_content.id;


--
-- Name: speakers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.speakers (
    id integer NOT NULL,
    name character varying(150) NOT NULL,
    role character varying(150) NOT NULL,
    bio text,
    image_url text,
    topic character varying(200),
    display_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.speakers OWNER TO postgres;

--
-- Name: speakers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.speakers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.speakers_id_seq OWNER TO postgres;

--
-- Name: speakers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.speakers_id_seq OWNED BY public.speakers.id;


--
-- Name: sponsors; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sponsors (
    id integer NOT NULL,
    name character varying(150) NOT NULL,
    category character varying(100) NOT NULL,
    logo_url text NOT NULL,
    website_url text,
    display_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.sponsors OWNER TO postgres;

--
-- Name: sponsors_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.sponsors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.sponsors_id_seq OWNER TO postgres;

--
-- Name: sponsors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.sponsors_id_seq OWNED BY public.sponsors.id;


--
-- Name: sports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sports (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    element character varying(20) NOT NULL,
    description text,
    rules_summary text,
    min_players_per_team integer DEFAULT 1,
    max_players_per_team integer DEFAULT 15,
    scoring_type character varying(30) DEFAULT 'points'::character varying,
    icon character varying(50),
    image_url text,
    created_at timestamp with time zone DEFAULT now(),
    category character varying(100) DEFAULT 'General'::character varying,
    status character varying(20) DEFAULT 'published'::character varying,
    is_published boolean DEFAULT true,
    venue character varying(150),
    event_date character varying(100),
    event_time character varying(100),
    registration_link text
);


ALTER TABLE public.sports OWNER TO postgres;

--
-- Name: sports_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.sports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.sports_id_seq OWNER TO postgres;

--
-- Name: sports_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.sports_id_seq OWNED BY public.sports.id;


--
-- Name: team_members; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.team_members (
    id integer NOT NULL,
    name character varying(150) NOT NULL,
    role character varying(150) NOT NULL,
    image_url text,
    phone character varying(50),
    email character varying(150),
    social_link text,
    display_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.team_members OWNER TO postgres;

--
-- Name: team_members_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.team_members_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.team_members_id_seq OWNER TO postgres;

--
-- Name: team_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.team_members_id_seq OWNED BY public.team_members.id;


--
-- Name: teams; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teams (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    short_code character varying(10) NOT NULL,
    sport_id integer,
    college_name character varying(150) NOT NULL,
    captain_name character varying(100),
    captain_contact character varying(50),
    logo_url text,
    matches_played integer DEFAULT 0,
    wins integer DEFAULT 0,
    losses integer DEFAULT 0,
    draws integer DEFAULT 0,
    points integer DEFAULT 0,
    gold_medals integer DEFAULT 0,
    silver_medals integer DEFAULT 0,
    bronze_medals integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.teams OWNER TO postgres;

--
-- Name: teams_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.teams_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teams_id_seq OWNER TO postgres;

--
-- Name: teams_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.teams_id_seq OWNED BY public.teams.id;


--
-- Name: timeline_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.timeline_events (
    id integer NOT NULL,
    title character varying(150) NOT NULL,
    description text,
    venue_id integer,
    sport_id integer,
    event_category character varying(50) DEFAULT 'Match'::character varying,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone,
    status character varying(20) DEFAULT 'SCHEDULED'::character varying,
    is_published boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT timeline_events_status_check CHECK (((status)::text = ANY ((ARRAY['SCHEDULED'::character varying, 'IN_PROGRESS'::character varying, 'COMPLETED'::character varying, 'DELAYED'::character varying])::text[])))
);


ALTER TABLE public.timeline_events OWNER TO postgres;

--
-- Name: timeline_events_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.timeline_events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.timeline_events_id_seq OWNER TO postgres;

--
-- Name: timeline_events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.timeline_events_id_seq OWNED BY public.timeline_events.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id integer NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    full_name character varying(100) NOT NULL,
    phone character varying(20),
    role_id integer,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: venues; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.venues (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    type character varying(30) NOT NULL,
    element character varying(20),
    sport_id integer,
    description text,
    directions_from_entrance text,
    latitude numeric(9,6) NOT NULL,
    longitude numeric(9,6) NOT NULL,
    image_url text,
    status character varying(20) DEFAULT 'active'::character varying,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT venues_element_check CHECK (((element)::text = ANY ((ARRAY['fire'::character varying, 'earth'::character varying, 'water'::character varying, 'air'::character varying, 'ether'::character varying])::text[])))
);


ALTER TABLE public.venues OWNER TO postgres;

--
-- Name: venues_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.venues_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.venues_id_seq OWNER TO postgres;

--
-- Name: venues_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.venues_id_seq OWNED BY public.venues.id;


--
-- Name: accommodation_blocks id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accommodation_blocks ALTER COLUMN id SET DEFAULT nextval('public.accommodation_blocks_id_seq'::regclass);


--
-- Name: accommodation_steps id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accommodation_steps ALTER COLUMN id SET DEFAULT nextval('public.accommodation_steps_id_seq'::regclass);


--
-- Name: announcements id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.announcements ALTER COLUMN id SET DEFAULT nextval('public.announcements_id_seq'::regclass);


--
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- Name: info_cards id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.info_cards ALTER COLUMN id SET DEFAULT nextval('public.info_cards_id_seq'::regclass);


--
-- Name: leaderboard_rules id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.leaderboard_rules ALTER COLUMN id SET DEFAULT nextval('public.leaderboard_rules_id_seq'::regclass);


--
-- Name: matches id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.matches ALTER COLUMN id SET DEFAULT nextval('public.matches_id_seq'::regclass);


--
-- Name: participants id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.participants ALTER COLUMN id SET DEFAULT nextval('public.participants_id_seq'::regclass);


--
-- Name: registration_cards id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cards ALTER COLUMN id SET DEFAULT nextval('public.registration_cards_id_seq'::regclass);


--
-- Name: results id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.results ALTER COLUMN id SET DEFAULT nextval('public.results_id_seq'::regclass);


--
-- Name: roles id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles ALTER COLUMN id SET DEFAULT nextval('public.roles_id_seq'::regclass);


--
-- Name: schedule_slots id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schedule_slots ALTER COLUMN id SET DEFAULT nextval('public.schedule_slots_id_seq'::regclass);


--
-- Name: site_content id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.site_content ALTER COLUMN id SET DEFAULT nextval('public.site_content_id_seq'::regclass);


--
-- Name: speakers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.speakers ALTER COLUMN id SET DEFAULT nextval('public.speakers_id_seq'::regclass);


--
-- Name: sponsors id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sponsors ALTER COLUMN id SET DEFAULT nextval('public.sponsors_id_seq'::regclass);


--
-- Name: sports id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sports ALTER COLUMN id SET DEFAULT nextval('public.sports_id_seq'::regclass);


--
-- Name: team_members id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.team_members ALTER COLUMN id SET DEFAULT nextval('public.team_members_id_seq'::regclass);


--
-- Name: teams id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teams ALTER COLUMN id SET DEFAULT nextval('public.teams_id_seq'::regclass);


--
-- Name: timeline_events id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.timeline_events ALTER COLUMN id SET DEFAULT nextval('public.timeline_events_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: venues id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.venues ALTER COLUMN id SET DEFAULT nextval('public.venues_id_seq'::regclass);


--
-- Data for Name: accommodation_blocks; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.accommodation_blocks (id, name, venue_id, gender, capacity, allocated, check_in_time, check_out_time, amenities, instructions, contact_person, contact_phone, is_published, created_at) FROM stdin;
2	Accommodation Block B - South Wing	9	Girls	250	160	08:00 AM - 08:00 PM	11:00 AM	[]	\N	\N	\N	t	2026-10-29 11:34:38.457392+05:30
3	bH2	\N	All	200	0	08:00 AM	11:00 AM	[]		Accommodation Desk	+91 84206 34559	t	2026-10-30 13:02:50.20153+05:30
1	Accommodation Block A - North Wing	8	Boys	300	185	07:00 AM - 09:00 PM	11:00 AM	[]	\N	\N	\N	t	2026-10-29 11:34:38.453126+05:30
4	bh 6	\N	All	200	0	08:00 AM	11:00 AM	[]		Accommodation Desk	+91 84206 34559	t	2026-11-02 22:13:56.834081+05:30
\.


--
-- Data for Name: accommodation_steps; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.accommodation_steps (id, step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published, created_at) FROM stdin;
1	1	Start at the Main Entrance	Welcome to the Asmita 2026 Demo Campus! Arrive through the main campus arches. Security volunteers are stationed here to guide arriving teams and vehicles.	6	6	0	0	Welcome Banner Arch, Security Checkpoint, Parking Bay	https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=800&q=80	t	2026-10-29 11:36:07.150469+05:30
3	3	Follow the Campus Path	Take the scenic pedestrian avenue towards the residential zone. Clear Asmita 2026 wayfinding signage marks the route with color-coded directional banners.	7	8	150	3	Maple Tree Avenue, Cycle Track, Information Kiosk	https://images.unsplash.com/photo-1519452635265-7b1fbfd1e4e0?auto=format&fit=crop&w=800&q=80	t	2026-10-29 11:36:07.157518+05:30
4	4	Reach Accommodation Block A or B	Arrive at the residential quadrangle. Block A (North) accommodates male contingents and Block B (South) accommodates female contingents and official chaperones.	8	9	50	1	Residential Courtyard, Badminton Practice Court	https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80	t	2026-10-29 11:36:07.158321+05:30
5	5	Complete Demo Check-in	Check in at the hostel reception desk. Verify your biometric ID, sign the demo room register, and collect your access card and linen package.	8	8	10	2	Hostel Reception Counter, Keycard Dispenser	https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80	t	2026-10-29 11:36:07.15936+05:30
6	6	Find Your Room	Use the elevator or staircase to your allocated floor. Floors are clearly divided into team wings with luggage storage areas and quiet study/briefing zones.	8	8	25	2	Elevator Lobby, Wing Signage, Common Room	https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80	t	2026-10-29 11:36:07.160157+05:30
7	7	Explore Nearby Facilities	Familiarize yourself with campus amenities: Food Court (150m East), Medical Centre (100m South), and Help Desk (Welcome Plaza). You are now ready for the arena!	8	10	180	4	Food Court Concourse, 24x7 Ambulance Bay, Gym	https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80	t	2026-10-29 11:36:07.160787+05:30
2	2	Find the Registration Desk	Proceed 40 meters straight into the Welcome Plaza. Present your institutional letter and collect your official Asmita 2026 credential badges, wristbands, and fest kits.	6	7	40	1	Central Fountain, Glass Registration Canopy, QR Kiosk	https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80	t	2026-10-29 11:36:07.156835+05:30
\.


--
-- Data for Name: announcements; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.announcements (id, title, content, category, priority, venue_id, sport_id, match_id, is_published, publish_date, expiry_date, created_at) FROM stdin;
1	Welcome to Asmita 2026 — Annual Sports Fest of IIIT Allahabad	We welcome all 20 collegiate delegations to our demo campus. Please review your schedules and ensure captains attend the mandatory briefing at the Main Auditorium at 5:00 PM.	General	HIGH	13	\N	\N	t	2026-10-29 11:34:38.444549+05:30	\N	2026-10-29 11:34:38.444549+05:30
2	Weather Update: Clear Skies Forecasted for Track & Field Events	The meteorological department confirms ideal dry conditions for tomorrow's 400m sprint championships at Ether Stadium. Hydration points have been doubled.	General	NORMAL	5	5	\N	t	2026-10-29 11:34:38.451516+05:30	\N	2026-10-29 11:34:38.451516+05:30
3	Basketball Finals: Doors Open at Fire Arena	Spectator entry for the Ignis Blazers vs Vulcan Hawks championship clash is now open. Please adhere to student section seating protocols.	General	URGENT	1	1	\N	t	2026-10-29 11:34:38.452421+05:30	\N	2026-10-29 11:34:38.452421+05:30
\.


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_logs (id, user_id, action, entity, entity_id, details, ip_address, created_at) FROM stdin;
1	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 02:29:02.504398+05:30
2	9	USER_REGISTER	USER	9	{"email": "rohan.sharma@demo.edu"}	::1	2026-10-29 02:31:24.663484+05:30
3	10	USER_REGISTER	USER	10	{"email": "user1@gmail.com"}	::1	2026-10-29 02:32:47.970273+05:30
4	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 02:33:20.83044+05:30
5	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 10:26:56.657267+05:30
6	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 10:36:24.024845+05:30
7	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 10:51:36.163828+05:30
8	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 10:56:27.983468+05:30
9	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 10:56:57.159127+05:30
10	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 11:10:05.775876+05:30
11	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 11:10:57.038146+05:30
12	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 11:11:03.412111+05:30
13	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 11:25:38.028698+05:30
14	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 11:25:45.445805+05:30
15	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-29 11:32:53.197308+05:30
16	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::ffff:127.0.0.1	2026-10-29 11:40:20.646424+05:30
17	11	USER_LOGIN	USER	11	{"role": "admin", "email": "devK@iiita.ac.in"}	::1	2026-10-29 11:51:39.94662+05:30
18	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 00:24:13.453492+05:30
19	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 00:27:33.503098+05:30
20	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 00:31:08.046743+05:30
21	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 02:23:35.652962+05:30
22	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 12:31:53.571142+05:30
23	11	USER_LOGIN	USER	11	{"role": "admin", "email": "devK@iiita.ac.in"}	::1	2026-10-30 12:39:30.298093+05:30
24	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 12:41:25.32272+05:30
25	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 12:45:55.945926+05:30
26	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 12:46:39.187904+05:30
27	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 12:54:17.089026+05:30
28	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 5, "draw_points": 1, "gold_points": 10, "loss_points": 0, "bronze_points": 5, "silver_points": 7}	::1	2026-10-30 12:54:24.031608+05:30
29	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 12:54:47.771093+05:30
30	1	RECALCULATE_LEADERBOARD	LEADERBOARD	1	{"teamsCount": 20}	::1	2026-10-30 12:54:49.36035+05:30
31	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 8, "draw_points": 8, "gold_points": 10, "loss_points": 0, "bronze_points": 5, "silver_points": 7}	::1	2026-10-30 12:55:07.363402+05:30
32	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 8, "draw_points": 8, "gold_points": 10, "loss_points": 0, "bronze_points": 5, "silver_points": 7}	::1	2026-10-30 12:55:08.959595+05:30
33	1	RECALCULATE_LEADERBOARD	LEADERBOARD	1	{"teamsCount": 20}	::1	2026-10-30 12:55:50.265087+05:30
34	1	DELETE_MATCH	MATCH	1	{"match_id": "1"}	::1	2026-10-30 12:56:00.034695+05:30
35	1	UPDATE_LEADERBOARD_ENTRY	TEAM	17	{"wins": 8, "draws": 0, "losses": 1, "points": 43, "gold_medals": 2}	::1	2026-10-30 12:56:37.156657+05:30
36	1	UPDATE_LEADERBOARD_ENTRY	TEAM	17	{"wins": 8, "draws": 0, "losses": 1, "points": 51, "gold_medals": 2}	::1	2026-10-30 12:56:52.11548+05:30
37	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 13:00:30.067176+05:30
38	1	CREATE_LEADERBOARD_ENTRY	TEAM	21	{"name": "jnzcxkjvn", "points": 0, "college": "cnxzvn"}	::1	2026-10-30 13:00:59.857246+05:30
39	1	RECALCULATE_LEADERBOARD	LEADERBOARD	1	{"teamsCount": 21}	::1	2026-10-30 13:02:32.978703+05:30
40	1	CREATE_ACCOMMODATION_BLOCK	ACCOMMODATION_BLOCK	3	{"name": "bH2"}	::1	2026-10-30 13:02:50.205616+05:30
41	1	DELETE_VENUE	VENUE	12	{"name": "Help Desk"}	::1	2026-10-30 13:03:37.723368+05:30
42	1	SCHEDULE_MATCH	MATCH	4	{"start": "2026-12-10T04:30:00.000Z", "team_a": 2, "team_b": 5, "sport_id": 4}	::1	2026-10-30 13:08:03.056366+05:30
43	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	127.0.0.1	2026-10-30 13:08:37.491125+05:30
44	1	UPDATE_VENUE	VENUE	1	{"latitude": 28.5455, "longitude": 77.193}	127.0.0.1	2026-10-30 13:08:37.608068+05:30
45	5	UPDATE_ACCOMMODATION_BLOCK	ACCOMMODATION_BLOCK	1	{"capacity": 300, "check_in_time": "07:00 AM - 09:00 PM"}	127.0.0.1	2026-10-30 13:08:37.614649+05:30
46	5	UPDATE_WALKTHROUGH_STEP	ACCOMMODATION_STEP	2	{"landmarks": "Central Fountain, Glass Registration Canopy, QR Kiosk"}	127.0.0.1	2026-10-30 13:08:37.617524+05:30
47	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 4, "gold_points": 12}	127.0.0.1	2026-10-30 13:08:37.625091+05:30
48	1	CREATE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "points": 47, "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 13:08:37.656718+05:30
49	1	UPDATE_LEADERBOARD_ENTRY	TEAM	22	{"wins": 5, "draws": 0, "losses": 1, "points": 50, "gold_medals": 3}	127.0.0.1	2026-10-30 13:08:37.659659+05:30
50	1	DELETE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 13:08:37.66379+05:30
51	1	RECALCULATE_LEADERBOARD	LEADERBOARD	1	{"teamsCount": 21}	127.0.0.1	2026-10-30 13:08:37.683433+05:30
52	1	UPDATE_LEADERBOARD_ENTRY	TEAM	17	{"wins": 2, "draws": 0, "losses": 1, "points": 57, "gold_medals": 2}	::1	2026-10-30 13:09:08.19671+05:30
53	1	UPDATE_LEADERBOARD_ENTRY	TEAM	17	{"wins": 7, "draws": 0, "losses": 1, "points": 57, "gold_medals": 2}	::1	2026-10-30 13:09:30.089149+05:30
54	1	DELETE_MATCH	MATCH	4	{"match_id": "4"}	::1	2026-10-30 13:10:30.285537+05:30
55	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	127.0.0.1	2026-10-30 13:11:22.466796+05:30
56	3	UPDATE_LIVE_SCORE	MATCH	1	{"scoreA": "75", "scoreB": "76", "scoreDetails": {"quarter": "Q4", "timeRemaining": "00:45"}}	127.0.0.1	2026-10-30 13:11:22.575948+05:30
57	4	RESULT_APPROVED	RESULT	2	{"remarks": "Touchpad times verified", "approval_status": "APPROVED"}	127.0.0.1	2026-10-30 13:11:22.594385+05:30
58	1	UPDATE_VENUE	VENUE	1	{"latitude": 28.5455, "longitude": 77.193}	127.0.0.1	2026-10-30 13:11:22.607036+05:30
59	5	UPDATE_ACCOMMODATION_BLOCK	ACCOMMODATION_BLOCK	1	{"capacity": 300, "check_in_time": "07:00 AM - 09:00 PM"}	127.0.0.1	2026-10-30 13:11:22.614509+05:30
60	5	UPDATE_WALKTHROUGH_STEP	ACCOMMODATION_STEP	2	{"landmarks": "Central Fountain, Glass Registration Canopy, QR Kiosk"}	127.0.0.1	2026-10-30 13:11:22.61847+05:30
61	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 4, "gold_points": 12}	127.0.0.1	2026-10-30 13:11:22.627037+05:30
62	1	CREATE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "points": 47, "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 13:11:22.654358+05:30
63	1	UPDATE_LEADERBOARD_ENTRY	TEAM	22	{"wins": 5, "draws": 0, "losses": 1, "points": 50, "gold_medals": 3}	127.0.0.1	2026-10-30 13:11:22.657211+05:30
64	1	DELETE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 13:11:22.662511+05:30
65	1	RECALCULATE_LEADERBOARD	LEADERBOARD	1	{"teamsCount": 21}	127.0.0.1	2026-10-30 13:11:22.682995+05:30
66	1	UPDATE_LEADERBOARD_ENTRY	TEAM	17	{"wins": 9, "draws": 0, "losses": 1, "points": 53, "gold_medals": 2}	::1	2026-10-30 13:11:56.085475+05:30
67	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::ffff:127.0.0.1	2026-10-30 13:13:39.136805+05:30
68	1	UPDATE_LEADERBOARD_ENTRY	TEAM	2	{"wins": 12, "draws": 0, "losses": 0, "points": 30, "gold_medals": 1}	::1	2026-10-30 13:14:43.161539+05:30
69	1	DELETE_MATCH	MATCH	3	{"match_id": "3"}	::1	2026-10-30 13:15:36.544496+05:30
70	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 13:17:21.107875+05:30
71	1	UPDATE_LEADERBOARD_ENTRY	TEAM	2	{"wins": 9, "draws": 0, "losses": 0, "points": 9, "gold_medals": 1}	::1	2026-10-30 13:17:41.78665+05:30
72	1	UPDATE_LEADERBOARD_ENTRY	TEAM	2	{"wins": 9, "draws": 0, "losses": 0, "points": 46, "gold_medals": 1}	::1	2026-10-30 13:17:55.376866+05:30
73	1	DELETE_MATCH	MATCH	2	{"match_id": "2"}	::1	2026-10-30 13:18:14.780955+05:30
74	1	DELETE_LEADERBOARD_ENTRY	TEAM	18	{"name": "Astral Sprinters", "college": "Imperial College of Engg"}	::1	2026-10-30 13:29:05.657731+05:30
75	1	UPDATE_LEADERBOARD_ENTRY	TEAM	2	{"wins": 3, "draws": 0, "losses": 0, "points": 52, "gold_medals": 1}	::1	2026-10-30 13:29:45.395379+05:30
76	1	DELETE_LEADERBOARD_ENTRY	TEAM	6	{"name": "Gaia Warriors", "college": "Apex University"}	::1	2026-10-30 13:33:49.266154+05:30
77	1	DELETE_MATCH	MATCH	4	{"match_id": "4"}	::1	2026-10-30 13:34:26.659246+05:30
78	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::ffff:127.0.0.1	2026-10-30 13:54:21.071996+05:30
79	1	UPDATE_LEADERBOARD_ENTRY	TEAM	1	{"wins": 8, "draws": 0, "losses": 1, "points": 155, "gold_medals": 3}	::ffff:127.0.0.1	2026-10-30 13:54:21.107989+05:30
80	1	UPDATE_LEADERBOARD_ENTRY	TEAM	2	{"wins": 14, "draws": 0, "losses": 0, "points": 280, "gold_medals": 5}	::ffff:127.0.0.1	2026-10-30 13:54:21.117648+05:30
81	1	UPDATE_LEADERBOARD_ENTRY	TEAM	3	{"wins": 16, "draws": 0, "losses": 2, "points": 310, "gold_medals": 6}	::ffff:127.0.0.1	2026-10-30 13:54:21.125105+05:30
82	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	127.0.0.1	2026-10-30 13:57:49.45617+05:30
83	3	UPDATE_LIVE_SCORE	MATCH	1	{"scoreA": "75", "scoreB": "76", "scoreDetails": {"quarter": "Q4", "timeRemaining": "00:45"}}	127.0.0.1	2026-10-30 13:57:49.581334+05:30
84	4	RESULT_APPROVED	RESULT	2	{"remarks": "Touchpad times verified", "approval_status": "APPROVED"}	127.0.0.1	2026-10-30 13:57:49.602139+05:30
85	1	UPDATE_VENUE	VENUE	1	{"latitude": 28.5455, "longitude": 77.193}	127.0.0.1	2026-10-30 13:57:49.610693+05:30
86	5	UPDATE_ACCOMMODATION_BLOCK	ACCOMMODATION_BLOCK	1	{"capacity": 300, "check_in_time": "07:00 AM - 09:00 PM"}	127.0.0.1	2026-10-30 13:57:49.625174+05:30
87	5	UPDATE_WALKTHROUGH_STEP	ACCOMMODATION_STEP	2	{"landmarks": "Central Fountain, Glass Registration Canopy, QR Kiosk"}	127.0.0.1	2026-10-30 13:57:49.628643+05:30
88	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 4, "gold_points": 12}	127.0.0.1	2026-10-30 13:57:49.637709+05:30
89	1	CREATE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "points": 47, "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 13:57:49.717025+05:30
90	1	UPDATE_LEADERBOARD_ENTRY	TEAM	22	{"wins": 5, "draws": 0, "losses": 1, "points": 50, "gold_medals": 3}	127.0.0.1	2026-10-30 13:57:49.720196+05:30
91	1	DELETE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 13:57:49.724252+05:30
92	1	RECALCULATE_LEADERBOARD	LEADERBOARD	1	{"teamsCount": 21}	127.0.0.1	2026-10-30 13:57:49.74245+05:30
93	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::ffff:127.0.0.1	2026-10-30 13:59:09.451681+05:30
94	1	UPDATE_LEADERBOARD_ENTRY	TEAM	1	{"wins": 8, "draws": 0, "losses": 1, "points": 155, "gold_medals": 3}	::ffff:127.0.0.1	2026-10-30 13:59:09.479236+05:30
95	1	UPDATE_LEADERBOARD_ENTRY	TEAM	2	{"wins": 14, "draws": 0, "losses": 0, "points": 280, "gold_medals": 5}	::ffff:127.0.0.1	2026-10-30 13:59:09.488449+05:30
96	1	UPDATE_LEADERBOARD_ENTRY	TEAM	3	{"wins": 16, "draws": 0, "losses": 2, "points": 310, "gold_medals": 6}	::ffff:127.0.0.1	2026-10-30 13:59:09.497483+05:30
97	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	127.0.0.1	2026-10-30 14:00:04.458899+05:30
98	3	UPDATE_LIVE_SCORE	MATCH	1	{"scoreA": "75", "scoreB": "76", "scoreDetails": {"quarter": "Q4", "timeRemaining": "00:45"}}	127.0.0.1	2026-10-30 14:00:04.557579+05:30
99	1	UPDATE_VENUE	VENUE	1	{"latitude": 28.5455, "longitude": 77.193}	127.0.0.1	2026-10-30 14:00:04.569861+05:30
100	5	UPDATE_ACCOMMODATION_BLOCK	ACCOMMODATION_BLOCK	1	{"capacity": 300, "check_in_time": "07:00 AM - 09:00 PM"}	127.0.0.1	2026-10-30 14:00:04.574382+05:30
101	5	UPDATE_WALKTHROUGH_STEP	ACCOMMODATION_STEP	2	{"landmarks": "Central Fountain, Glass Registration Canopy, QR Kiosk"}	127.0.0.1	2026-10-30 14:00:04.576917+05:30
102	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 4, "gold_points": 12}	127.0.0.1	2026-10-30 14:00:04.582213+05:30
103	1	CREATE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "points": 47, "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 14:00:04.598964+05:30
104	1	UPDATE_LEADERBOARD_ENTRY	TEAM	22	{"wins": 5, "draws": 0, "losses": 1, "points": 50, "gold_medals": 3}	127.0.0.1	2026-10-30 14:00:04.601784+05:30
105	1	DELETE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 14:00:04.605001+05:30
106	1	RECALCULATE_LEADERBOARD	LEADERBOARD	1	{"teamsCount": 21}	127.0.0.1	2026-10-30 14:00:04.621166+05:30
107	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	127.0.0.1	2026-10-30 14:01:42.98482+05:30
108	3	UPDATE_LIVE_SCORE	MATCH	1	{"scoreA": "75", "scoreB": "76", "scoreDetails": {"quarter": "Q4", "timeRemaining": "00:45"}}	127.0.0.1	2026-10-30 14:01:43.08412+05:30
109	1	UPDATE_VENUE	VENUE	1	{"latitude": 28.5455, "longitude": 77.193}	127.0.0.1	2026-10-30 14:01:43.096166+05:30
110	5	UPDATE_ACCOMMODATION_BLOCK	ACCOMMODATION_BLOCK	1	{"capacity": 300, "check_in_time": "07:00 AM - 09:00 PM"}	127.0.0.1	2026-10-30 14:01:43.100213+05:30
111	5	UPDATE_WALKTHROUGH_STEP	ACCOMMODATION_STEP	2	{"landmarks": "Central Fountain, Glass Registration Canopy, QR Kiosk"}	127.0.0.1	2026-10-30 14:01:43.102553+05:30
112	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 4, "gold_points": 12}	127.0.0.1	2026-10-30 14:01:43.108325+05:30
113	1	CREATE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "points": 47, "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 14:01:43.127313+05:30
114	1	UPDATE_LEADERBOARD_ENTRY	TEAM	22	{"wins": 5, "draws": 0, "losses": 1, "points": 50, "gold_medals": 3}	127.0.0.1	2026-10-30 14:01:43.130339+05:30
115	1	DELETE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 14:01:43.133391+05:30
116	1	RECALCULATE_LEADERBOARD	LEADERBOARD	1	{"teamsCount": 21}	127.0.0.1	2026-10-30 14:01:43.149144+05:30
117	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	127.0.0.1	2026-10-30 14:03:13.140609+05:30
118	3	UPDATE_LIVE_SCORE	MATCH	1	{"scoreA": "75", "scoreB": "76", "scoreDetails": {"quarter": "Q4", "timeRemaining": "00:45"}}	127.0.0.1	2026-10-30 14:03:13.242673+05:30
119	4	RESULT_APPROVED	RESULT	2	{"remarks": "Touchpad times verified", "approval_status": "APPROVED"}	127.0.0.1	2026-10-30 14:03:13.256561+05:30
120	1	UPDATE_VENUE	VENUE	1	{"latitude": 28.5455, "longitude": 77.193}	127.0.0.1	2026-10-30 14:03:13.263476+05:30
121	5	UPDATE_ACCOMMODATION_BLOCK	ACCOMMODATION_BLOCK	1	{"capacity": 300, "check_in_time": "07:00 AM - 09:00 PM"}	127.0.0.1	2026-10-30 14:03:13.267903+05:30
122	5	UPDATE_WALKTHROUGH_STEP	ACCOMMODATION_STEP	2	{"landmarks": "Central Fountain, Glass Registration Canopy, QR Kiosk"}	127.0.0.1	2026-10-30 14:03:13.27031+05:30
123	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 4, "gold_points": 12}	127.0.0.1	2026-10-30 14:03:13.275941+05:30
124	1	CREATE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "points": 47, "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 14:03:13.293043+05:30
125	1	UPDATE_LEADERBOARD_ENTRY	TEAM	22	{"wins": 5, "draws": 0, "losses": 1, "points": 50, "gold_medals": 3}	127.0.0.1	2026-10-30 14:03:13.29546+05:30
126	1	DELETE_LEADERBOARD_ENTRY	TEAM	22	{"name": "IIT Kanpur Titans", "college": "IIT Kanpur"}	127.0.0.1	2026-10-30 14:03:13.300134+05:30
127	1	RECALCULATE_LEADERBOARD	LEADERBOARD	1	{"teamsCount": 21}	127.0.0.1	2026-10-30 14:03:13.317203+05:30
128	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::ffff:127.0.0.1	2026-10-30 14:04:49.766635+05:30
129	1	UPDATE_LEADERBOARD_ENTRY	TEAM	1	{"wins": 8, "draws": 0, "losses": 1, "points": 155, "gold_medals": 3}	::ffff:127.0.0.1	2026-10-30 14:04:49.795079+05:30
130	1	UPDATE_LEADERBOARD_ENTRY	TEAM	2	{"wins": 14, "draws": 0, "losses": 0, "points": 280, "gold_medals": 5}	::ffff:127.0.0.1	2026-10-30 14:04:49.805866+05:30
131	1	UPDATE_LEADERBOARD_ENTRY	TEAM	3	{"wins": 16, "draws": 0, "losses": 2, "points": 310, "gold_medals": 6}	::ffff:127.0.0.1	2026-10-30 14:04:49.813627+05:30
132	1	UPDATE_LEADERBOARD_ENTRY	TEAM	3	{"wins": 16, "draws": 0, "losses": 2, "points": 273, "gold_medals": 6}	::1	2026-10-30 14:16:00.166602+05:30
133	1	UPDATE_LEADERBOARD_ENTRY	TEAM	2	{"wins": 14, "draws": 0, "losses": 0, "points": 338, "gold_medals": 5}	::1	2026-10-30 14:17:07.033573+05:30
134	1	UPDATE_SCORING_RULES	LEADERBOARD_RULES	1	{"win_points": 15, "draw_points": 1, "gold_points": 12, "loss_points": 0, "bronze_points": 5, "silver_points": 7}	::1	2026-10-30 14:18:14.263131+05:30
135	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 14:26:23.575245+05:30
136	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-10-30 14:38:29.5738+05:30
137	1	USER_LOGIN	USER	1	{"role": "admin", "email": "osc@iiita.ac.in"}	::1	2026-11-02 21:40:50.057437+05:30
138	1	CREATE_VENUE	VENUE	14	{"name": "audi", "type": "sports_venue"}	::1	2026-11-02 21:42:29.750361+05:30
139	1	UPDATE_SPORT	SPORT	1	{"id": 1, "icon": "Flame", "name": "Basketball", "venue": "audi", "status": "published", "element": "fire", "category": "Ball Games", "image_url": "/images/basketball.jpg", "created_at": "2026-10-28T20:52:42.403Z", "event_date": "10 - 12 December 2026", "event_time": null, "description": "High-intensity 5v5 court basketball tournament under the Fire banner.", "is_published": true, "scoring_type": "points", "rules_summary": "4 quarters of 10 minutes each. Shot clock 24 seconds. FIBA rules apply.", "registration_link": null, "max_players_per_team": 12, "min_players_per_team": 5}	::1	2026-11-02 21:44:35.377903+05:30
140	1	UPDATE_MATCH	MATCH	3	{"id": 3, "status": "COMPLETED", "sport_id": 4, "venue_id": 14, "team_a_id": 13, "team_b_id": 14, "created_at": "2026-10-30T07:53:19.385Z", "round_name": "Quarter-Final 2 (Demo)", "sport_name": "Badminton", "updated_at": "2026-10-30T07:53:19.385Z", "venue_name": "Air Arena", "team_a_code": "ZEP", "team_a_logo": "🏸", "team_a_name": "Zephyr Strikers", "team_b_code": "AER", "team_b_logo": "🌪️", "team_b_name": "Aero Falcons", "scoring_type": "sets", "allowOverride": true, "scheduled_end": "2026-10-30T06:53:19.247Z", "score_details": {"sets": ["21-18", "19-21", "21-15"], "durationMinutes": 52}, "sport_element": "air", "venue_latitude": "28.546000", "winner_team_id": 13, "current_score_a": "2", "current_score_b": "1", "scheduled_start": "2026-10-29T07:53:19.247Z", "venue_longitude": "77.190500", "last_score_update": "2026-10-29T08:05:37.753Z"}	::1	2026-11-02 21:46:26.316191+05:30
141	1	CREATE_ACCOMMODATION_BLOCK	ACCOMMODATION_BLOCK	4	{"name": "bh 6"}	::1	2026-11-02 22:13:56.840939+05:30
142	1	UPDATE_MATCH	MATCH	4	{"id": 4, "status": "COMPLETED", "sport_id": 3, "venue_id": 3, "team_a_id": 9, "team_b_id": 10, "created_at": "2026-10-30T08:05:37.826Z", "round_name": "Medley Relay Final (Demo)", "sport_name": "Aquatics", "updated_at": "2026-10-30T08:33:13.252Z", "venue_name": "Water Court", "team_a_code": "AQU", "team_a_logo": "🌊", "team_a_name": "Aqua Mariners", "team_b_code": "OCN", "team_b_logo": "💧", "team_b_name": "Ocean Wave", "scoring_type": "timing", "allowOverride": true, "scheduled_end": "2026-10-30T07:05:37.753Z", "score_details": {"gold": "Aqua Mariners", "event": "4x100m Medley Relay", "silver": "Ocean Wave"}, "sport_element": "water", "venue_latitude": "28.543500", "winner_team_id": 9, "current_score_a": "3:42.15", "current_score_b": "3:45.80", "scheduled_start": "2026-11-02T16:45:34.810Z", "venue_longitude": "77.194000", "last_score_update": "2026-10-30T08:33:13.252Z"}	::1	2026-11-02 22:15:34.9303+05:30
\.


--
-- Data for Name: info_cards; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.info_cards (id, title, category, content, link_url, badge_text, display_order, created_at) FROM stdin;
1	Campus Accommodations	Facilities	Separate air-cooled hostel wings allocated for visiting boys and girls contingents with 24x7 security, Wi-Fi, and hot water.	/accommodation	Hostel A & B	1	2026-10-29 02:22:42.401505+05:30
2	Prize Pool & Medals	Awards	Cash prizes, gold, silver, and bronze elemental medals awarded across all disciplines, plus the coveted Asmita Championship Shield.	/leaderboard	₹2,50,000+	2	2026-10-29 02:22:42.402848+05:30
3	Sports Rulebook 2026	Rules	Comprehensive guideline document covering athlete eligibility, match formats, tie-breaker criteria, and disciplinary conduct.	/sports	Official	3	2026-10-29 02:22:42.403204+05:30
4	Medical & Emergency Support	Safety	On-campus health center staffed with medical officers, physiotherapists, and an ambulance on standby throughout all matches.	/contact	24x7 Ready	4	2026-10-29 02:22:42.403542+05:30
\.


--
-- Data for Name: leaderboard_rules; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.leaderboard_rules (id, rule_name, win_points, draw_points, loss_points, gold_points, silver_points, bronze_points, tie_breaker_order, is_active, created_at) FROM stdin;
1	Asmita 2026 Official Tournament Rule	15	1	0	12	7	5	points,gold_medals,wins	t	2026-10-29 11:34:38.441625+05:30
\.


--
-- Data for Name: matches; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.matches (id, sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, winner_team_id, round_name, last_score_update, created_at, updated_at) FROM stdin;
2	2	5	6	2	2026-10-30 12:35:37.753+05:30	2026-10-30 14:35:37.753+05:30	LIVE	1	1	{"half": "2nd Half", "minute": "78'", "scorers": ["Terra: Roy 34'", "Gaia: Patel 58'"], "yellowCardsA": 1, "yellowCardsB": 2}	\N	Semi-Final 1 (Demo)	2026-10-30 13:35:37.754+05:30	2026-10-30 13:35:37.820167+05:30	2026-10-30 13:35:37.820167+05:30
5	5	17	18	5	2026-10-31 13:35:37.753+05:30	2026-10-31 14:35:37.753+05:30	UPCOMING	0	0	{"trackEvent": "400m Sprint Finals", "heatsCompleted": true}	\N	Grand Championship Track Meet (Demo)	2026-10-30 13:35:37.753+05:30	2026-10-30 13:35:37.827557+05:30	2026-10-30 13:35:37.827557+05:30
6	1	3	4	1	2026-10-31 13:10:24.097+05:30	2026-10-31 15:10:24.097+05:30	UPCOMING	0	0	{}	\N	Bronze Medal Match (Demo)	2026-10-30 13:35:37.753+05:30	2026-10-30 13:10:24.222406+05:30	2026-10-30 13:10:24.222406+05:30
1	1	1	2	1	2026-10-30 12:10:24.097+05:30	2026-10-30 14:10:24.097+05:30	LIVE	75	76	{"quarter": "Q4", "timeRemaining": "00:45"}	\N	Finals (Demo)	2026-10-30 14:03:13.239586+05:30	2026-10-30 13:10:24.211156+05:30	2026-10-30 14:03:13.239586+05:30
3	4	13	14	14	2026-10-29 13:23:19.247+05:30	2026-10-30 12:23:19.247+05:30	COMPLETED	2	1	{"sets": ["21-18", "19-21", "21-15"], "durationMinutes": 52}	13	Quarter-Final 2 (Demo)	2026-11-02 21:46:26.31005+05:30	2026-10-30 13:23:19.385824+05:30	2026-11-02 21:46:26.31005+05:30
4	3	9	10	3	2026-11-02 22:15:34.81+05:30	2026-10-30 12:35:37.753+05:30	COMPLETED	3:42.15	3:45.80	{"gold": "Aqua Mariners", "event": "4x100m Medley Relay", "silver": "Ocean Wave"}	9	Medley Relay Final (Demo)	2026-11-02 22:15:34.924388+05:30	2026-10-30 13:35:37.826284+05:30	2026-11-02 22:15:34.924388+05:30
\.


--
-- Data for Name: participants; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.participants (id, team_id, full_name, jersey_number, role, created_at) FROM stdin;
\.


--
-- Data for Name: registration_cards; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.registration_cards (id, title, event_name, team_size, fee, deadline, registration_url, description, is_open, created_at) FROM stdin;
1	Full Delegate Pass (With Stay & Food)	Contingent / Outstation Delegation	Valid for 3 Days (10-12 Dec)	₹ 2,100 + gst	December 5, 2026	/sports	Includes Accommodation (3 days), Food (3 days), Welcome Goodies, and Local Transport. Valid for all events.	t	2026-10-30 12:36:20.483555+05:30
2	Athlete Participation Pass (Without Stay)	Individual & Team Participants	Valid for 3 Days (10-12 Dec)	₹ 750 + gst	December 8, 2026	/sports	Includes Welcome Goodies, Refreshments, and official participation access for Trophies, Medals and more.	t	2026-10-30 12:36:20.483555+05:30
3	Basketball 5v5 Cup	Basketball	5-12 Players	₹1200 / Team	March 12, 2026	/register	Standard FIBA regulations tournament on floodlit court.	t	2026-10-30 12:40:13.822553+05:30
4	Badminton Open (Singles & Doubles)	Badminton	1-4 Players	₹400 / Athlete	March 13, 2026	/register	Indoor court singles and doubles tournament with synthetic matting.	t	2026-10-30 12:40:13.824062+05:30
5	Esports: Valorant & BGMI	Esports Arena	4-5 Players	₹500 / Team	March 14, 2026	/register	LAN esports championship with live casting.	t	2026-10-30 12:40:13.824485+05:30
\.


--
-- Data for Name: results; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.results (id, match_id, final_score_a, final_score_b, winner_team_id, is_draw, submitted_by, approved_by, approval_status, remarks, submitted_at, reviewed_at) FROM stdin;
1	3	2	1	13	f	3	4	APPROVED	Thrilling 3-setter. Officially verified by chief umpire.	2026-10-29 13:23:19.247+05:30	2026-10-29 13:23:19.247+05:30
2	4	3:42.15	3:45.80	9	f	3	4	APPROVED	Touchpad times verified	2026-10-30 12:35:37.753+05:30	2026-10-30 14:03:13.250671+05:30
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.roles (id, name, description, created_at) FROM stdin;
1	admin	Administrator with full management access	2026-10-29 02:22:39.012389+05:30
2	sports_coordinator	Sports coordinator access	2026-10-29 02:22:42.360374+05:30
3	scorekeeper	Scorekeeper access	2026-10-29 02:22:42.362152+05:30
4	result_approver	Result approver access	2026-10-29 02:22:42.362997+05:30
5	registration_manager	Registration manager access	2026-10-29 02:22:42.363924+05:30
6	accommodation_manager	Accommodation manager access	2026-10-29 02:22:42.364545+05:30
7	auditor	Auditor access	2026-10-29 02:22:42.365272+05:30
8	public_visitor	Standard visitor access	2026-10-29 02:22:42.365813+05:30
\.


--
-- Data for Name: schedule_slots; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.schedule_slots (id, title, sport_category, event_date, start_time, end_time, venue, description, created_at) FROM stdin;
1	Grand Inauguration & Torch Lighting	Ceremony	Day 1 - March 15	09:00 AM	11:00 AM	Main Athletic Arena	Official March Past of all collegiate delegations and lighting of the fest cauldron.	2026-10-29 02:22:42.389339+05:30
2	Basketball Championship League Match	Basketball	Day 1 - March 15	11:30 AM	02:00 PM	Outdoor Basketball Complex	Inter-IIIT League fixtures featuring top collegiate basketball teams.	2026-10-29 02:22:42.391621+05:30
3	Football Quarter-Final Clash	Football	Day 2 - March 16	03:00 PM	05:00 PM	Football Turf Ground	High-stakes knockout battle for semifinals entry.	2026-10-29 02:22:42.391999+05:30
4	Badminton Men's & Women's Singles	Badminton	Day 2 - March 16	10:00 AM	01:00 PM	SAC Indoor Sports Complex	Round of 16 and Quarterfinals.	2026-10-29 02:22:42.392414+05:30
5	Swimming Aquatics 50m Sprint Heats	Swimming	Day 3 - March 17	08:30 AM	12:00 PM	Olympic Standard Pool	Timed heats and medal podium races.	2026-10-29 02:22:42.392788+05:30
6	Closing Ceremony & Shield Presentation	Ceremony	Day 3 - March 17	06:00 PM	08:30 PM	Main Auditorium	Awarding the coveted Asmita Overall Championship Shield.	2026-10-29 02:22:42.393188+05:30
7	basketball	Basketball	Day 1 - March 15	10:00 AM	12:00 PM	Main Arena		2026-10-29 10:36:52.573436+05:30
8	bb	Basketball	Day 1 - March 15	10:00 AM	12:00 PM	Main Arena		2026-10-29 11:26:14.992527+05:30
9	bb	Basketball	Day 1 - March 15	10:00 AM	12:00 PM	Main Arena		2026-10-29 11:42:41.672531+05:30
10	handball	Basketball	10 - 12 December 2026	10:00 AM	12:00 PM	Fire Arena		2026-10-30 13:05:41.39083+05:30
11	handball	kjdgkja	10 - 12 December 2026	10:00 AM	12:00 PM	Fire Arena		2026-10-30 13:06:32.451443+05:30
\.


--
-- Data for Name: site_content; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.site_content (id, key, section, value, label, updated_at) FROM stdin;
1	site_title	general	Asmita 2026 — Annual Sports Fest of IIIT Allahabad	Site Title	2026-10-30 12:36:20.483555+05:30
3	hero_title	hero	ASMITA ’26	Hero Title	2026-10-30 12:36:20.483555+05:30
4	hero_subtitle	hero	Annual Inter-College Sports Fest • IIIT Allahabad • 10 – 12 December 2026. Divided by Games, United by Asmita.	Hero Subtitle	2026-10-30 12:36:20.483555+05:30
5	about_text	about	Asmita is the Annual Sports Fest of IIIT Allahabad. As one of the largest collegiate sports fests in India, it is a medium to promote sports and healthy sportsmanship in young minds. Featuring 15 sports over 3 days (10–12 December 2026).	About Fest	2026-10-30 12:36:20.483555+05:30
28	event_dates	general	10 – 12 December 2026	Event Dates	2026-10-30 12:36:20.483555+05:30
29	event_duration	general	3 Days	Duration	2026-10-30 12:36:20.483555+05:30
30	slogan	general	Divided by Games, United by Asmita	Official Slogan	2026-10-30 12:36:20.483555+05:30
31	institution	general	IIIT Allahabad	Host Institution	2026-10-30 12:36:20.483555+05:30
6	contact_email	contact	asmita@iiita.ac.in	Official Contact Email	2026-10-30 12:36:20.483555+05:30
7	contact_phone	contact	+91 84206 34559 / +91 77428 49007 / +91 82698 89990	Contact Phone Numbers	2026-10-30 12:36:20.483555+05:30
8	contact_address	contact	Indian Institute of Information Technology Allahabad, Devghat, Jhalwa, Prayagraj, Uttar Pradesh - 211015	Address	2026-10-30 12:36:20.483555+05:30
9	admin_email	admin	osc@iiita.ac.in	Admin Contact Email	2026-10-30 12:36:20.483555+05:30
2	site_tagline	general	Updated Asmita Fest Tagline	Tagline	2026-10-30 14:03:13.28052+05:30
\.


--
-- Data for Name: speakers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.speakers (id, name, role, bio, image_url, topic, display_order, is_active, created_at) FROM stdin;
1	Dr. P. Nagabhushan	Patron & Director, IIIT Allahabad	Leading scholar and institutional administrator dedicated to empowering youth through national collegiate athletics.	https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80	Sportsmanship & Discipline in Higher Education	1	t	2026-10-29 02:22:42.380634+05:30
2	Harsh Meena	Overall Coordinator, Asmita 2026	Student athlete and chief organizer orchestrating the 2026 edition of Asmita sports fest.	https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80	Collegiate Leadership and Team Athletics	2	t	2026-10-29 02:22:42.383647+05:30
3	Hritik Chauhan	Chief Coordinator, Sports Council (SPIRITS)	Steering the technical tournament committees, referee councils, and inter-IIIT sports meets.	https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80	Modern Sports Infrastructure & Logistics	3	t	2026-10-29 02:22:42.38405+05:30
4	kdjsgk	gfadg		/images/Asmita_light.png		0	t	2026-10-30 12:32:20.535275+05:30
5	knnfldg	klfsdng		/images/football.jpg		0	t	2026-10-30 12:43:27.655939+05:30
6	kldfskngl	kfdngkldfsh				0	t	2026-10-30 12:46:50.046413+05:30
7	,b,	,jb				0	t	2026-10-30 12:51:26.389654+05:30
9	me	idk		/images/cover.jpg		0	t	2026-11-02 21:48:06.399447+05:30
\.


--
-- Data for Name: sponsors; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sponsors (id, name, category, logo_url, website_url, display_order, is_active, created_at) FROM stdin;
1	PaisaWapas	Title Sponsor	https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?auto=format&fit=crop&w=400&q=80	https://www.paisawapas.com	1	t	2026-10-29 02:22:42.38449+05:30
2	Safe Express	Logistics Partner	https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=400&q=80	https://www.safexpress.com	2	t	2026-10-29 02:22:42.386805+05:30
3	insightONe	Associate Sponsor	https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=400&q=80	https://insightone.com	3	t	2026-10-29 02:22:42.387317+05:30
4	NoticeBard	Media Partner	https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=400&q=80	https://noticebard.com	4	t	2026-10-29 02:22:42.387782+05:30
5	FirstToSports	Sports Equipment Partner	https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=400&q=80	https://firsttosports.com	5	t	2026-10-29 02:22:42.388227+05:30
6	Go4food	Food & Beverage Partner	https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80	https://go4food.in	6	t	2026-10-29 02:22:42.38861+05:30
7	paisawapas	Title Sponsor	dgnlkga		0	t	2026-10-30 00:24:37.076695+05:30
8	KinderJoy	Associate Sponsor	/images/cover.jpg		0	t	2026-10-30 13:04:50.177703+05:30
10	microhard	Title Sponsor	/images/cover.jpg		0	t	2026-11-02 21:48:18.301715+05:30
\.


--
-- Data for Name: sports; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sports (id, name, element, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, created_at, category, status, is_published, venue, event_date, event_time, registration_link) FROM stdin;
2	Football	earth	The ultimate turf showdown. 11v11 football embodying resilience and teamwork.	2 halves of 45 minutes. Standard FIFA rules apply with 3 points for a win.	11	18	goals	Shield	/images/football.jpg	2026-10-29 02:22:42.406149+05:30	Ball Games	published	t	Earth Ground	10 - 12 December 2026	\N	\N
3	Aquatics	water	Aquatic supremacy: Freestyle, Butterfly, Breaststroke, and Relay races.	Olympic 50m pool regulations. Electronic touch-pad timing.	1	8	timing	Waves	/images/swimming.jpg	2026-10-29 02:22:42.406671+05:30	Aquatics	published	t	Water Court	10 - 12 December 2026	\N	\N
4	Badminton	air	Lightning-fast rallies and agility on synthetic indoor courts. Men & Women Singles & Doubles.	BWF standard rules. Best of 3 sets of 21 points each.	1	4	sets	Wind	/images/cover.jpg	2026-10-29 02:22:42.407324+05:30	Racket Sports	published	t	Air Arena	10 - 12 December 2026	\N	\N
5	Athletics	ether	Track and field sprints (100m, 200m, 400m), hurdles, long jump, and 4x100m relays.	Standard World Athletics event metrics. Photo finish precision.	1	15	points	Sparkles	/images/cover.jpg	2026-10-29 02:22:42.407717+05:30	Track & Field	published	t	Ether Stadium	10 - 12 December 2026	\N	\N
6	Cricket	earth	Inter-collegiate limited overs T20 cricket tournament on full turf pitch.	Standard ICC T20 regulations with powerplays and super-over tie-breakers.	11	16	runs	Shield	/images/cover.jpg	2026-10-30 12:36:20.483555+05:30	Field Sports	published	t	Earth Ground	10 - 12 December 2026	\N	\N
7	Kabaddi	fire	Traditional contact combat on mat courts. High-octane raids, super tackles, and bonuses.	2 halves of 20 minutes each with Pro Kabaddi standard mat rules.	7	12	points	Flame	/images/kabbadi.jpg	2026-10-30 12:36:20.483555+05:30	Contact Sports	published	t	Fire Arena	10 - 12 December 2026	\N	\N
8	Lawn Tennis	air	Championship outdoor synthetic hard court tennis tournament. Men & Women Singles & Doubles.	ITF rules. Best of 3 sets with standard tie-break at 6-6.	1	4	sets	Wind	/images/cover.jpg	2026-10-30 12:36:20.483555+05:30	Racket Sports	published	t	Outdoor Tennis Courts	10 - 12 December 2026	\N	\N
9	Squash	fire	Intense indoor glass-back squash competition demanding supreme stamina and reflex speed.	WSF standard rules. Point-a-rally to 11 points, best of 5 games.	1	3	sets	Flame	/images/cover.jpg	2026-10-30 12:36:20.483555+05:30	Racket Sports	published	t	Indoor Squash Complex	10 - 12 December 2026	\N	\N
10	Table Tennis	air	Rapid-fire ping pong showdown across team and individual brackets.	ITTF rules. 11 points per game, best of 5 games per match.	1	4	sets	Wind	/images/cover.jpg	2026-10-30 12:36:20.483555+05:30	Indoor Sports	published	t	Student Activity Centre	10 - 12 December 2026	\N	\N
11	Volleyball	air	Dynamic 6v6 aerial sport featuring fierce spikes, blocks, and clutch digs.	FIVB rules. Best of 3 sets to 25 points (deciding set to 15).	6	12	sets	Wind	/images/volleyball.jpg	2026-10-30 12:36:20.483555+05:30	Ball Games	published	t	Air Arena Courts	10 - 12 December 2026	\N	\N
12	Powerlifting	earth	Feats of raw strength competing in Squat, Bench Press, and Deadlift categories across weight classes.	IPF rules. 3 attempts per lift; highest valid weight totaled for final score.	1	6	weight	Shield	/images/cover.jpg	2026-10-30 12:36:20.483555+05:30	Strength Sports	published	t	Campus Gym & Fitness Hub	10 - 12 December 2026	\N	\N
13	Kho-Kho	air	Fast-paced Indian traditional pursuit tag game testing sprinting, dodging, and spatial reflex.	2 innings per match. Each inning contains 9-minute chasing and defending turns.	9	12	points	Wind	/images/cover.jpg	2026-10-30 12:36:20.483555+05:30	Traditional Sports	published	t	Main Athletic Ground	10 - 12 December 2026	\N	\N
14	Chess	ether	Battle of collegiate intellects: Classical and Rapid Swiss-system tournament rounds.	FIDE laws of chess. Time control 25 min + 10 sec increment per move.	1	4	points	Sparkles	/images/cover.jpg	2026-10-30 12:36:20.483555+05:30	Mind Sports	published	t	Main Auditorium Hall	10 - 12 December 2026	\N	\N
15	Carrom	ether	Precision striking board tournament: Men & Women Singles and Doubles boards.	All India Carrom Federation regulations. 25 points or 8 boards per set.	1	4	points	Sparkles	/images/cover.jpg	2026-10-30 12:36:20.483555+05:30	Indoor Sports	published	t	Student Activity Centre	10 - 12 December 2026	\N	\N
1	Basketball	fire	High-intensity 5v5 court basketball tournament under the Fire banner.	4 quarters of 10 minutes each. Shot clock 24 seconds. FIBA rules apply.	5	12	points	Flame	/images/basketball.jpg	2026-10-29 02:22:42.403891+05:30	Ball Games	published	t	audi	10 - 12 December 2026	\N	\N
\.


--
-- Data for Name: team_members; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.team_members (id, name, role, image_url, phone, email, social_link, display_order, created_at) FROM stdin;
1	Ayush Anand	Overall Coordinator	/images/cover.jpg	+91 84206 34559	iit2024246@iiita.ac.in		1	2026-10-30 12:36:20.483555+05:30
2	Himanshu Sharma	Overall Coordinator	/images/cover.jpg	+91 77428 49007	imb2025021@iiita.ac.in		2	2026-10-30 12:36:20.483555+05:30
3	Akshay Kumar	Hospitality Coordinator	/images/cover.jpg	+91 74494 01773	iit2024204@iiita.ac.in		3	2026-10-30 12:36:20.483555+05:30
4	Sudhanshu	PR Coordinator	/images/cover.jpg	+91 98919 07290	iit2024081@iiita.ac.in		4	2026-10-30 12:36:20.483555+05:30
5	Rehan Farishta	President, Sports Council	/images/cover.jpg	+91 82698 89990	iit2024267@iiita.ac.in		5	2026-10-30 12:36:20.483555+05:30
6	will smith	Overall Coordinator	/images/Asmita_light.png				0	2026-10-30 12:58:50.427681+05:30
7	dsgdgan	Overall Coordinator	/images/cover.jpg	4534656			0	2026-10-30 13:01:57.604446+05:30
\.


--
-- Data for Name: teams; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals, created_at) FROM stdin;
21	jnzcxkjvn	JNZC	1	cnxzvn	Team Captain	\N	🏆	0	0	0	0	0	0	0	0	2026-10-30 13:00:59.849519+05:30
1	Ignis Blazers	IGN	1	National Tech Institute	Aditya Rao	aditya.r@demo.edu	🔥	9	8	1	0	155	3	0	0	2026-10-29 11:34:38.415838+05:30
3	Pyro Kings	PYR	1	National Tech Institute	Rohan Mehra	rohan.m@demo.edu	👑	18	16	2	0	273	6	0	0	2026-10-29 11:34:38.425275+05:30
2	Terra Titans	VLK	1	Imperial College of Engg	Karan Shah	karan.s@demo.edu	🦅	14	14	0	0	338	5	0	0	2026-10-29 11:34:38.424427+05:30
9	Aqua Mariners	AQU	3	National Tech Institute	Nikhil Sen	nikhil.s@demo.edu	🌊	4	4	0	0	40	2	0	0	2026-10-29 11:34:38.432327+05:30
17	Aether Comets	AET	5	National Tech Institute	Pranav Joshi	pranav.j@demo.edu	☄️	3	2	1	0	39	2	1	0	2026-10-29 11:34:38.439321+05:30
18	Astral Sprinters	AST	5	Imperial College of Engg	Harish R	harish.r@demo.edu	✨	3	2	1	0	32	1	1	1	2026-10-30 13:35:37.809843+05:30
5	Terra Titans	TER	2	National Tech Institute	Vikrant Roy	vikrant.r@demo.edu	🛡️	3	2	0	1	21	1	0	0	2026-10-29 11:34:38.426949+05:30
13	Zephyr Strikers	ZEP	4	Imperial College of Engg	Pooja Bhat	pooja.b@demo.edu	🏸	2	2	0	0	20	1	0	0	2026-10-29 11:34:38.43661+05:30
10	Ocean Wave	OCN	3	Imperial College of Engg	Arjun Nair	arjun.n@demo.edu	💧	4	1	3	0	18	0	2	0	2026-10-29 11:34:38.433331+05:30
19	Cosmos Flyers	CSM	5	Apex University	Meera Menon	meera.m@demo.edu	🌌	2	1	1	0	16	0	1	1	2026-10-29 11:34:38.440528+05:30
6	Gaia Warriors	GAI	2	Apex University	Samar Patel	samar.p@demo.edu	🌱	3	1	1	1	12	0	1	0	2026-10-30 13:35:37.799515+05:30
14	Aero Falcons	AER	4	National Tech Institute	Sneha Jain	sneha.j@demo.edu	🌪️	2	1	1	0	11	0	1	0	2026-10-29 11:34:38.437499+05:30
4	Sol Strikers	SOL	1	Apex University	Dev Malik	dev.m@demo.edu	☀️	2	1	1	0	11	0	1	0	2026-10-29 11:34:38.426174+05:30
11	Hydro Rapids	HYD	3	Apex University	Kavita Iyer	kavita.i@demo.edu	⚡	2	1	1	0	9	0	0	1	2026-10-29 11:34:38.434266+05:30
15	Mist Shuttlers	MST	4	Apex University	Farhan Ali	farhan.a@demo.edu	🌫️	2	1	1	0	9	0	0	1	2026-10-29 11:34:38.438178+05:30
7	Stone United	STN	2	Imperial College of Engg	Tariq Khan	tariq.k@demo.edu	⛰️	2	1	1	0	9	0	0	1	2026-10-29 11:34:38.430159+05:30
12	Coral Surge	CRL	3	St. Xavier Institute	Sanya Gupta	sanya.g@demo.edu	🪸	2	0	2	0	5	0	0	1	2026-10-29 11:34:38.435616+05:30
20	Stellar Racers	STL	5	St. Xavier Institute	Anand K	anand.k@demo.edu	⭐	2	0	2	0	5	0	0	1	2026-10-29 11:34:38.441082+05:30
8	Boulder FC	BLD	2	St. Xavier Institute	Manish Das	manish.d@demo.edu	🪨	2	0	2	0	0	0	0	0	2026-10-29 11:34:38.431346+05:30
16	Gale Aces	GAL	4	St. Xavier Institute	Aakash Roy	aakash.r@demo.edu	💨	2	0	2	0	0	0	0	0	2026-10-29 11:34:38.438755+05:30
\.


--
-- Data for Name: timeline_events; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.timeline_events (id, title, description, venue_id, sport_id, event_category, start_time, end_time, status, is_published, created_at) FROM stdin;
1	Asmita 2026 Grand Opening Ceremony & Torch Relay	Lighting of the Five Element Flame with all team contingents marching in Ether Stadium.	5	\N	Ceremony	2026-10-29 13:10:24.097+05:30	2026-10-30 12:10:24.097+05:30	COMPLETED	t	2026-10-30 13:10:24.230295+05:30
2	Basketball Championship Final (Fire Arena)	High-octane showdown between Ignis Blazers and Vulcan Hawks.	1	1	Match	2026-10-30 12:10:24.097+05:30	2026-10-30 14:10:24.097+05:30	IN_PROGRESS	t	2026-10-30 13:10:24.233348+05:30
3	Football Semi-Final 1 (Earth Ground)	Terra Titans clash with Gaia Warriors on the grass turf.	2	2	Match	2026-10-30 12:10:24.097+05:30	2026-10-30 14:10:24.097+05:30	IN_PROGRESS	t	2026-10-30 13:10:24.233956+05:30
4	Athletics 400m Track Grand Sprint (Ether Stadium)	Championship final sprints with photo finish precision.	5	5	Match	2026-10-31 13:10:24.097+05:30	2026-10-31 14:10:24.097+05:30	SCHEDULED	t	2026-10-30 13:10:24.234965+05:30
5	Closing Ceremony & Trophy Presentation	Awarding the Asmita 2026 Overall Championship Shield.	13	\N	Ceremony	2026-11-01 13:10:24.097+05:30	2026-11-01 15:10:24.097+05:30	SCHEDULED	t	2026-10-30 13:10:24.235757+05:30
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, email, password_hash, full_name, phone, role_id, is_active, created_at, updated_at) FROM stdin;
11	devK@iiita.ac.in	$2a$10$ZoVEHUAcKjQQakAddCOmG.MWTv7spSEPyHxC57x8bA4.lqp1uAbFi	Sports Administrator	+91 98765 43210	1	t	2026-10-29 11:51:10.895562+05:30	2026-10-29 11:51:10.895562+05:30
1	osc@iiita.ac.in	$2a$10$YnWaUlAR8wreM9RBoSsAZeeTdIssv4o8eXrZi3/1IG1aQipO9VN/u	Sports Council (OSC IIITA)	+91 93303 19099	1	t	2026-10-29 02:22:39.012389+05:30	2026-10-29 02:22:39.012389+05:30
3	admin@asmita.fest	$2a$10$fOgMoCt6aH7eC5saTOot0.A1WM0cXAakiGNK7NeUntSwecx.oogl.	Asmita Super Admin	+91 98765 43210	1	t	2026-10-29 02:22:42.367279+05:30	2026-10-29 02:22:42.367279+05:30
4	sports@asmita.fest	$2a$10$daxKn7BwTlOeILEpKySlqezvc8arGniFAL8l7LfuVrGqAriFOpxlO	Rahul Verma (Sports Coordinator)	+91 98765 43211	2	t	2026-10-29 02:22:42.370468+05:30	2026-10-29 02:22:42.370468+05:30
9	rohan.sharma@demo.edu	$2a$10$NjteYpX7uINiEHJqPysajuzaIQMGEVxdn5SlztV0ZX5OHLK3rqC0K	Rohan Sharma	+91 98765 43210	8	t	2026-10-29 02:31:24.660298+05:30	2026-10-29 02:31:24.660298+05:30
10	user1@gmail.com	$2a$10$uWRB.wbNmBcz9QCsTJpPKukH3EXlZewd7VtgD6KttJeXAAYpYjq2y	user1		8	t	2026-10-29 02:32:47.965269+05:30	2026-10-29 02:32:47.965269+05:30
5	scorekeeper@asmita.fest	$2a$10$xuOWrQxOHOfdONOV9ylQYedVNu7iNT8Ga4B979B46jD2X0iuhHDbS	Anita Roy (Scorekeeper)	+91 98765 43212	3	t	2026-10-29 02:22:42.371195+05:30	2026-10-29 02:22:42.371195+05:30
6	approver@asmita.fest	$2a$10$d14ab0dWg3QCTIX8/r757.MHhFLUDAm57OGzrpOERY/fpHm5wIkLW	Dr. S. K. Nair (Result Approver)	+91 98765 43213	4	t	2026-10-29 02:22:42.371696+05:30	2026-10-29 02:22:42.371696+05:30
7	accommodation@asmita.fest	$2a$10$LRVwUIMpf5avmkciBya6I.HcDb9rtaFFdLAzYTwosrpx8aST1UN66	Pooja Hegde (Accommodations)	+91 98765 43214	6	t	2026-10-29 02:22:42.372249+05:30	2026-10-29 02:22:42.372249+05:30
8	auditor@asmita.fest	$2a$10$25YX6Q9f/vWV6UzqUtf0UOx2WJnfM70cM4gG3SMbnIw9b9xv0HX8S	Vikram Joshi (Auditor)	+91 98765 43215	7	t	2026-10-29 02:22:42.372816+05:30	2026-10-29 02:22:42.372816+05:30
\.


--
-- Data for Name: venues; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active, created_at, updated_at) FROM stdin;
2	Earth Ground	sports_venue	earth	2	FIFA regulation grass football stadium with floodlights and spectator bleachers.	From Main Entrance, take the North boulevard straight for 250m.	28.547000	77.195000	https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.411587+05:30	2026-10-29 02:22:42.411587+05:30
3	Water Court	sports_venue	water	3	Olympic-size 50m temperature-controlled 8-lane competition swimming pool.	From Main Entrance, proceed 100m East, adjacent to the Medical Centre.	28.543500	77.194000	https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.412265+05:30	2026-10-29 02:22:42.412265+05:30
4	Air Arena	sports_venue	air	4	Multi-court air-conditioned indoor complex dedicated to Badminton and Volleyball.	From Main Entrance, take the West pathway past Block A for 150m.	28.546000	77.190500	https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.412979+05:30	2026-10-29 02:22:42.412979+05:30
5	Ether Stadium	sports_venue	ether	5	Synthetic 400m 8-lane running track with grandstand and central field arena.	From Main Entrance, follow North-West promenade to the outer ring (350m).	28.548500	77.191500	https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.413658+05:30	2026-10-29 02:22:42.413658+05:30
6	Main Entrance	facility	\N	\N	Grand Campus Gate & Welcome Point. All participants arrive and begin walkthrough here.	Starting benchmark at the campus boundary road.	28.542000	77.191000	https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.414469+05:30	2026-10-29 02:22:42.414469+05:30
7	Registration Desk	facility	\N	\N	Fest credentials, biometric badge pickup, and delegation check-in counter.	Located 40m straight inside the Main Entrance under the reception canopy.	28.542800	77.191800	https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.414958+05:30	2026-10-29 02:22:42.414958+05:30
8	Accommodation Block A	facility	\N	\N	North Hostel Wing providing demo participant lodging with 250 beds and Wi-Fi.	From Registration Desk, head Northwest along Maple walkway for 180m.	28.544000	77.189000	https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.415345+05:30	2026-10-29 02:22:42.415345+05:30
9	Accommodation Block B	facility	\N	\N	South Hostel Wing providing demo participant lodging with 250 beds and study lounge.	From Block A, cross the West garden path (50m South).	28.544500	77.188000	https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.415708+05:30	2026-10-29 02:22:42.415708+05:30
10	Food Court	facility	\N	\N	Multi-cuisine athlete dining hall serving nutritious meals, snacks, and electrolyte stations.	Take the central concourse 180m northeast from Main Entrance.	28.545500	77.193500	https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.41616+05:30	2026-10-29 02:22:42.41616+05:30
11	Medical Centre	facility	\N	\N	24/7 sports physiotherapists, paramedics, first-aid response, and emergency ambulance bay.	Located 90m East of the Main Entrance, beside Water Court.	28.543000	77.193000	https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.416574+05:30	2026-10-29 02:22:42.416574+05:30
13	Main Auditorium	facility	\N	\N	Opening and closing ceremony hall, captain briefings, and cultural award nights.	Follow the East avenue 220m past the food court.	28.546500	77.194500	https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.417492+05:30	2026-10-29 02:22:42.417492+05:30
12	Help Desk	facility	\N	\N	Central inquiry kiosk for lost and found, transport queries, and general fest guidance.	Directly adjacent to the Registration Desk in the Welcome Plaza.	28.542500	77.192000	https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80	active	f	2026-10-29 02:22:42.417026+05:30	2026-10-29 02:22:42.417026+05:30
1	Fire Arena	sports_venue	fire	1	Indoor wooden court facility with 1200 capacity seating and electronic scoreboards.	From Main Entrance, walk straight 120m, take the first right past the central fountain.	28.545500	77.193000	https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80	active	t	2026-10-29 02:22:42.408079+05:30	2026-10-30 14:03:13.26253+05:30
14	audi	sports_venue	ether	\N			28.545000	77.192500	/images/cover.jpg	active	t	2026-11-02 21:42:29.732667+05:30	2026-11-02 21:42:29.732667+05:30
\.


--
-- Name: accommodation_blocks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.accommodation_blocks_id_seq', 4, true);


--
-- Name: accommodation_steps_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.accommodation_steps_id_seq', 7, true);


--
-- Name: announcements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.announcements_id_seq', 3, true);


--
-- Name: audit_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.audit_logs_id_seq', 142, true);


--
-- Name: info_cards_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.info_cards_id_seq', 4, true);


--
-- Name: leaderboard_rules_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.leaderboard_rules_id_seq', 1, false);


--
-- Name: matches_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.matches_id_seq', 6, true);


--
-- Name: participants_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.participants_id_seq', 1, false);


--
-- Name: registration_cards_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.registration_cards_id_seq', 5, true);


--
-- Name: results_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.results_id_seq', 2, true);


--
-- Name: roles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.roles_id_seq', 1, false);


--
-- Name: schedule_slots_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.schedule_slots_id_seq', 11, true);


--
-- Name: site_content_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.site_content_id_seq', 32, true);


--
-- Name: speakers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.speakers_id_seq', 9, true);


--
-- Name: sponsors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.sponsors_id_seq', 10, true);


--
-- Name: sports_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.sports_id_seq', 15, true);


--
-- Name: team_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.team_members_id_seq', 7, true);


--
-- Name: teams_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.teams_id_seq', 22, true);


--
-- Name: timeline_events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.timeline_events_id_seq', 5, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_seq', 11, true);


--
-- Name: venues_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.venues_id_seq', 14, true);


--
-- Name: accommodation_blocks accommodation_blocks_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accommodation_blocks
    ADD CONSTRAINT accommodation_blocks_name_key UNIQUE (name);


--
-- Name: accommodation_blocks accommodation_blocks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accommodation_blocks
    ADD CONSTRAINT accommodation_blocks_pkey PRIMARY KEY (id);


--
-- Name: accommodation_steps accommodation_steps_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accommodation_steps
    ADD CONSTRAINT accommodation_steps_pkey PRIMARY KEY (id);


--
-- Name: accommodation_steps accommodation_steps_step_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accommodation_steps
    ADD CONSTRAINT accommodation_steps_step_number_key UNIQUE (step_number);


--
-- Name: announcements announcements_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: info_cards info_cards_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.info_cards
    ADD CONSTRAINT info_cards_pkey PRIMARY KEY (id);


--
-- Name: leaderboard_rules leaderboard_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.leaderboard_rules
    ADD CONSTRAINT leaderboard_rules_pkey PRIMARY KEY (id);


--
-- Name: matches matches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_pkey PRIMARY KEY (id);


--
-- Name: participants participants_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.participants
    ADD CONSTRAINT participants_pkey PRIMARY KEY (id);


--
-- Name: registration_cards registration_cards_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cards
    ADD CONSTRAINT registration_cards_pkey PRIMARY KEY (id);


--
-- Name: results results_match_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.results
    ADD CONSTRAINT results_match_id_key UNIQUE (match_id);


--
-- Name: results results_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.results
    ADD CONSTRAINT results_pkey PRIMARY KEY (id);


--
-- Name: roles roles_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_name_key UNIQUE (name);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- Name: schedule_slots schedule_slots_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.schedule_slots
    ADD CONSTRAINT schedule_slots_pkey PRIMARY KEY (id);


--
-- Name: site_content site_content_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.site_content
    ADD CONSTRAINT site_content_key_key UNIQUE (key);


--
-- Name: site_content site_content_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.site_content
    ADD CONSTRAINT site_content_pkey PRIMARY KEY (id);


--
-- Name: speakers speakers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.speakers
    ADD CONSTRAINT speakers_pkey PRIMARY KEY (id);


--
-- Name: sponsors sponsors_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sponsors
    ADD CONSTRAINT sponsors_pkey PRIMARY KEY (id);


--
-- Name: sports sports_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sports
    ADD CONSTRAINT sports_name_key UNIQUE (name);


--
-- Name: sports sports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sports
    ADD CONSTRAINT sports_pkey PRIMARY KEY (id);


--
-- Name: team_members team_members_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.team_members
    ADD CONSTRAINT team_members_pkey PRIMARY KEY (id);


--
-- Name: teams teams_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teams
    ADD CONSTRAINT teams_pkey PRIMARY KEY (id);


--
-- Name: timeline_events timeline_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.timeline_events
    ADD CONSTRAINT timeline_events_pkey PRIMARY KEY (id);


--
-- Name: teams unique_team_per_sport; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teams
    ADD CONSTRAINT unique_team_per_sport UNIQUE (name, sport_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: venues venues_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.venues
    ADD CONSTRAINT venues_name_key UNIQUE (name);


--
-- Name: venues venues_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.venues
    ADD CONSTRAINT venues_pkey PRIMARY KEY (id);


--
-- Name: idx_announcements_published; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_announcements_published ON public.announcements USING btree (is_published, publish_date);


--
-- Name: idx_matches_sport; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_matches_sport ON public.matches USING btree (sport_id);


--
-- Name: idx_matches_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_matches_status ON public.matches USING btree (status);


--
-- Name: idx_matches_venue; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_matches_venue ON public.matches USING btree (venue_id);


--
-- Name: idx_schedule_slots_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_schedule_slots_date ON public.schedule_slots USING btree (event_date);


--
-- Name: idx_site_content_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_site_content_key ON public.site_content USING btree (key);


--
-- Name: idx_speakers_order; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_speakers_order ON public.speakers USING btree (display_order);


--
-- Name: idx_sponsors_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sponsors_category ON public.sponsors USING btree (category);


--
-- Name: idx_team_members_order; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_team_members_order ON public.team_members USING btree (display_order);


--
-- Name: idx_teams_sport; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teams_sport ON public.teams USING btree (sport_id);


--
-- Name: idx_timeline_start_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_timeline_start_time ON public.timeline_events USING btree (start_time);


--
-- Name: idx_venues_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_venues_type ON public.venues USING btree (type);


--
-- Name: accommodation_blocks accommodation_blocks_venue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accommodation_blocks
    ADD CONSTRAINT accommodation_blocks_venue_id_fkey FOREIGN KEY (venue_id) REFERENCES public.venues(id) ON DELETE SET NULL;


--
-- Name: accommodation_steps accommodation_steps_destination_facility_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accommodation_steps
    ADD CONSTRAINT accommodation_steps_destination_facility_id_fkey FOREIGN KEY (destination_facility_id) REFERENCES public.venues(id) ON DELETE SET NULL;


--
-- Name: accommodation_steps accommodation_steps_start_facility_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accommodation_steps
    ADD CONSTRAINT accommodation_steps_start_facility_id_fkey FOREIGN KEY (start_facility_id) REFERENCES public.venues(id) ON DELETE SET NULL;


--
-- Name: announcements announcements_match_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE SET NULL;


--
-- Name: announcements announcements_sport_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_sport_id_fkey FOREIGN KEY (sport_id) REFERENCES public.sports(id) ON DELETE SET NULL;


--
-- Name: announcements announcements_venue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_venue_id_fkey FOREIGN KEY (venue_id) REFERENCES public.venues(id) ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: matches matches_sport_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_sport_id_fkey FOREIGN KEY (sport_id) REFERENCES public.sports(id) ON DELETE CASCADE;


--
-- Name: matches matches_team_a_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_team_a_id_fkey FOREIGN KEY (team_a_id) REFERENCES public.teams(id) ON DELETE CASCADE;


--
-- Name: matches matches_team_b_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_team_b_id_fkey FOREIGN KEY (team_b_id) REFERENCES public.teams(id) ON DELETE CASCADE;


--
-- Name: matches matches_venue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_venue_id_fkey FOREIGN KEY (venue_id) REFERENCES public.venues(id) ON DELETE SET NULL;


--
-- Name: matches matches_winner_team_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_winner_team_id_fkey FOREIGN KEY (winner_team_id) REFERENCES public.teams(id) ON DELETE SET NULL;


--
-- Name: participants participants_team_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.participants
    ADD CONSTRAINT participants_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.teams(id) ON DELETE CASCADE;


--
-- Name: results results_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.results
    ADD CONSTRAINT results_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: results results_match_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.results
    ADD CONSTRAINT results_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;


--
-- Name: results results_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.results
    ADD CONSTRAINT results_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: results results_winner_team_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.results
    ADD CONSTRAINT results_winner_team_id_fkey FOREIGN KEY (winner_team_id) REFERENCES public.teams(id) ON DELETE SET NULL;


--
-- Name: teams teams_sport_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teams
    ADD CONSTRAINT teams_sport_id_fkey FOREIGN KEY (sport_id) REFERENCES public.sports(id) ON DELETE CASCADE;


--
-- Name: timeline_events timeline_events_sport_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.timeline_events
    ADD CONSTRAINT timeline_events_sport_id_fkey FOREIGN KEY (sport_id) REFERENCES public.sports(id) ON DELETE SET NULL;


--
-- Name: timeline_events timeline_events_venue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.timeline_events
    ADD CONSTRAINT timeline_events_venue_id_fkey FOREIGN KEY (venue_id) REFERENCES public.venues(id) ON DELETE SET NULL;


--
-- Name: users users_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id) ON DELETE RESTRICT;


--
-- Name: venues venues_sport_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.venues
    ADD CONSTRAINT venues_sport_id_fkey FOREIGN KEY (sport_id) REFERENCES public.sports(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict HoYJrVCjYdbDmRPE1Y4v5103Yj4ixOqYoqU5ABqm0ibjVREcwnL2LFIifeue1GN

