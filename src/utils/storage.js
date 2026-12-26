import { createDemoTrip } from '../data/starterTrips';

const STORAGE_KEY = 'routereel.studio.v3';
const LEGACY_KEYS = ['routereel.studio.v2', 'routereel.studio.v1'];

const VALID_SPEEDS = [0.5, 1, 1.5, 2, 3];
const VALID_PAUSES = [0, 1, 2, 3];
const VALID_MODES = ['flight', 'train', 'bus', 'car', 'motorbike', 'ship', 'walking'];
const VALID_BUILTIN_AUDIO = ['none', 'lofi-sunset', 'cinematic-horizon', 'upbeat-road-trip'];

export function getDefaultState() {
  const demo = createDemoTrip();
  return {
    title: demo.title,
    stops: demo.stops.map((s) => ({ ...s, caption: '', legLabel: '', photos: [] })),
    mapStyle: 'dark',
    projection: 'globe',
    routeColor: '#fb923c',
    aspect: 'reels',
    durationSec: 15,
    playbackSpeed: 1,
    stopPauseSec: 0,
    showDistanceBadge: true,
    showSummaryCard: true,
    showPhotos: true,
    lineThickness: 4,
    cameraTilt: 32,
    audioTrackId: 'none',
    audioVolume: 0.75,
    audioStartFrom: 0,
    exportQuality: 'hd',
  };
}

function sanitizeStop(s, idx) {
  if (!s || !Number.isFinite(Number(s.lat)) || !Number.isFinite(Number(s.lng))) return null;
  return {
    uid: typeof s.uid === 'string' && s.uid ? s.uid : `stop-saved-${idx}-${Date.now()}`,
    name: typeof s.name === 'string' && s.name ? s.name : 'Stop',
    shortName:
      typeof s.shortName === 'string' && s.shortName
        ? s.shortName
        : String(s.name || 'Stop').split(',')[0],
    region: typeof s.region === 'string' ? s.region : '',
    country: typeof s.country === 'string' ? s.country : '',
    code: typeof s.code === 'string' ? s.code : '',
    lat: Number(s.lat),
    lng: Number(s.lng),
    modeFromPrev: VALID_MODES.includes(s.modeFromPrev) ? s.modeFromPrev : 'flight',
    legLabel: typeof s.legLabel === 'string' ? s.legLabel.slice(0, 28) : '',
    caption: typeof s.caption === 'string' ? s.caption.slice(0, 35) : '',
    useRealRoad: Boolean(s.useRealRoad),
    roadCoords: Array.isArray(s.roadCoords) && s.roadCoords.length >= 2 ? s.roadCoords : null,
    photos: [],
  };
}

export function loadStudioState() {
  const defaults = getDefaultState();
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        raw = window.localStorage.getItem(k);
        if (raw) break;
      }
    }
    if (!raw) return { state: defaults, isFirstVisit: true };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { state: defaults, isFirstVisit: true };
    }

    const stops = Array.isArray(parsed.stops)
      ? parsed.stops.map(sanitizeStop).filter(Boolean)
      : defaults.stops;

    const rawDuration = Number(parsed.durationSec);
    const safeDuration = Number.isFinite(rawDuration)
      ? Math.max(5, Math.min(300, Math.round(rawDuration)))
      : defaults.durationSec;

    return {
      isFirstVisit: false,
      state: {
        title: typeof parsed.title === 'string' ? parsed.title : defaults.title,
        stops: stops.length >= 2 ? stops : defaults.stops,
        mapStyle: ['dark', 'light', 'vintage', 'satellite'].includes(parsed.mapStyle)
          ? parsed.mapStyle
          : defaults.mapStyle,
        projection: ['mercator', 'globe'].includes(parsed.projection)
          ? parsed.projection
          : defaults.projection,
        routeColor:
          typeof parsed.routeColor === 'string' && parsed.routeColor.startsWith('#')
            ? parsed.routeColor
            : defaults.routeColor,
        aspect: ['reels', 'square', 'wide'].includes(parsed.aspect) ? parsed.aspect : defaults.aspect,
        durationSec: safeDuration,
        playbackSpeed: VALID_SPEEDS.includes(Number(parsed.playbackSpeed))
          ? Number(parsed.playbackSpeed)
          : defaults.playbackSpeed,
        stopPauseSec: VALID_PAUSES.includes(Number(parsed.stopPauseSec))
          ? Number(parsed.stopPauseSec)
          : defaults.stopPauseSec,
        showDistanceBadge:
          typeof parsed.showDistanceBadge === 'boolean' ? parsed.showDistanceBadge : true,
        showSummaryCard: typeof parsed.showSummaryCard === 'boolean' ? parsed.showSummaryCard : true,
        showPhotos: typeof parsed.showPhotos === 'boolean' ? parsed.showPhotos : true,
        lineThickness: Number.isFinite(Number(parsed.lineThickness))
          ? Math.max(2, Math.min(8, Number(parsed.lineThickness)))
          : defaults.lineThickness,
        cameraTilt: Number.isFinite(Number(parsed.cameraTilt))
          ? Math.max(0, Math.min(55, Number(parsed.cameraTilt)))
          : defaults.cameraTilt,
        audioTrackId: VALID_BUILTIN_AUDIO.includes(parsed.audioTrackId)
          ? parsed.audioTrackId
          : 'none',
        audioVolume: Number.isFinite(Number(parsed.audioVolume))
          ? Math.max(0, Math.min(1, Number(parsed.audioVolume)))
          : defaults.audioVolume,
        audioStartFrom: Number.isFinite(Number(parsed.audioStartFrom))
          ? Math.max(0, Math.min(600, Number(parsed.audioStartFrom)))
          : 0,
        exportQuality: ['standard', 'hd'].includes(parsed.exportQuality)
          ? parsed.exportQuality
          : defaults.exportQuality,
      },
    };
  } catch {
    return { state: defaults, isFirstVisit: true };
  }
}

export function saveStudioState(state) {
  const persistable = {
    ...state,
    audioTrackId: state.audioTrackId === 'custom' ? 'none' : state.audioTrackId,
    stops: state.stops.map(({ photos: _unused, ...rest }) => rest),
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
  } catch {
    try {
      const compact = {
        ...persistable,
        stops: persistable.stops.map((s) => ({ ...s, roadCoords: null, useRealRoad: false })),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage errors silently in private/restricted modes
    }
  }
}
