/**
 * Free OpenStreetMap place lookup with friendly plain-English error messages.
 */
export async function searchPlaces(query, signal) {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    format: 'json',
    limit: '5',
    q: trimmed,
    'accept-language': 'en',
    addressdetails: '1',
  });

  const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
  let res;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Could not search right now. Pick a popular city below or check your internet.');
  }

  if (!res.ok) {
    throw new Error('Place search is busy right now. Try picking from the list below.');
  }

  const raw = await res.json();
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, idx) => {
      const addr = item.address || {};
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.state_district ||
        (item.display_name || '').split(',')[0] ||
        'Unknown place';
      const stateOrCountry = [addr.state, addr.country].filter(Boolean).join(', ');
      const fallbackRegion = (item.display_name || '')
        .split(',')
        .slice(1, 3)
        .map((s) => s.trim())
        .filter(Boolean)
        .join(', ');

      return {
        id: `search-${item.place_id || idx}`,
        name: city.trim(),
        shortName: city.trim(),
        region: stateOrCountry || fallbackRegion || '',
        country: addr.country || '',
        code: '',
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      };
    })
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
}
