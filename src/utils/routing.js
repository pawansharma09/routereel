import {
  along as turfAlong,
  bearing as turfBearing,
  greatCircle as turfGreatCircle,
  length as turfLength,
  lineString as turfLineString,
  point as turfPoint,
} from '@turf/turf';
import { clamp, easeInOutCubic, lerp } from './format';

const roadCache = new Map();
export const ROAD_CAPABLE_MODES = ['car', 'bus', 'motorbike'];

function unwrapLongitudes(coords) {
  if (!coords || coords.length === 0) return [];
  const out = [[coords[0][0], coords[0][1]]];
  for (let i = 1; i < coords.length; i += 1) {
    let lng = coords[i][0];
    const lat = coords[i][1];
    const prevLng = out[i - 1][0];
    while (lng - prevLng > 180) lng -= 360;
    while (lng - prevLng < -180) lng += 360;
    out.push([lng, lat]);
  }
  return out;
}

function buildCurvedCoords(from, to, bendRatio = 0.14, steps = 72) {
  const x0 = from.lng;
  const y0 = from.lat;
  let x2 = to.lng;
  const y2 = to.lat;

  if (x2 - x0 > 180) x2 -= 360;
  if (x2 - x0 < -180) x2 += 360;

  const dx = x2 - x0;
  const dy = y2 - y0;
  const chord = Math.hypot(dx, dy);
  if (chord < 0.0001) {
    return [
      [x0, y0],
      [x2, y2],
    ];
  }

  const nx = -dy / chord;
  const ny = dx / chord;
  const offset = chord * bendRatio;
  const cx = (x0 + x2) / 2 + nx * offset;
  const cy = (y0 + y2) / 2 + ny * offset;

  const coords = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const inv = 1 - t;
    const x = inv * inv * x0 + 2 * inv * t * cx + t * t * x2;
    const y = inv * inv * y0 + 2 * inv * t * cy + t * t * y2;
    coords.push([x, clamp(y, -85, 85)]);
  }
  return coords;
}

function buildFlightCoords(from, to) {
  const start = turfPoint([from.lng, from.lat]);
  const end = turfPoint([to.lng, to.lat]);

  let coords = [];
  try {
    const gc = turfGreatCircle(start, end, { npoints: 96 });
    if (gc.geometry.type === 'LineString') {
      coords = unwrapLongitudes(gc.geometry.coordinates);
    } else if (gc.geometry.type === 'MultiLineString') {
      coords = unwrapLongitudes(gc.geometry.coordinates.flat());
    }
  } catch {
    coords = buildCurvedCoords(from, to, 0.2, 80);
  }

  if (coords.length < 2) {
    return buildCurvedCoords(from, to, 0.2, 80);
  }

  const line = turfLineString(coords);
  const distKm = turfLength(line, { units: 'kilometers' });

  if (distKm < 1800) {
    const bendScale = clamp(1 - distKm / 2100, 0.14, 0.28);
    const dx = coords[coords.length - 1][0] - coords[0][0];
    const sign = dx >= 0 ? 1 : -1;
    const curve = buildCurvedCoords(from, to, bendScale * sign, 80);
    return curve.map((pt, i) => {
      const gcIdx = Math.min(coords.length - 1, Math.round((i / (curve.length - 1)) * (coords.length - 1)));
      const gcPt = coords[gcIdx];
      return [lerp(gcPt[0], pt[0], 0.72), clamp(lerp(gcPt[1], pt[1], 0.72), -85, 85)];
    });
  }

  return coords;
}

function simplifyCoords(coords, maxPoints = 320) {
  if (coords.length <= maxPoints) return coords;
  const out = [];
  const step = (coords.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i += 1) {
    out.push(coords[Math.round(i * step)]);
  }
  out[out.length - 1] = coords[coords.length - 1];
  return out;
}

