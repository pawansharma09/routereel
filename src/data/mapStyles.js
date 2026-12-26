/**
 * Zero-API-key free map styles, aspect ratios, route palettes, speed, quality, and audio presets.
 * All displayed labels use plain, friendly English.
 */

export const FALLBACK_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

export const SATELLITE_STYLE = {
  version: 8,
  name: 'Satellite Atlas',
  sources: {
    'esri-satellite': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Imagery © Esri',
    },
    'esri-labels': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Labels © Esri',
    },
  },
  layers: [
    {
      id: 'satellite-base',
      type: 'raster',
      source: 'esri-satellite',
      minzoom: 0,
      maxzoom: 19,
      paint: {
        'raster-saturation': -0.06,
        'raster-contrast': 0.08,
        'raster-brightness-max': 0.92,
      },
    },
    {
      id: 'satellite-labels',
      type: 'raster',
      source: 'esri-labels',
      minzoom: 0,
      maxzoom: 19,
      paint: {
        'raster-opacity': 0.9,
      },
    },
  ],
};

export const MAP_STYLES = [
  {
    id: 'dark',
    label: 'Dark',
    caption: 'Editorial night',
    style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    isLight: false,
    bgColor: '#0c0d12',
    vignette: 'radial-gradient(circle at 50% 50%, transparent 55%, rgba(0,0,0,0.48) 100%)',
    preview: {
      water: '#0b0e17',
      land: '#1c202c',
      accent: '#2e3447',
      label: '#94a3b8',
    },
  },
  {
    id: 'light',
    label: 'Light',
    caption: 'Clean paper',
    style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
    isLight: true,
    bgColor: '#dfe5ec',
    vignette: 'radial-gradient(circle at 50% 50%, transparent 62%, rgba(15,23,42,0.12) 100%)',
    preview: {
      water: '#d4e2ef',
      land: '#f5f6f8',
      accent: '#d5dde7',
      label: '#475569',
    },
  },
  {
    id: 'vintage',
    label: 'Vintage',
    caption: 'Warm atlas',
    style: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
    isLight: true,
    bgColor: '#d9d3c3',
    vignette: 'radial-gradient(circle at 50% 50%, rgba(180,140,80,0.06) 35%, rgba(62,45,25,0.28) 100%)',
    preview: {
      water: '#b9d1d6',
      land: '#efe7d6',
      accent: '#d6c7aa',
      label: '#5c4d3a',
    },
  },
  {
    id: 'satellite',
    label: 'Satellite',
    caption: 'Earth view',
    style: SATELLITE_STYLE,
    fallbackStyle: FALLBACK_STYLE_URL,
    isLight: false,
    bgColor: '#07131e',
    vignette: 'radial-gradient(circle at 50% 50%, transparent 55%, rgba(0,8,20,0.46) 100%)',
    preview: {
      water: '#0c2740',
      land: '#284231',
      accent: '#546b47',
      label: '#e2e8f0',
    },
  },
];

export const ROUTE_COLORS = [
  { id: 'sunset', label: 'Sunset Coral', hex: '#fb923c' },
  { id: 'rose', label: 'Rose Glow', hex: '#fb7185' },
  { id: 'sky', label: 'Sky Blue', hex: '#38bdf8' },
  { id: 'mint', label: 'Mint Teal', hex: '#2dd4bf' },
  { id: 'amber', label: 'Warm Gold', hex: '#fbbf24' },
  { id: 'violet', label: 'Soft Violet', hex: '#a78bfa' },
  { id: 'emerald', label: 'Bright Green', hex: '#4ade80' },
  { id: 'white', label: 'Crisp White', hex: '#f8fafc' },
];

export const ASPECT_PRESETS = [
  {
    id: 'reels',
    label: 'Reels 9:16',
    shortLabel: '9:16',
    ratio: 9 / 16,
    hint: 'Instagram & Shorts',
    exportSize: {
      hd: { width: 1080, height: 1920 },
      standard: { width: 720, height: 1280 },
    },
  },
  {
    id: 'square',
    label: 'Square 1:1',
    shortLabel: '1:1',
    ratio: 1,
    hint: 'Feed post',
    exportSize: {
      hd: { width: 1080, height: 1080 },
      standard: { width: 720, height: 720 },
    },
  },
  {
    id: 'wide',
    label: 'Widescreen 16:9',
    shortLabel: '16:9',
    ratio: 16 / 9,
    hint: 'YouTube & desktop',
    exportSize: {
      hd: { width: 1920, height: 1080 },
      standard: { width: 1280, height: 720 },
    },
  },
];

export const DURATION_PRESETS = [
  { id: 'fast', label: 'Fast', fullLabel: 'Fast 10s', seconds: 10 },
  { id: 'normal', label: 'Normal', fullLabel: 'Normal 15s', seconds: 15 },
  { id: 'relaxed', label: 'Relaxed', fullLabel: 'Relaxed 25s', seconds: 25 },
];

export const STOP_PAUSE_OPTIONS = [0, 1, 2, 3];

export const SPEED_OPTIONS = [0.5, 1, 1.5, 2, 3];

export const QUALITY_PRESETS = [
  { id: 'standard', label: 'Standard', note: 'Smaller file · quick save' },
  { id: 'hd', label: 'HD', note: 'Crisp & sharp' },
];

export const AUDIO_TRACKS = [
  {
    id: 'none',
    label: 'No Sound',
    subtitle: 'Best for adding trending music in Instagram Reels',
    type: 'silent',
    badge: 'Recommended',
  },
  {
    id: 'lofi-sunset',
    label: 'Lo-Fi Sunset',
    subtitle: 'Warm mellow keys & chill evening groove',
    type: 'builtin',
  },
  {
    id: 'cinematic-horizon',
    label: 'Cinematic Horizon',
    subtitle: 'Soft soaring chords & sparkling sky tones',
    type: 'builtin',
  },
  {
    id: 'upbeat-road-trip',
    label: 'Upbeat Road Trip',
    subtitle: 'Bright sunny plucks & light travel rhythm',
    type: 'builtin',
  },
];

export const TRAVEL_MODES = [
  { id: 'flight', label: 'Flight', emoji: '✈️' },
  { id: 'train', label: 'Train', emoji: '🚆' },
  { id: 'bus', label: 'Bus', emoji: '🚌' },
  { id: 'car', label: 'Car', emoji: '🚗' },
  { id: 'motorbike', label: 'Motorbike', emoji: '🏍️' },
  { id: 'ship', label: 'Ship', emoji: '🚢' },
  { id: 'walking', label: 'Walking', emoji: '🚶' },
];

export function getMapStyleById(id) {
  return MAP_STYLES.find((s) => s.id === id) || MAP_STYLES[0];
}

export function getAspectPresetById(id) {
  return ASPECT_PRESETS.find((p) => p.id === id) || ASPECT_PRESETS[0];
}

export function getTravelModeById(id) {
  return TRAVEL_MODES.find((m) => m.id === id) || TRAVEL_MODES[0];
}

export function getExportDimensions(aspectId, qualityId = 'hd') {
  const aspect = getAspectPresetById(aspectId);
  return aspect.exportSize[qualityId === 'standard' ? 'standard' : 'hd'];
}
