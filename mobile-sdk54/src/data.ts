// data.ts — Impulse: dataset, filters, money/countdown helpers.
// Ported from the Impulse design handoff (app-data.jsx).
import { useEffect, useState } from 'react';

// ── categories (filter rail) ─────────────────────────────────
export const CATEGORIES = [
  'All',
  'Bowling',
  'Karaoke',
  'Escape rooms',
  'Mini golf',
  'Pool',
  'Comedy',
  'Live music',
  'Darts',
];

// Venues pick their category in venue-web from a different list ("Mini Golf",
// "Escape Room", "Pool / Billiards", "Bar", …), so backend values rarely match
// the labels above character-for-character. Every deal's category goes through
// canonicalCat() so filters, preferences and map icons compare like with like.
const CAT_ALIASES: Record<string, string> = {
  bowling: 'Bowling', tenpin: 'Bowling',
  karaoke: 'Karaoke',
  escaperoom: 'Escape rooms',
  minigolf: 'Mini golf', puttputt: 'Mini golf',
  pool: 'Pool', poolbilliard: 'Pool', billiard: 'Pool', poolbar: 'Pool', snooker: 'Pool',
  comedy: 'Comedy',
  livemusic: 'Live music', music: 'Live music', gig: 'Live music',
  dart: 'Darts',
  bar: 'Bar', rooftopbar: 'Bar', pub: 'Bar', cocktailbar: 'Bar', drink: 'Bar',
  restaurant: 'Restaurant', food: 'Restaurant', dining: 'Restaurant',
  cafe: 'Cafe', coffee: 'Cafe',
  arcade: 'Arcade', game: 'Arcade',
  other: 'Other',
};

const catKey = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');

/** Canonical display label for a raw category; unknown ones pass through trimmed. */
export function canonicalCat(raw: string | null | undefined): string {
  const s = (raw ?? '').trim();
  return CAT_ALIASES[catKey(s)] ?? (s || 'Other');
}

/** Filter options: the core list, plus any other category live deals carry. */
export function categoryOptions(drops: { cat: string }[]): string[] {
  const core = CATEGORIES.filter((c) => c !== 'All');
  const extra = Array.from(new Set(drops.map((d) => canonicalCat(d.cat)))).filter((c) => !core.includes(c));
  return [...core, ...extra];
}

// ── Sydney suburbs (home-base search + area picker) ──────────
// Local list so search is instant and offline; swap for a Places-backed
// autocomplete when a web-enabled Google key exists.
export const SYDNEY_SUBURBS = [
  'Alexandria', 'Annandale', 'Ashfield', 'Auburn', 'Avalon Beach', 'Balmain',
  'Bankstown', 'Barangaroo', 'Baulkham Hills', 'Bellevue Hill', 'Bexley',
  'Blacktown', 'Bondi', 'Bondi Beach', 'Bondi Junction', 'Botany', 'Bronte',
  'Burwood', 'Cabramatta', 'Camperdown', 'Campsie', 'Caringbah', 'Carlton',
  'Castle Hill', 'Chatswood', 'Chippendale', 'Clovelly', 'Collaroy', 'Concord',
  'Coogee', 'Cremorne', 'Cronulla', 'Crows Nest', 'Darlinghurst', 'Darling Harbour',
  'Dee Why', 'Double Bay', 'Drummoyne', 'Dulwich Hill', 'Earlwood', 'Eastwood',
  'Edgecliff', 'Enmore', 'Epping', 'Erskineville', 'Fairfield', 'Five Dock',
  'Forest Lodge', 'Freshwater', 'Gladesville', 'Glebe', 'Gordon', 'Granville',
  'Greenwich', 'Haberfield', 'Haymarket', 'Homebush', 'Hornsby', 'Hurstville',
  'Kensington', 'Kingsford', 'Kirribilli', 'Kogarah', 'Lane Cove', 'Leichhardt',
  'Lewisham', 'Lidcombe', 'Lilyfield', 'Liverpool', 'Maroubra', 'Marrickville',
  'Mascot', 'Manly', 'Menai', 'Milsons Point', 'Miranda', 'Mona Vale', 'Mosman',
  'Mount Druitt', 'Narrabeen', 'Neutral Bay', 'Newport', 'Newtown', 'North Ryde',
  'North Sydney', 'Paddington', 'Parramatta', 'Penrith', 'Petersham', 'Potts Point',
  'Pyrmont', 'Randwick', 'Redfern', 'Rhodes', 'Rockdale', 'Rose Bay', 'Rosebery',
  'Rozelle', 'Ryde', 'St Ives', 'St Leonards', 'St Peters', 'Stanmore', 'Strathfield',
  'Surry Hills', 'Sutherland', 'Sydenham', 'Sydney CBD', 'Sydney Olympic Park',
  'Tempe', 'The Rocks', 'Ultimo', 'Vaucluse', 'Waterloo', 'Waverley', 'Wentworthville',
  'Westmead', 'Wolli Creek', 'Woollahra', 'Woolloomooloo', 'Zetland',
];

