/** Names used by the backend. Keep them in sync with the Java enums. */

export const ROLES = {
  CUSTOMER: 'CUSTOMER',
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  SUPPORT: 'SUPPORT',
};

export const ALL_ROLES = Object.values(ROLES);

export const USER_STATUS = {
  ACTIVE: 'ACTIVE',
  BLOCKED: 'BLOCKED',
};

export const STUDIO_STATUS = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
};

export const APPROVAL_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export const CATEGORY_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
};

export const PAGE_SIZE = 12;

/* --------------------------------------------------------------------------
   Market vocabulary. Phase 1 is Mumbai and the shoot belt around it.
   -------------------------------------------------------------------------- */

/**
 * `value` is matched against the studio's `city` field by the backend search,
 * so it has to read the way owners type their city.
 */
export const DISTRICTS = [
  { value: 'Mumbai', label: 'Mumbai City', blurb: 'Andheri, Goregaon, Bandra, Lower Parel', lat: 19.076, lng: 72.8777, image: '/img/loc-mumbai.jpg' },
  { value: 'Thane', label: 'Thane', blurb: 'Ghodbunder, Majiwada, Kolshet', lat: 19.2183, lng: 72.9781, image: '/img/loc-thane.jpg' },
  { value: 'Navi Mumbai', label: 'Navi Mumbai', blurb: 'Vashi, Nerul, Belapur', lat: 19.033, lng: 73.0297, image: '/img/loc-navi-mumbai.jpg' },
  { value: 'Panvel', label: 'Panvel', blurb: 'Kamothe, Kharghar fringe', lat: 18.9894, lng: 73.1175, image: '/img/loc-panvel.jpg' },
  { value: 'Lonavala', label: 'Lonavala', blurb: 'Villas, hill bungalows, valleys', lat: 18.7546, lng: 73.4062, image: '/img/loc-lonavala.jpg' },
  { value: 'Karjat', label: 'Karjat', blurb: 'Farmhouses, riversides, forest', lat: 18.9107, lng: 73.3233, image: '/img/loc-karjat.jpg' },
  { value: 'Alibaug', label: 'Alibaug', blurb: 'Beach houses, coastal villas', lat: 18.6414, lng: 72.8722, image: '/img/loc-alibaug.jpg' },
];

/** Straight-line km between two coordinates. Good enough to pick the nearest belt. */
export function distanceKm(aLat, aLng, bLat, bLng) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** The listed district whose centre is closest to the given point. */
export function nearestDistrict(lat, lng) {
  return DISTRICTS.reduce((closest, district) => {
    const d = distanceKm(lat, lng, district.lat, district.lng);
    return !closest || d < closest.km ? { ...district, km: d } : closest;
  }, null);
}

/**
 * What the shoot is, in the words a producer uses. The backend has no
 * shoot-type column, so each one maps onto a seeded studio category and the
 * search sends `category`. Swap `category` for a real `shootType` filter when
 * studio-service grows one.
 */
