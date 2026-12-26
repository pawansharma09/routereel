import exifr from 'exifr';
import { distance as turfDistance, point as turfPoint } from '@turf/turf';
import { POPULAR_CITIES } from '../data/cities';

function findNearestOfflineCity(lat, lng) {
  let best = null;
  let bestKm = Infinity;
  const target = turfPoint([lng, lat]);
  for (const c of POPULAR_CITIES) {
    const km = turfDistance(target, turfPoint([c.lng, c.lat]), { units: 'kilometers' });
    if (km < bestKm) {
      bestKm = km;
      best = c;
    }
  }
  return best && bestKm <= 120 ? { ...best, distanceKm: bestKm } : null;
}

async function lookupPlaceName(lat, lng) {
  const offline = findNearestOfflineCity(lat, lng);
  if (offline && offline.distanceKm <= 25) {
    return {
      name: offline.name,
      shortName: offline.shortName,
      region: offline.region,
      country: offline.country || '',
      code: offline.code || '',
    };
  }

  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat.toFixed(5)}&lon=${lng.toFixed(5)}` +
      `&zoom=10&accept-language=en&addressdetails=1`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.county ||
        addr.state_district ||
        addr.state ||
        offline?.name ||
        'Photo Stop';
      const region = [addr.state, addr.country].filter(Boolean).join(', ');
      return {
        name: String(city).trim(),
        shortName: String(city).trim(),
        region: region || offline?.region || '',
        country: addr.country || offline?.country || '',
        code: '',
      };
    }
  } catch {
    // Graceful offline fallback below
  }

  if (offline) {
    return {
      name: offline.name,
      shortName: offline.shortName,
      region: offline.region,
      country: offline.country || '',
      code: offline.code || '',
    };
  }

  return {
    name: 'Photo Stop',
    shortName: 'Stop',
    region: `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
    country: '',
    code: '',
  };
}

function guessModeByDistance(km) {
  if (km < 12) return 'walking';
  if (km < 220) return 'car';
  if (km < 680) return 'train';
  return 'flight';
}

function formatShortDate(ts) {
  if (!Number.isFinite(ts) || ts <= 0) return '';
  try {
    return new Date(ts).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return '';
  }
}

/**
 * Reads date & saved location from dropped photos purely in the browser
 * (zero uploads), sorts chronologically, clusters nearby photos into stops,
 * and returns ready-to-animate stops plus a friendly summary message.
 */
export async function buildStopsFromPhotos(files, trackObjectUrl) {
  const imageFiles = Array.from(files || []).filter(
    (f) => f && (f.type.startsWith('image/') || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name || ''))
  );

  if (imageFiles.length === 0) {
    return {
      stops: [],
      skippedCount: 0,
      usedCount: 0,
      notice: 'Please choose one or more photo files.',
    };
  }

  const located = [];
  let skippedCount = 0;

  for (const file of imageFiles) {
    try {
      const meta = await exifr.parse(file, {
        gps: true,
        pick: ['latitude', 'longitude', 'DateTimeOriginal', 'CreateDate', 'ModifyDate'],
      });
      const lat = Number(meta?.latitude);
      const lng = Number(meta?.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng) && (Math.abs(lat) > 0.001 || Math.abs(lng) > 0.001)) {
        const rawDate = meta?.DateTimeOriginal || meta?.CreateDate || meta?.ModifyDate;
        const ts =
          rawDate instanceof Date
            ? rawDate.getTime()
            : rawDate
              ? new Date(rawDate).getTime()
              : file.lastModified || Date.now();
        located.push({
          file,
          lat,
          lng,
          timestamp: Number.isFinite(ts) ? ts : file.lastModified || Date.now(),
        });
      } else {
        skippedCount += 1;
      }
    } catch {
      skippedCount += 1;
    }
  }

  if (located.length === 0) {
    return {
      stops: [],
      skippedCount,
      usedCount: 0,
      notice:
        'None of those photos have a saved location. Turn on Location in your Camera settings, or add stops manually below.',
    };
  }

  // Sort chronologically (earliest stop first)
  located.sort((a, b) => a.timestamp - b.timestamp);

  // Cluster consecutive photos taken within 35 km into the same stop (up to 3 photos per stop)
  const clusters = [];
  for (const item of located) {
    const prev = clusters[clusters.length - 1];
    if (prev) {
      const km = turfDistance(
        turfPoint([prev.lng, prev.lat]),
        turfPoint([item.lng, item.lat]),
        { units: 'kilometers' }
      );
      if (km <= 35) {
        if (prev.items.length < 3) {
          prev.items.push(item);
        }
        continue;
      }
    }
    clusters.push({
      lat: item.lat,
      lng: item.lng,
      timestamp: item.timestamp,
      items: [item],
    });
  }

  const stamp = Date.now();
  const stops = [];
  for (let i = 0; i < clusters.length; i += 1) {
    const cl = clusters[i];
    const place = await lookupPlaceName(cl.lat, cl.lng);
    let modeFromPrev = 'flight';
    if (i > 0) {
      const prev = clusters[i - 1];
      const km = turfDistance(
        turfPoint([prev.lng, prev.lat]),
        turfPoint([cl.lng, cl.lat]),
        { units: 'kilometers' }
      );
      modeFromPrev = guessModeByDistance(km);
    }

    const photos = cl.items.map((it, pIdx) => ({
      id: `photo-auto-${stamp}-${i}-${pIdx}`,
      url: trackObjectUrl(URL.createObjectURL(it.file)),
      caption: '',
    }));

    stops.push({
      uid: `stop-auto-${stamp}-${i}`,
      name: place.name,
      shortName: place.shortName,
      region: place.region,
      country: place.country,
      code: place.code,
      lat: cl.lat,
      lng: cl.lng,
      modeFromPrev,
      legLabel: '',
      caption: formatShortDate(cl.timestamp),
      useRealRoad: false,
      roadCoords: null,
      photos,
    });
  }

  let notice = '';
  if (skippedCount > 0) {
    notice = `Added ${stops.length} stop${stops.length === 1 ? '' : 's'}! ${skippedCount} photo${
      skippedCount === 1 ? ' had' : 's had'
    } no saved location, so we skipped ${skippedCount === 1 ? 'it' : 'them'}.`;
  } else if (stops.length === 1) {
    notice = 'Added 1 stop from your photos — add one more city to animate your route!';
  } else {
    notice = `Built ${stops.length} stops in date order from your photos!`;
  }

  return {
    stops,
    skippedCount,
    usedCount: located.length,
    notice,
  };
}