// ── accessibility options (onboarding) ──────────────────────
// Shared taxonomy — mirrors the venue-side "accessibility features" list in
// venue-web so a user's needs can later be matched against venue features.
export const ACCESSIBILITY_OPTIONS = [
  'Wheelchair access',
  'Step-free entry',
  'Accessible bathroom',
  'Hearing assistance',
  'Vision assistance',
  'Low-sensory / quiet space',
  'Service animal friendly',
];

// ── helpers ──────────────────────────────────────────────────
/** "$30" for whole dollars, "$27.30" otherwise — never "$27.3" or float noise. */
export const money = (n: number) => {
  const cents = Math.round(n * 100);
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
};
export const pct = (now: number, usual: number) => Math.round((1 - now / usual) * 100);

// live countdown to a target timestamp
export function useCountdown(target: number | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!target) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [target]);
  if (!target) return 0;
  return Math.max(0, target - now);
}

export function fmtCountdown(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(ss)}` : `${m}:${p(ss)}`;
}

// ── dataset: Sydney drops ────────────────────────────────────
export type Drop = {
  id: string;
  venueId: string;
  venue: string;
  cat: string;
  suburb: string;
  km: number;
  now: number;
  usual: number;
  unit: string;
  status: 'now' | 'later';
  window: string;
  hotMin: number | null;
  rating: number;
  blurb: string;
  gets: string;
  addr: string;
  target: number | null;
  cap: number;
  latitude: number | null;
  longitude: number | null;
  image: string | null;   // real venue photo URL, or null → category placeholder
  images: string[];       // every venue photo, cover first, for the detail slideshow
  video: { url: string; poster: string | null } | null;  // the deal's Discover video
  /** Falling-discount deals: each slot's price now, and bookings left at it
   *  before the discount steps down (null: it won't). `now` is the cheapest. */
  slotPrices?: Record<string, { now: number; left: number | null }>;
  /** Set by onePerVenue: how many other live deals this venue has. */
  moreAtVenue?: number;
  /** deal (default): a discount. standard: the venue's usual price, bookable
   *  when it has no deal. venue: nothing to book today, browse only. */
  kind?: DropKind;
};

export type DropKind = 'deal' | 'standard' | 'venue';
const KIND_ORDER: Record<DropKind, number> = { deal: 0, standard: 1, venue: 2 };
export const dropKind = (d: Pick<Drop, 'kind'>): DropKind => d.kind ?? 'deal';

/** A map pin's text: the price, or for a browse-only venue its (short) name. */
export const pinLabel = (d: Pick<Drop, 'kind' | 'now' | 'venue'>): string =>
  d.kind === 'venue' ? (d.venue.length > 14 ? `${d.venue.slice(0, 13)}…` : d.venue) : money(d.now);

// max party each venue fits (drives the party-size filter)
const CAPS: Record<string, number> = {
  pins: 6, lockup: 8, sidepocket: 8, puttlane: 8,
  echoroom: 8, frontroom: 10, frequency: 10, bullseye: 6,
};

// hotMin → minutes from load until the slot ends (drives the live countdown
// on the most time-critical drops). window → human label for the rest.
const T0 = Date.now();

type RawDrop = Omit<Drop, 'venueId' | 'target' | 'cap' | 'latitude' | 'longitude' | 'image' | 'images' | 'video'>;

const RAW: RawDrop[] = [
  {
    id: 'pins', venue: 'Pins & Needles', cat: 'Bowling', suburb: 'Moore Park',
    km: 1.2, now: 18, usual: 24, unit: '/lane', status: 'now',
    window: 'On now · ends 9:00pm', hotMin: null, rating: 4.6,
    blurb: 'Six lanes held back for tonight. Neon, a decent jukebox, and a kitchen that does the job after a few frames.',
    gets: 'One lane, up to 6 players, 1 hour.',
    addr: '2 Lang Rd, Moore Park',
  },
  {
    id: 'lockup', venue: 'The Lockup', cat: 'Escape rooms', suburb: 'Newtown',
    km: 3.4, now: 28, usual: 39, unit: 'pp', status: 'now',
    window: 'On now · last room 8:00pm', hotMin: 128, rating: 4.8,
    blurb: "Two new rooms, one very old building. The 'Tax Office' room has the best twist in the inner west.",
    gets: '60-minute room for your group.',
    addr: '14 Wilson St, Newtown',
  },
  {
    id: 'sidepocket', venue: 'Side Pocket', cat: 'Pool', suburb: 'Enmore',
    km: 4.0, now: 12, usual: 18, unit: '/table·hr', status: 'now',
    window: 'On now · ends 6:00pm', hotMin: 47, rating: 4.4,
    blurb: "Eight tables, cheap before six, loud after. Arvo rates while the felt's still quiet.",
    gets: 'One table, per hour.',
    addr: '118 Enmore Rd, Enmore',
  },
  {
    id: 'puttlane', venue: 'Putt Lane', cat: 'Mini golf', suburb: 'Darlinghurst',
    km: 1.8, now: 15, usual: 21, unit: 'pp', status: 'now',
    window: 'On now · ends 10:00pm', hotMin: null, rating: 4.3,
    blurb: 'Nine holes in the dark, blacklight everywhere, a bar at the ninth. More fun than it has any right to be.',
    gets: 'Nine holes, one round.',
    addr: '33 Oxford St, Darlinghurst',
  },
  {
    id: 'echoroom', venue: 'Echo Room', cat: 'Karaoke', suburb: 'CBD',
    km: 2.1, now: 22, usual: 30, unit: '/room·hr', status: 'later',
    window: 'From 7:00pm tonight', hotMin: null, rating: 4.7,
    blurb: 'Private rooms, no minimum spend, a song book that actually has the good stuff. Bring your worst.',
    gets: 'Private room, up to 8, per hour.',
    addr: 'Level 2, 401 Sussex St, CBD',
  },
  {
    id: 'frontroom', venue: 'The Front Room', cat: 'Comedy', suburb: 'Newtown',
    km: 3.5, now: 16, usual: 25, unit: 'pp', status: 'later',
    window: 'Doors 8:00pm tonight', hotMin: null, rating: 4.5,
    blurb: "A tight five from six comics, hosted by someone who's almost famous. Back room of a pub, exactly as it should be.",
    gets: "One ticket, tonight's lineup.",
    addr: '91 King St, Newtown',
  },
  {
    id: 'frequency', venue: 'Frequency', cat: 'Live music', suburb: 'Marrickville',
    km: 5.2, now: 20, usual: 32, unit: 'pp', status: 'later',
    window: '8:30pm tonight', hotMin: null, rating: 4.6,
    blurb: "Three local bands, one good room, a sound guy who cares. The kind of night you'll claim you discovered first.",
    gets: 'One ticket, three sets.',
    addr: '7 Sydenham Rd, Marrickville',
  },
  {
    id: 'bullseye', venue: 'Bullseye Social', cat: 'Darts', suburb: 'Chippendale',
    km: 2.4, now: 19, usual: 28, unit: '/oche·hr', status: 'now',
    window: 'On now · ends 11:00pm', hotMin: null, rating: 4.5,
    blurb: "Digital oches, frozen margs, a leaderboard that'll ruin friendships. Built for a group that can't decide.",
    gets: 'One oche, up to 6, per hour.',
    addr: '5 Kensington St, Chippendale',
  },
];

// real Sydney coordinates for each seed drop
export type LatLng = { latitude: number; longitude: number };
export const LATLNG: Record<string, LatLng> = {
  pins: { latitude: -33.8975, longitude: 151.2236 },       // Moore Park
  lockup: { latitude: -33.8990, longitude: 151.1790 },     // Newtown
  sidepocket: { latitude: -33.9015, longitude: 151.1718 }, // Enmore
  puttlane: { latitude: -33.8788, longitude: 151.2188 },   // Darlinghurst
  echoroom: { latitude: -33.8779, longitude: 151.2031 },   // CBD
  frontroom: { latitude: -33.8965, longitude: 151.1801 },  // Newtown
  frequency: { latitude: -33.9112, longitude: 151.1558 },  // Marrickville
  bullseye: { latitude: -33.8885, longitude: 151.1985 },   // Chippendale
};

export const DROPS: Drop[] = RAW.map((d) => ({
  ...d,
  venueId: d.id,
  target: d.hotMin ? T0 + d.hotMin * 60000 : null,
  cap: CAPS[d.id],
  latitude: LATLNG[d.id]?.latitude ?? null,
  longitude: LATLNG[d.id]?.longitude ?? null,
  image: null,
  images: [],
  video: null,
}));

/**
 * Listings are per venue, not per deal: a venue with 20 deals still gets one
 * card. Keeps each venue's best deal (live before later, then the biggest
 * discount, then the one ending soonest), in the position of the venue's
 * first deal in `drops`, and notes how many more it has in moreAtVenue.
 */
export function onePerVenue(drops: Drop[]): Drop[] {
  // A deal always beats the venue's full-price offer, which beats browse-only.
  const rank = (d: Drop) => [KIND_ORDER[dropKind(d)], d.status === 'now' ? 0 : 1, -(d.usual > 0 ? pct(d.now, d.usual) : 0), d.target ?? Infinity];
  const better = (a: Drop, b: Drop) => {
    const ra = rank(a), rb = rank(b);
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] < rb[i];
    return false;
  };
  const best = new Map<string, Drop>();
  const count = new Map<string, number>();
  const order: string[] = [];
  for (const d of drops) {
    const key = d.venueId || d.venue;
    const cur = best.get(key);
    if (!cur) order.push(key);
    if (!cur || better(d, cur)) best.set(key, d);
    if (dropKind(d) === 'deal') count.set(key, (count.get(key) ?? 0) + 1);
  }
  return order.map((k) => {
    const b = best.get(k)!;
    const deals = count.get(k) ?? 0;
    return { ...b, moreAtVenue: dropKind(b) === 'deal' ? deals - 1 : deals };
  });
}

// region that frames all of the drops (Sydney inner-city)
export const SYDNEY_REGION = {
  latitude: -33.892,
  longitude: 151.195,
  latitudeDelta: 0.075,
  longitudeDelta: 0.075,
};

// Approximate centre for Sydney suburbs, keyed by lowercase name. Backend deals
// frequently arrive without venue coordinates, so we fall back to the suburb to
// still place a pin (see dropCoords). Add suburbs here as new ones appear.
export const SUBURB_COORDS: Record<string, LatLng> = {
  'sydney cbd': { latitude: -33.8688, longitude: 151.2093 },
  'cbd': { latitude: -33.8688, longitude: 151.2093 },
  'sydney': { latitude: -33.8688, longitude: 151.2093 },
  'surry hills': { latitude: -33.8846, longitude: 151.2110 },
  'newtown': { latitude: -33.8983, longitude: 151.1793 },
  'bondi': { latitude: -33.8915, longitude: 151.2767 },
  'bondi beach': { latitude: -33.8908, longitude: 151.2743 },
  'marrickville': { latitude: -33.9112, longitude: 151.1558 },
  'enmore': { latitude: -33.9015, longitude: 151.1718 },
  'darlinghurst': { latitude: -33.8788, longitude: 151.2188 },
  'redfern': { latitude: -33.8926, longitude: 151.2043 },
  'chippendale': { latitude: -33.8885, longitude: 151.1985 },
  'glebe': { latitude: -33.8797, longitude: 151.1855 },
  'paddington': { latitude: -33.8846, longitude: 151.2270 },
  'manly': { latitude: -33.7969, longitude: 151.2870 },
  'moore park': { latitude: -33.8975, longitude: 151.2236 },
  'strathfield': { latitude: -33.8791, longitude: 151.0817 },
};

// Best-effort coordinates for a drop: exact venue location if the backend has
// it, otherwise the centre of its suburb, otherwise null (can't be mapped).
export function dropCoords(d: Drop): LatLng | null {
  if (d.latitude != null && d.longitude != null) {
    return { latitude: d.latitude, longitude: d.longitude };
  }
  const key = (d.suburb || '').trim().toLowerCase();
  return SUBURB_COORDS[key] ?? null;
}

// areas present in the dataset (for the filter sheet)
export const AREAS = Array.from(new Set(DROPS.map((d) => d.suburb)));

// Real venue photo (uploaded via venue-web) if there is one, else undefined —
// callers pass this straight to <Placeholder uri>, which shows a clean
// category-labelled placeholder graphic (no network image) when uri is unset.
export function venuePhotoUrl(d: Pick<Drop, 'image'>): string | undefined {
  return d.image ?? undefined;
}

// ── filters ──────────────────────────────────────────────────
export type Filters = {
  cats: string[];
  areas: string[];
  when: 'all' | 'now' | 'later';
  party: number;
  maxPrice: number;
  sort: 'closest' | 'price' | 'rating';
};

// The price slider's top stop, which means "Any price" — not "$200 or less".
export const PRICE_MAX = 200;

export const DEFAULT_FILTERS: Filters = {
  cats: [], areas: [], when: 'all', party: 1, maxPrice: PRICE_MAX, sort: 'closest',
};

export function applyFilters(list: Drop[], f: Filters): Drop[] {
  const cats = new Set(f.cats.map(canonicalCat));
  const areas = new Set(f.areas.map((a) => a.trim().toLowerCase()));
  let out = list.filter(
    (d) =>
      (cats.size === 0 || cats.has(canonicalCat(d.cat))) &&
      (areas.size === 0 || areas.has((d.suburb || '').trim().toLowerCase())) &&
      (f.when === 'all' || d.status === f.when) &&
      (d.cap ?? Infinity) >= f.party &&
      (f.maxPrice >= PRICE_MAX || d.now <= f.maxPrice),
  );
  if (f.sort === 'closest') out = [...out].sort((a, b) => a.km - b.km);
  else if (f.sort === 'price') out = [...out].sort((a, b) => a.now - b.now);
  else if (f.sort === 'rating') out = [...out].sort((a, b) => b.rating - a.rating);
  return out;
}

export function activeFilterCount(f: Filters): number {
  let n = 0;
  n += f.cats.length ? 1 : 0;
  n += f.areas.length ? 1 : 0;
  n += f.when !== 'all' ? 1 : 0;
  n += f.party > 1 ? 1 : 0;
  n += f.maxPrice < PRICE_MAX ? 1 : 0;
  n += f.sort !== 'closest' ? 1 : 0;
  return n;
}

// ── plan (claimed slot) ──────────────────────────────────────
export type Plan = {
  code: string;
  bookingId?: string;  // backend booking ID (set when booked via API)
  dropId: string;
  venue: string;
  cat: string;
  party: number;
  time: string;
  slotAt: number | null;       // slot start (epoch ms), when known
  total: number;
  status: BookingStatus;
  paymentNote: string | null;  // balance-charge outcome, set when the venue scans the code
  needsCard?: boolean;         // my card couldn't be held — show "Update card"
  hasVoting?: boolean;         // a Huddle — opens the huddle sheet
  isSplit?: boolean;           // Huddle Pay — opens the split view
};

export const genCode = () => 'IMP-' + Math.floor(1000 + Math.random() * 9000);

// ── API → Drop adapter ───────────────────────────────────────
// Converts a backend ApiDeal (from GET /deals) into the Drop shape used
// by the UI, filters, and map. Import ApiDeal from './api'.
import type { ApiDeal, ApiBooking, ApiBrowseVenue, BookingStatus } from './api';

/** A venue with nothing bookable today, shaped like a deal so the feed, map
 *  and detail screen can show it (browse_only: no price, no Book button). */
export function venueToApiDeal(v: ApiBrowseVenue): ApiDeal {
  return {
    id: `venue:${v.id}`,
    venue_id: v.id,
    venue_name: v.name,
    venue_address: v.address,
    venue_suburb: v.suburb,
    venue_lat: v.lat,
    venue_lng: v.lng,
    venue_avg_rating: v.avg_rating,
    venue_image_url: v.image_url,
    venue_image_urls: v.image_urls,
    reel_video_url: v.reel_video_url,
    reel_poster_url: v.reel_poster_url,
    title: v.name,
    auto_title: true,
    category: v.category,
    description: v.description,
    unit: null,
    original_price: 0,
    discount_pct: 0,
    deal_price: 0,
    date: '',
    slots: [],
    max_group_size: 99,
    total_spots: 0,
    spots_remaining: 0,
    is_active: true,
    expires_at: null,
    created_at: '',
    browse_only: true,
  };
}

/** The feed's list: every deal (standard offers included), then a browse-only
 *  stand-in for each venue that has none. */
export function withBrowseVenues(deals: ApiDeal[], venues: ApiBrowseVenue[]): ApiDeal[] {
  const listed = new Set(deals.map((d) => d.venue_id));
  return [...deals, ...venues.filter((v) => !listed.has(v.id)).map(venueToApiDeal)];
}

export function apiDealToDrop(d: ApiDeal, userLat?: number, userLng?: number): Drop {
  // Distance from user (requires venue coordinates and user location)
  let km = 0;
  if (
    userLat !== undefined && userLng !== undefined &&
    d.venue_lat !== null && d.venue_lng !== null
  ) {
    km = haversineKm(userLat, userLng, d.venue_lat, d.venue_lng);
  }

  const kind: DropKind = d.browse_only ? 'venue' : d.is_standard ? 'standard' : 'deal';

  // expires_at drives the "hot" countdown and now/later status
  const expiresMs = d.expires_at ? new Date(d.expires_at).getTime() : null;
  const msLeft = expiresMs ? expiresMs - Date.now() : null;
  const status: 'now' | 'later' = msLeft !== null && msLeft > 0 ? 'now' : 'later';
  const hotMin = msLeft !== null && msLeft > 0 ? Math.round(msLeft / 60_000) : null;

  // Human-readable availability window
  const openSlots = upcomingSlots(d.date, d.slots);
  const day = dealDayLabel(d.date);
  const window =
    kind === 'venue'
      ? 'Nothing to book today'
      : kind === 'standard'
      ? openSlots.length > 0 ? `Book from ${openSlots[0]}` : 'Booked out today'
      : openSlots.length > 0
      ? day
        ? `${day} · ${slotSummary(openSlots)}`
        : status === 'now'
          ? `On now · ${slotSummary(openSlots)}`
          : `From ${openSlots[0]} tonight`
      : d.date;

  const slotPrices = d.price_drops?.length && d.slot_prices?.length
    ? Object.fromEntries(d.slot_prices.map((p) => [p.slot, { now: p.deal_price, left: p.left_at_price }]))
    : undefined;

  return {
    id: d.id,
    venueId: d.venue_id,
    venue: d.venue_name,
    cat: canonicalCat(d.category),
    suburb: d.venue_suburb ?? '',
    km: Math.round(km * 10) / 10,
    now: slotPrices ? Math.min(...Object.values(slotPrices).map((p) => p.now)) : d.deal_price,
    usual: d.original_price,
    unit: d.unit ?? 'pp',
    status,
    window,
    hotMin: kind === 'deal' ? hotMin : null,
    rating: d.venue_avg_rating,
    // The intro is the venue's description, or nothing: falling back to the
    // title repeated it under "What you get". An unnamed deal already shows its
    // description there, so its intro stays empty too.
    blurb: d.auto_title ? '' : d.description ?? '',
    // An unnamed deal's title just repeats the venue and price shown above it.
    gets: kind === 'venue' ? ''
      : d.auto_title ? d.description || (kind === 'standard' ? 'Book at the usual price' : `${Math.round(d.discount_pct)}% off`)
      : d.title,
    addr: d.venue_address ?? '',
    // Only deals count down: the usual price isn't going anywhere.
    target: kind === 'deal' ? expiresMs : null,
    cap: d.max_group_size,
    latitude: d.venue_lat,
    longitude: d.venue_lng,
    image: d.venue_image_url,
    images: d.venue_image_urls?.length ? d.venue_image_urls : d.venue_image_url ? [d.venue_image_url] : [],
    video: d.reel_video_url ? { url: d.reel_video_url, poster: d.reel_poster_url ?? null } : null,
    slotPrices,
    kind,
  };
}

/** Convert a backend ApiBooking into the Plan shape used by PlansScreen. */
export function apiBookingToPlan(b: ApiBooking): Plan {
  return {
    code: b.confirmation_code ?? '',   // null until every share is in
    bookingId: b.id,
    dropId: b.deal_id,
    venue: b.venue_name,
    cat: canonicalCat(b.deal_category),
    party: b.num_people,
    time: b.slot_time,
    slotAt: b.slot_at ? new Date(b.slot_at).getTime() : null,
    total: b.total_paid,
    status: b.status,
    paymentNote: b.payment_note,
    needsCard: b.card_needs_update,
    hasVoting: b.has_voting,
    isSplit: b.is_split,
  };
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── slots that haven't started ───────────────────────────────
// Deals list their day as text ("Thursday 26 November 2026") and their slots
// as "3:00 PM", both in the venue's time zone (Sydney, as on the server).
const VENUE_TZ = 'Australia/Sydney';
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december'];

/** Wall-clock minutes since an epoch-free origin, for comparing local times. */
const wallKey = (y: number, mo: number, d: number, h: number, mi: number) =>
  Date.UTC(y, mo, d, h, mi) / 60000;

function venueNowKey(now: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-AU', {
      timeZone: VENUE_TZ, year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
    }).formatToParts(now).map((p) => [p.type, p.value]),
  );
  return wallKey(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
}

function slotKey(dateText: string, slot: string): number | null {
  const d = dateText.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  const t = slot.match(/(\d{1,2}):(\d{2})\s*([AaPp])[Mm]/);
  if (!d || !t) return null;
  const mo = MONTHS.indexOf(d[2].toLowerCase());
  if (mo < 0) return null;
  const h = (+t[1] % 12) + (t[3].toLowerCase() === 'p' ? 12 : 0);
  return wallKey(+d[3], mo, +d[1], h, +t[2]);
}

/** A few slots read best listed; a long run reads as its span and a count
 *  ("8:00 PM – 11:00 PM · 4 times") instead of every time spelled out. */
export function slotSummary(slots: string[]): string {
  if (slots.length <= 3) return slots.join(', ');
  return `${slots[0]} – ${slots[slots.length - 1]} · ${slots.length} times`;
}

/** "Tomorrow" or the weekday for a deal on a later day than today (Sydney);
 *  null for today's deals, or when the date can't be read. */
export function dealDayLabel(dateText: string, now = new Date()): string | null {
  const d = slotKey(dateText, '12:00 AM');
  if (d === null) return null;
  const n = venueNowKey(now);
  const today = n - (n % 1440);
  const days = Math.round((d - today) / 1440);
  if (days <= 0) return null;
  if (days === 1) return 'Tomorrow';
  return dateText.split(/\s+/)[0] || null;
}

/** The slots that haven't started yet. A slot whose time can't be read is kept
 *  (the server still checks it). */
export function upcomingSlots(dateText: string, slots: string[], now = new Date()): string[] {
  const nowKey = venueNowKey(now);
  return slots.filter((s) => {
    const k = slotKey(dateText, s);
    return k === null || k > nowKey;
  });
}