export const SHOOT_TYPES = [
  { value: 'ad-film', label: 'Ad film', blurb: 'Commercials and brand films', category: 'Film Production', image: '/img/shoot-ad-film.jpg' },
  { value: 'feature', label: 'Film & web series', blurb: 'Features, shows, long format', category: 'Film Production', image: '/img/shoot-feature.jpg' },
  { value: 'music-video', label: 'Music video', blurb: 'Song films and promos', category: 'Videography', image: '/img/shoot-music-video.jpg' },
  { value: 'song', label: 'Song recording', blurb: 'Live rooms and vocal booths', category: 'Music Recording', image: '/img/shoot-song.jpg' },
  { value: 'podcast', label: 'Podcast', blurb: 'Treated rooms, multi mic', category: 'Podcasting', image: '/img/shoot-podcast.jpg' },
  { value: 'fashion', label: 'Fashion & editorial', blurb: 'Lookbooks and campaigns', category: 'Photography', image: '/img/shoot-fashion.jpg' },
  { value: 'portfolio', label: 'Portfolio', blurb: 'Headshots and audition reels', category: 'Photography', image: '/img/shoot-portfolio.jpg' },
  { value: 'dance', label: 'Dance & rehearsal', blurb: 'Sprung floors and mirrors', category: 'Dance', image: '/img/shoot-dance.jpg' },
  { value: 'event', label: 'Events', blurb: 'Workshops and launches', category: 'Events & Workshops', image: '/img/shoot-event.jpg' },
  // Twelve in total, which fills a four-column grid exactly. `icon` is the
  // fallback the card shows if a photo is missing or fails to decode.
  { value: 'product', label: 'Product & e-commerce', blurb: 'Tabletop sets and catalogue days', category: 'Photography', image: '/img/shoot-product.jpg', icon: 'product' },
  { value: 'wedding', label: 'Wedding & pre-wedding', blurb: 'Couple shoots and ceremonies', category: 'Photography', image: '/img/shoot-wedding.jpg', icon: 'wedding' },
  // No `image`: no free photo of a creator shoot could be sourced that was
  // both on-subject and clear of identifiable people. Pointing at a file that
  // does not exist would cost a failed request on every page load, so this one
  // runs on the designed fallback panel. Add `image: '/img/shoot-reels.jpg'`
  // once a real photo exists and the card picks it up.
  { value: 'reels', label: 'Reels & UGC', blurb: 'Vertical video, creator days', category: 'Videography', icon: 'reels' },
];

/**
 * Studios have a fixed setup; live locations are real places shot on site.
 * There is no backend column for this yet, so selecting one is a no-op filter
 * until studio-service gets a `spaceType`. Shown in the UI because the split
 * drives how people browse this market.
 */
export const SPACE_TYPES = [
  { value: 'STUDIO', label: 'Studio', blurb: 'Fixed setup, lights and cyclorama ready', image: '/img/space-studio.jpg' },
  { value: 'LIVE_LOCATION', label: 'Live location', blurb: 'Real homes, cafes, warehouses and streets', image: '/img/space-live.jpg' },
];

/** Booking lengths offered in the hero search, in hours. */
export const DURATION_PRESETS = [4, 8, 10, 12];

/* --------------------------------------------------------------------------
   Add-ons and enquiries (vanity vans, vehicles, live locations). These are a
   custom requirement, not a listing: a visitor sends an enquiry and our team
   follows up. Keep the enum names in sync with the Java enums.
   -------------------------------------------------------------------------- */

export const ENQUIRY_TYPE = {
  LIVE_LOCATION: 'LIVE_LOCATION',
  ADD_ON: 'ADD_ON',
};

export const ENQUIRY_STATUS = {
  NEW: 'NEW',
  IN_REVIEW: 'IN_REVIEW',
  CONTACTED: 'CONTACTED',
  CLOSED: 'CLOSED',
};

/** Add-on categories, in the order the catalogue groups them. `value` matches the Java enum. */
export const ADD_ON_CATEGORIES = [
  { value: 'VANITY_VAN', label: 'Vanity vans' },
  { value: 'VEHICLE', label: 'Vehicles' },
  { value: 'EQUIPMENT', label: 'Equipment' },
  { value: 'CREW', label: 'Crew' },
  { value: 'CATERING', label: 'Catering' },
  { value: 'OTHER', label: 'Other' },
];

/** How an add-on price reads next to the amount: "₹8,000 /day". */
export const PRICE_UNIT_LABELS = {
  PER_DAY: '/day',
  PER_HOUR: '/hour',
  PER_SHOOT: '/shoot',
  PER_PERSON: '/person',
};

/**
 * Suggested kinds of live location. Free text in the end (the form lets you type your own), but these cover the
 * common asks so most people just pick one. No one lists these: every live location is sourced on request.
 */
export const LIVE_LOCATION_TYPES = [
  'Hospital / clinic',
  'School / college',
  'Bungalow / villa',
  'Office / corporate',
  'Cafe / restaurant',
  'Hotel / resort',
  'Warehouse / factory',
  'Farmhouse',
  'Place of worship',
  'Government / institutional',
  'Street / outdoor',
  'Other',
];
