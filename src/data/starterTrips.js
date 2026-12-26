import { findCityById } from './cities';

function makeStop(cityId, suffix, modeFromPrev = 'flight') {
  const c = findCityById(cityId);
  return {
    uid: `stop-${cityId}-${suffix}`,
    name: c.name,
    shortName: c.shortName,
    region: c.region,
    code: c.code,
    lat: c.lat,
    lng: c.lng,
    modeFromPrev, // travel mode used for the leg arriving at this stop
    useRealRoad: false,
    roadCoords: null,
  };
}

/**
 * Default preloaded demo trip:
 * Raipur -> New Delhi [Flight] -> Jaipur [Train] -> Udaipur [Train] -> Mumbai [Flight] -> Goa [Flight]
 */
export function createDemoTrip() {
  return {
    title: 'My 2026 Travel Recap',
    stops: [
      makeStop('raipur', '1', 'flight'),
      makeStop('new-delhi', '2', 'flight'),
      makeStop('jaipur', '3', 'train'),
      makeStop('udaipur', '4', 'train'),
      makeStop('mumbai', '5', 'flight'),
      makeStop('goa', '6', 'flight'),
    ],
  };
}

export const STARTER_TRIPS = [
  {
    id: 'india-trip',
    label: 'India Trip',
    subtitle: 'Raipur → Goa · 6 stops',
    title: 'My 2026 Travel Recap',
    mapStyle: 'dark',
    projection: 'globe',
    routeColor: '#fb923c',
    stops: [
      makeStop('raipur', 'it1', 'flight'),
      makeStop('new-delhi', 'it2', 'flight'),
      makeStop('jaipur', 'it3', 'train'),
      makeStop('udaipur', 'it4', 'train'),
      makeStop('mumbai', 'it5', 'flight'),
      makeStop('goa', 'it6', 'flight'),
    ],
  },
  {
    id: 'goa-escape',
    label: 'Goa Escape',
    subtitle: 'Mumbai → South Goa · 4 stops',
    title: 'Weekend Goa Escape',
    mapStyle: 'vintage',
    projection: 'mercator',
    routeColor: '#14b8a6',
    stops: [
      makeStop('mumbai', 'ge1', 'car'),
      makeStop('pune', 'ge2', 'car'),
      makeStop('panaji', 'ge3', 'car'),
      makeStop('palolem', 'ge4', 'ship'),
    ],
  },
  {
    id: 'europe-hop',
    label: 'Europe Hop',
    subtitle: 'London → Santorini · 5 stops',
    title: 'Summer Across Europe',
    mapStyle: 'dark',
    projection: 'globe',
    routeColor: '#38bdf8',
    stops: [
      makeStop('london', 'eh1', 'flight'),
      makeStop('paris', 'eh2', 'train'),
      makeStop('zurich', 'eh3', 'train'),
      makeStop('rome', 'eh4', 'flight'),
      makeStop('santorini', 'eh5', 'ship'),
    ],
  },
];

export function cloneStarterTrip(starterId) {
  const found = STARTER_TRIPS.find((t) => t.id === starterId);
  if (!found) return null;
  const stamp = Date.now();
  return {
    ...found,
    stops: found.stops.map((s, idx) => ({
      ...s,
      uid: `stop-${stamp}-${idx}`,
      roadCoords: null,
      useRealRoad: false,
    })),
  };
}