export async function fetchRealRoadRoute(from, to, signal) {
  const key = `${from.lng.toFixed(4)},${from.lat.toFixed(4)}|${to.lng.toFixed(4)},${to.lat.toFixed(4)}`;
  if (roadCache.has(key)) {
    return roadCache.get(key);
  }

  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${from.lng},${from.lat};${to.lng},${to.lat}` +
    `?overview=full&geometries=geojson`;

  let res;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Could not reach the road map service right now. Using a smooth path instead.');
  }

  if (!res.ok) {
    throw new Error('Road directions are busy right now. Please try again in a moment.');
  }

  const data = await res.json();
  if (!data || data.code !== 'Ok' || !data.routes || !data.routes[0]?.geometry?.coordinates?.length) {
    throw new Error('No direct road route found between these two places.');
  }

  const route = data.routes[0];
  const coords = simplifyCoords(unwrapLongitudes(route.geometry.coordinates), 340);
  const result = { coords, distanceKm: route.distance / 1000 };
  roadCache.set(key, result);
  return result;
}

function buildCumulativeDistances(coords) {
  const cum = [0];
  let total = 0;
  for (let i = 1; i < coords.length; i += 1) {
    const segLen = turfLength(turfLineString([coords[i - 1], coords[i]]), { units: 'kilometers' });
    total += segLen;
    cum.push(total);
  }
  return { cum, total };
}

function sampleLegByDistance(leg, km) {
  const { coords, cum, totalKm } = leg;
  if (coords.length < 2 || totalKm <= 0.0001) {
    return {
      position: coords[0] || [0, 0],
      prevPosition: coords[0] || [0, 0],
      nextPosition: coords[1] || coords[0] || [0, 0],
      partialCoords: coords.slice(0, 2),
      bearing: 0,
    };
  }

  const target = clamp(km, 0, totalKm);
  if (target <= 0) {
    const b = turfBearing(turfPoint(coords[0]), turfPoint(coords[Math.min(2, coords.length - 1)]));
    return {
      position: coords[0],
      prevPosition: coords[0],
      nextPosition: coords[Math.min(2, coords.length - 1)],
      partialCoords: [coords[0], coords[0]],
      bearing: b,
    };
  }
  if (target >= totalKm) {
    const b = turfBearing(
      turfPoint(coords[Math.max(0, coords.length - 3)]),
      turfPoint(coords[coords.length - 1])
    );
    return {
      position: coords[coords.length - 1],
      prevPosition: coords[Math.max(0, coords.length - 3)],
      nextPosition: coords[coords.length - 1],
      partialCoords: coords,
      bearing: b,
    };
  }

  let lo = 0;
  let hi = cum.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= target) lo = mid;
    else hi = mid;
  }

  const segStart = cum[lo];
  const segLen = Math.max(1e-6, cum[hi] - segStart);
  const frac = (target - segStart) / segLen;
  const p0 = coords[lo];
  const p1 = coords[hi];
  const pos = [lerp(p0[0], p1[0], frac), lerp(p0[1], p1[1], frac)];

  const partialCoords = coords.slice(0, lo + 1);
  partialCoords.push(pos);

  const lookKm = Math.max(0.5, totalKm * 0.025);
  const backPt = turfAlong(leg.line, clamp(target - lookKm, 0, totalKm), { units: 'kilometers' });
  const fwdPt = turfAlong(leg.line, clamp(target + lookKm, 0, totalKm), { units: 'kilometers' });
  const bearing = turfBearing(backPt, fwdPt);

  return {
    position: pos,
    prevPosition: backPt.geometry.coordinates,
    nextPosition: fwdPt.geometry.coordinates,
    partialCoords,
    bearing,
  };
}

/**
 * Computes States / Countries count and transport modes used for the Travel Passport card.
 */
export function computePassportStats(stops = [], legs = []) {
  const countries = new Set();
  const states = new Set();

  stops.forEach((s) => {
    const rawRegion = String(s.region || '').trim();
    const parts = rawRegion
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    const country = String(s.country || (parts.length > 0 ? parts[parts.length - 1] : '')).trim();
    const state = parts.length >= 2 ? parts[0] : '';

    if (country) countries.add(country.toLowerCase());
    if (state) states.add(state.toLowerCase());
  });

  let regionCount = 1;
  let regionLabel = 'Countries';
  if (countries.size > 1) {
    regionCount = countries.size;
    regionLabel = countries.size === 1 ? 'Country' : 'Countries';
  } else if (states.size > 0) {
    regionCount = states.size;
    regionLabel = states.size === 1 ? 'State' : 'States';
  } else if (countries.size === 1) {
    regionCount = 1;
    regionLabel = 'Country';
  }

  const seenModes = new Set();
  const modesUsed = [];
  legs.forEach((l) => {
    if (!seenModes.has(l.mode)) {
      seenModes.add(l.mode);
      modesUsed.push(l.mode);
    }
  });

  return {
    regionCount,
    regionLabel,
    modesUsed,
  };
}

export function getTimelineWindows(effectiveDurationSec = 15) {
  const safeDur = Math.max(3, Number(effectiveDurationSec) || 15);
  const introSec = clamp(1.0, 0.45, safeDur * 0.18);
  const outroSec = clamp(2.0, 0.85, safeDur * 0.28);
  const introEnd = clamp(introSec / safeDur, 0.012, 0.2);
  const travelEnd = clamp(1 - outroSec / safeDur, 0.65, 0.985);
  return {
    effectiveDurationSec: safeDur,
    introEnd,
    travelEnd,
    introSec,
    outroSec,
  };
}

/**
 * Builds precomputed leg geometries, real distances, pause dwell windows at each stop,
 * and Travel Passport summary stats.
 */
export function buildTripLegs(stops, effectiveDurationSec = 15, stopPauseSec = 0) {
  const windows = getTimelineWindows(effectiveDurationSec);

  if (!stops || stops.length < 2) {
    return {
      legs: [],
      stops: stops || [],
      totalDistanceKm: 0,
      bounds: null,
      stopArrivalTimes: [],
      stopDwellWindows: [],
      stopPauseSec: 0,
      passport: { regionCount: stops?.length ? 1 : 0, regionLabel: 'State', modesUsed: [] },
      ...windows,
    };
  }

  const legs = [];
  let totalDistanceKm = 0;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (let i = 0; i < stops.length - 1; i += 1) {
    const from = stops[i];
    const to = stops[i + 1];
    const mode = to.modeFromPrev || 'flight';

    let coords;
    const canUseRoad = ROAD_CAPABLE_MODES.includes(mode);
    if (canUseRoad && to.useRealRoad && Array.isArray(to.roadCoords) && to.roadCoords.length >= 2) {
      coords = to.roadCoords;
    } else if (mode === 'flight') {
      coords = buildFlightCoords(from, to);
    } else if (mode === 'train') {
      const sign = i % 2 === 0 ? 1 : -1;
      coords = buildCurvedCoords(from, to, 0.11 * sign, 72);
    } else if (mode === 'bus') {
      const sign = i % 2 === 0 ? 1 : -1;
      coords = buildCurvedCoords(from, to, 0.1 * sign, 68);
    } else if (mode === 'motorbike') {
      const sign = i % 2 === 0 ? -1 : 1;
      coords = buildCurvedCoords(from, to, 0.12 * sign, 68);
    } else if (mode === 'ship') {
      const sign = i % 2 === 0 ? -1 : 1;
      coords = buildCurvedCoords(from, to, 0.18 * sign, 76);
    } else if (mode === 'walking') {
      const sign = i % 2 === 0 ? 1 : -1;
      coords = buildCurvedCoords(from, to, 0.08 * sign, 56);
    } else {
      const sign = i % 2 === 0 ? 1 : -1;
      coords = buildCurvedCoords(from, to, 0.09 * sign, 64);
    }

    const line = turfLineString(coords);
    const { cum, total } = buildCumulativeDistances(coords);
    const safeTotal = Math.max(total, 0.1);
    totalDistanceKm += total;

    for (const [lng, lat] of coords) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }

    const weight = Math.pow(Math.max(safeTotal, 45), 0.36);

    legs.push({
      id: `${from.uid}-${to.uid}`,
      index: i,
      from,
      to,
      mode,
      label: typeof to.legLabel === 'string' ? to.legLabel.trim() : '',
      isRealRoad: Boolean(canUseRoad && to.useRealRoad && to.roadCoords?.length >= 2),
      coords,
      line,
      cum,
      totalKm: total,
      weight,
    });
  }

  // Allocate intro -> [stop 0 pause] -> leg 0 -> [stop 1 pause] -> ... -> leg n-1 -> [last stop pause] -> outro
  const travelWindowSpan = Math.max(0.12, windows.travelEnd - windows.introEnd);
  const safePauseSec = clamp(Number(stopPauseSec) || 0, 0, 3);
  const rawTotalPauseT = (safePauseSec * stops.length) / windows.effectiveDurationSec;
  const maxPauseShare = travelWindowSpan * 0.72;
  const perStopPauseT =
    safePauseSec > 0 ? Math.min(rawTotalPauseT, maxPauseShare) / stops.length : 0;

  const movingSpan = Math.max(0.06, travelWindowSpan - perStopPauseT * stops.length);
  const totalWeight = legs.reduce((acc, l) => acc + l.weight, 0) || 1;

  const stopDwellWindows = [];
  const stopArrivalTimes = [];
  let cursor = windows.introEnd;

  // Stop 0 dwell right after intro zoom-in
  stopArrivalTimes.push(cursor);
  stopDwellWindows.push({ startT: cursor, endT: cursor + perStopPauseT });
  cursor += perStopPauseT;

  for (let i = 0; i < legs.length; i += 1) {
    const leg = legs[i];
    const share = (leg.weight / totalWeight) * movingSpan;
    leg.startT = cursor;
    leg.endT = cursor + share;
    cursor += share;

    stopArrivalTimes.push(cursor);
    stopDwellWindows.push({ startT: cursor, endT: cursor + perStopPauseT });
    cursor += perStopPauseT;
  }

  const bounds = Number.isFinite(minLng)
    ? [
        [minLng, minLat],
        [maxLng, maxLat],
      ]
    : null;

  return {
    legs,
    stops,
    totalDistanceKm,
    bounds,
    stopArrivalTimes,
    stopDwellWindows,
    stopPauseSec: safePauseSec,
    passport: computePassportStats(stops, legs),
    ...windows,
  };
}

function computeActivePhotoCard(trip, progress, showPhotos) {
  if (!showPhotos || !trip.stops || trip.stops.length === 0) return null;
  if (progress >= trip.travelEnd + 0.01) return null;

  const safeDur = Math.max(3, trip.effectiveDurationSec || 15);
  const hasPause = trip.stopPauseSec > 0 && trip.stopDwellWindows?.length === trip.stops.length;

  let best = null;
  let bestDelta = Infinity;

  for (let i = 0; i < trip.stops.length; i += 1) {
    const stop = trip.stops[i];
    if (!Array.isArray(stop.photos) || stop.photos.length === 0) continue;

    let startT;
    let endT;
    if (hasPause) {
      const dw = trip.stopDwellWindows[i];
      startT = Math.max(0, dw.startT - 0.12 / safeDur);
      endT = Math.min(trip.travelEnd, dw.endT + 0.12 / safeDur);
    } else {
      const avgLegSec = (safeDur * (trip.travelEnd - trip.introEnd)) / Math.max(1, trip.legs.length);
      const displaySec = clamp(1.5, 0.8, Math.min(1.9, avgLegSec * 0.92 + 0.4));
      const arrivalT = trip.stopArrivalTimes[i] ?? 0;
      startT = i === 0 ? 0.0 : Math.max(0, arrivalT - (displaySec * 0.25) / safeDur);
      endT = Math.min(trip.travelEnd, startT + displaySec / safeDur);
    }

    if (progress >= startT && progress <= endT) {
      const centerT = (startT + endT) / 2;
      const dist = Math.abs(progress - centerT);
      if (dist < bestDelta) {
        bestDelta = dist;
        const localT = clamp((progress - startT) / Math.max(1e-5, endT - startT), 0, 1);
        const fadeIn = clamp(localT / 0.14, 0, 1);
        const fadeOut = clamp((1 - localT) / 0.16, 0, 1);
        const opacity = Math.min(fadeIn, fadeOut);
        const photoIdx = Math.min(stop.photos.length - 1, Math.floor(localT * stop.photos.length));
        const photo = stop.photos[photoIdx];

        best = {
          stopIndex: i,
          stop,
          photos: stop.photos,
          photoIndex: photoIdx,
          photo,
          caption: (photo?.caption || '').trim() || (stop.caption || '').trim(),
          localT,
          opacity,
          tiltDeg: i % 2 === 0 ? -1.8 : 1.8,
        };
      }
    }
  }

  return best;
}

export function sampleTimelineState(trip, progress, showPhotos = true) {
  const t = clamp(progress, 0, 1);
  const { legs, totalDistanceKm, introEnd, travelEnd, stopDwellWindows } = trip;

  if (!legs || legs.length === 0) {
    return {
      progress: t,
      phase: 'empty',
      activeLeg: null,
      activeLegIndex: 0,
      legLocalProgress: 0,
      distanceKm: 0,
      totalDistanceKm: 0,
      visitedStopIndex: 0,
      pausedStopIndex: -1,
      vehicle: null,
      completedCoordsByLeg: [],
      summaryOpacity: 0,
      activePhotoCard: null,
      titleProminence: 1,
    };
  }

  const activePhotoCard = computeActivePhotoCard(trip, t, showPhotos);

  // Intro phase (first ~1s)
  if (t <= introEnd) {
    const first = legs[0];
    const startSample = sampleLegByDistance(first, 0);
    return {
      progress: t,
      phase: 'intro',
      activeLeg: first,
      activeLegIndex: 0,
      legLocalProgress: 0,
      distanceKm: 0,
      totalDistanceKm,
      visitedStopIndex: 0,
      pausedStopIndex: -1,
      vehicle: {
        mode: first.mode,
        position: startSample.position,
        prevPosition: startSample.prevPosition,
        nextPosition: startSample.nextPosition,
        bearing: startSample.bearing,
      },
      completedCoordsByLeg: [],
      summaryOpacity: 0,
      activePhotoCard,
      titleProminence: 1,
    };
  }

  // Outro phase (last ~2s)
  if (t >= travelEnd) {
    const last = legs[legs.length - 1];
    const endSample = sampleLegByDistance(last, last.totalKm);
    const outroT = clamp((t - travelEnd) / Math.max(1e-5, 1 - travelEnd), 0, 1);
    const summaryOpacity = clamp((outroT - 0.14) / 0.48, 0, 1);

    return {
      progress: t,
      phase: 'outro',
      activeLeg: last,
      activeLegIndex: legs.length - 1,
      legLocalProgress: 1,
      distanceKm: totalDistanceKm,
      totalDistanceKm,
      visitedStopIndex: legs.length,
      pausedStopIndex: -1,
      vehicle: {
        mode: last.mode,
        position: endSample.position,
        prevPosition: endSample.prevPosition,
        nextPosition: endSample.nextPosition,
        bearing: endSample.bearing,
      },
      completedCoordsByLeg: legs.map((l) => ({ mode: l.mode, coords: l.coords, index: l.index })),
      summaryOpacity,
      outroT,
      activePhotoCard: null,
      titleProminence: 0.78,
    };
  }

  // Check if currently dwelling (paused) at a stop
  if (trip.stopPauseSec > 0 && Array.isArray(stopDwellWindows)) {
    for (let i = 0; i < stopDwellWindows.length; i += 1) {
      const dw = stopDwellWindows[i];
      if (t >= dw.startT && t <= dw.endT) {
        const completedCoordsByLeg = legs
          .slice(0, i)
          .map((l) => ({ mode: l.mode, coords: l.coords, index: l.index }));
        const kmSoFar = legs.slice(0, i).reduce((acc, l) => acc + l.totalKm, 0);
        const refLeg = i < legs.length ? legs[i] : legs[legs.length - 1];
        const sample = sampleLegByDistance(refLeg, i < legs.length ? 0 : refLeg.totalKm);
        return {
          progress: t,
          phase: 'pause',
          activeLeg: refLeg,
          activeLegIndex: refLeg.index,
          legLocalProgress: i < legs.length ? 0 : 1,
          distanceKm: kmSoFar,
          totalDistanceKm,
          visitedStopIndex: i,
          pausedStopIndex: i,
          vehicle: {
            mode: refLeg.mode,
            position: sample.position,
            prevPosition: sample.prevPosition,
            nextPosition: sample.nextPosition,
            bearing: sample.bearing,
          },
          completedCoordsByLeg,
          summaryOpacity: 0,
          activePhotoCard,
          titleProminence: 0.85,
        };
      }
    }
  }

  // Active travel leg
  let activeLeg = legs[legs.length - 1];
  let kmBefore = 0;
  const completedCoordsByLeg = [];

  for (const leg of legs) {
    if (t >= leg.endT) {
      kmBefore += leg.totalKm;
      completedCoordsByLeg.push({ mode: leg.mode, coords: leg.coords, index: leg.index });
    } else if (t >= leg.startT) {
      activeLeg = leg;
      break;
    } else {
      activeLeg = leg;
      break;
    }
  }

  const rawLocal = clamp((t - activeLeg.startT) / Math.max(1e-6, activeLeg.endT - activeLeg.startT), 0, 1);
  const easedLocal = lerp(rawLocal, easeInOutCubic(rawLocal), 0.45);
  const legKm = easedLocal * activeLeg.totalKm;
  const sample = sampleLegByDistance(activeLeg, legKm);

  completedCoordsByLeg.push({
    mode: activeLeg.mode,
    coords: sample.partialCoords,
    index: activeLeg.index,
  });

  return {
    progress: t,
    phase: 'travel',
    activeLeg,
    activeLegIndex: activeLeg.index,
    legLocalProgress: easedLocal,
    distanceKm: kmBefore + legKm,
    totalDistanceKm,
    visitedStopIndex: rawLocal > 0.94 ? activeLeg.index + 1 : activeLeg.index,
    pausedStopIndex: -1,
    vehicle: {
      mode: activeLeg.mode,
      position: sample.position,
      prevPosition: sample.prevPosition,
      nextPosition: sample.nextPosition,
      bearing: sample.bearing,
    },
    completedCoordsByLeg,
    summaryOpacity: 0,
    activePhotoCard,
    titleProminence: 0.88,
  };
}
