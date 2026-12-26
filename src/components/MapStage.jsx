import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getMapStyleById } from '../data/mapStyles';
import { getVehicleSvgMarkup } from './icons/VehicleIcons';
import { clamp, easeInOutCubic, lerp, shortCityLabel } from '../utils/format';
import { sampleTimelineState } from '../utils/routing';

const EMPTY_FC = { type: 'FeatureCollection', features: [] };

const SOURCE_GHOST = 'rr-ghost-routes';
const SOURCE_ACTIVE = 'rr-active-routes';

function buildRoutesFC(items) {
  if (!items || items.length === 0) return EMPTY_FC;
  const features = items
    .filter((item) => Array.isArray(item.coords) && item.coords.length >= 2)
    .map((item) => ({
      type: 'Feature',
      properties: {
        mode: item.mode || 'flight',
        legIndex: item.index ?? 0,
      },
      geometry: {
        type: 'LineString',
        coordinates: item.coords,
      },
    }));
  return { type: 'FeatureCollection', features };
}

function addRouteLayers(map, routeColor, lineThickness, isLight) {
  if (!map.getSource(SOURCE_GHOST)) {
    map.addSource(SOURCE_GHOST, { type: 'geojson', data: EMPTY_FC });
  }
  if (!map.getSource(SOURCE_ACTIVE)) {
    map.addSource(SOURCE_ACTIVE, { type: 'geojson', data: EMPTY_FC });
  }

  const ghostColor = isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.16)';
  const railBed = isLight ? 'rgba(15, 23, 42, 0.78)' : 'rgba(9, 9, 11, 0.86)';
  const roadCasing = isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(9, 9, 11, 0.78)';
  const w = clamp(Number(lineThickness) || 4, 2, 8);

  const layers = [
    // Subtle full-trip preview line
    {
      id: 'rr-ghost-line',
      type: 'line',
      source: SOURCE_GHOST,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ghostColor,
        'line-width': Math.max(1.5, w * 0.45),
        'line-dasharray': [2, 2.5],
      },
    },
    // Flight — wide soft atmospheric glow
    {
      id: 'rr-flight-glow',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'flight'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': w * 3.1,
        'line-opacity': isLight ? 0.22 : 0.28,
        'line-blur': w * 1.6,
      },
    },
    // Flight — crisp main arc
    {
      id: 'rr-flight-core',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'flight'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': w,
        'line-opacity': 0.98,
      },
    },
    // Flight — fine sunlit inner highlight
    {
      id: 'rr-flight-highlight',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'flight'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#ffffff',
        'line-width': Math.max(1, w * 0.28),
        'line-opacity': 0.68,
      },
    },
    // Train — outer glow
    {
      id: 'rr-train-glow',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'train'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': w * 2.4,
        'line-opacity': 0.22,
        'line-blur': w,
      },
    },
    // Train — dark rail bed
    {
      id: 'rr-train-bed',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'train'],
      layout: { 'line-cap': 'butt', 'line-join': 'round' },
      paint: {
        'line-color': railBed,
        'line-width': w * 1.45,
        'line-opacity': 0.92,
      },
    },
    // Train — crisp rail ties / dashed track
    {
      id: 'rr-train-ties',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'train'],
      layout: { 'line-cap': 'butt', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': Math.max(1.8, w * 0.85),
        'line-dasharray': [1.6, 1.4],
        'line-opacity': 1,
      },
    },
    // Bus — bold highway ribbon with subtle center stripe
    {
      id: 'rr-bus-glow',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'bus'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': w * 2.6,
        'line-opacity': 0.2,
        'line-blur': w,
      },
    },
    {
      id: 'rr-bus-casing',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'bus'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': roadCasing,
        'line-width': w * 1.8,
        'line-opacity': 0.92,
      },
    },
    {
      id: 'rr-bus-core',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'bus'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': w * 1.05,
        'line-opacity': 0.98,
      },
    },
    {
      id: 'rr-bus-dash',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'bus'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#ffffff',
        'line-width': Math.max(1, w * 0.28),
        'line-dasharray': [2.2, 2.2],
        'line-opacity': 0.72,
      },
    },
    // Car/Road & Motorbike — subtle glow
    {
      id: 'rr-car-glow',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['in', ['get', 'mode'], ['literal', ['car', 'motorbike']]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': w * 2.5,
        'line-opacity': 0.2,
        'line-blur': w,
      },
    },
    // Car/Road & Motorbike — contrast casing
    {
      id: 'rr-car-casing',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['in', ['get', 'mode'], ['literal', ['car', 'motorbike']]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': roadCasing,
        'line-width': w * 1.65,
        'line-opacity': 0.9,
      },
    },
    // Car/Road & Motorbike — sleek colored line
    {
      id: 'rr-car-core',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['in', ['get', 'mode'], ['literal', ['car', 'motorbike']]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': w,
        'line-opacity': 1,
      },
    },
    // Walking — crisp delicate footpath dots
    {
      id: 'rr-walk-glow',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'walking'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': w * 2.1,
        'line-opacity': 0.2,
        'line-blur': w * 0.9,
      },
    },
    {
      id: 'rr-walk-dots',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'walking'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': Math.max(2.2, w * 0.9),
        'line-dasharray': [0.1, 1.8],
        'line-opacity': 0.98,
      },
    },
    // Ship/Ferry — water wake glow
    {
      id: 'rr-ship-glow',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'ship'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#38bdf8',
        'line-width': w * 2.8,
        'line-opacity': isLight ? 0.22 : 0.28,
        'line-blur': w * 1.2,
      },
    },
    // Ship/Ferry — gentle rounded water dashes
    {
      id: 'rr-ship-dashes',
      type: 'line',
      source: SOURCE_ACTIVE,
      filter: ['==', ['get', 'mode'], 'ship'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': routeColor,
        'line-width': Math.max(2, w * 0.95),
        'line-dasharray': [0.2, 2.2],
        'line-opacity': 0.98,
      },
    },
  ];

  for (const layer of layers) {
    if (!map.getLayer(layer.id)) {
      map.addLayer(layer);
    }
  }
}

function updateRouteStyles(map, routeColor, lineThickness, isLight) {
  if (!map || !map.getLayer('rr-flight-core')) return;
  const w = clamp(Number(lineThickness) || 4, 2, 8);
  const ghostColor = isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.16)';
  const railBed = isLight ? 'rgba(15, 23, 42, 0.78)' : 'rgba(9, 9, 11, 0.86)';
  const roadCasing = isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(9, 9, 11, 0.78)';

  map.setPaintProperty('rr-ghost-line', 'line-color', ghostColor);
  map.setPaintProperty('rr-ghost-line', 'line-width', Math.max(1.5, w * 0.45));

  map.setPaintProperty('rr-flight-glow', 'line-color', routeColor);
  map.setPaintProperty('rr-flight-glow', 'line-width', w * 3.1);
  map.setPaintProperty('rr-flight-glow', 'line-opacity', isLight ? 0.22 : 0.28);
  map.setPaintProperty('rr-flight-core', 'line-color', routeColor);
  map.setPaintProperty('rr-flight-core', 'line-width', w);
  map.setPaintProperty('rr-flight-highlight', 'line-width', Math.max(1, w * 0.28));

  map.setPaintProperty('rr-train-glow', 'line-color', routeColor);
  map.setPaintProperty('rr-train-glow', 'line-width', w * 2.4);
  map.setPaintProperty('rr-train-bed', 'line-color', railBed);
  map.setPaintProperty('rr-train-bed', 'line-width', w * 1.45);
  map.setPaintProperty('rr-train-ties', 'line-color', routeColor);
  map.setPaintProperty('rr-train-ties', 'line-width', Math.max(1.8, w * 0.85));

  map.setPaintProperty('rr-bus-glow', 'line-color', routeColor);
  map.setPaintProperty('rr-bus-glow', 'line-width', w * 2.6);
  map.setPaintProperty('rr-bus-casing', 'line-color', roadCasing);
  map.setPaintProperty('rr-bus-casing', 'line-width', w * 1.8);
  map.setPaintProperty('rr-bus-core', 'line-color', routeColor);
  map.setPaintProperty('rr-bus-core', 'line-width', w * 1.05);
  map.setPaintProperty('rr-bus-dash', 'line-width', Math.max(1, w * 0.28));

  map.setPaintProperty('rr-car-glow', 'line-color', routeColor);
  map.setPaintProperty('rr-car-glow', 'line-width', w * 2.5);
  map.setPaintProperty('rr-car-casing', 'line-color', roadCasing);
  map.setPaintProperty('rr-car-casing', 'line-width', w * 1.65);
  map.setPaintProperty('rr-car-core', 'line-color', routeColor);
  map.setPaintProperty('rr-car-core', 'line-width', w);

  map.setPaintProperty('rr-walk-glow', 'line-color', routeColor);
  map.setPaintProperty('rr-walk-glow', 'line-width', w * 2.1);
  map.setPaintProperty('rr-walk-dots', 'line-color', routeColor);
  map.setPaintProperty('rr-walk-dots', 'line-width', Math.max(2.2, w * 0.9));

  map.setPaintProperty('rr-ship-glow', 'line-width', w * 2.8);
  map.setPaintProperty('rr-ship-dashes', 'line-color', routeColor);
  map.setPaintProperty('rr-ship-dashes', 'line-width', Math.max(2, w * 0.95));
}

function applyGlobeAtmosphere(map, projection, styleId) {
  try {
    if (typeof map.setProjection === 'function') {
      map.setProjection({ type: projection === 'globe' ? 'globe' : 'mercator' });
    }
    if (typeof map.setSky === 'function') {
      if (projection === 'globe') {
        const isDark = styleId === 'dark' || styleId === 'satellite';
        map.setSky({
          'sky-color': isDark ? '#060812' : '#bdd4eb',
          'sky-horizon-blend': 0.45,
          'horizon-color': isDark ? '#1c2a44' : '#e8f1fa',
          'horizon-fog-blend': 0.55,
          'fog-color': isDark ? '#0b101d' : '#dce6f2',
          'fog-ground-blend': 0.6,
          'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 5, 0.55, 8, 0],
        });
      } else {
        map.setSky({ 'atmosphere-blend': 0 });
      }
    }
  } catch {
    // Graceful no-op on environments where sky/projection options differ
  }
}

function createStopPinEl(stop, index, totalStops, routeColor, isLight) {
  const el = document.createElement('div');
  el.className = 'rr-stop-marker flex flex-col items-center select-none';

  const isStart = index === 0;
  const isEnd = index === totalStops - 1;
  const label = shortCityLabel(stop);

  const labelBg = isLight
    ? 'background: rgba(255,255,255,0.88); color: #0f172a; border: 1px solid rgba(15,23,42,0.14);'
    : 'background: rgba(9,9,11,0.82); color: #f4f4f5; border: 1px solid rgba(255,255,255,0.16);';

  const dotSize = isStart || isEnd ? 13 : 9;
  const ringBg = isStart || isEnd ? routeColor : '#ffffff';

  el.innerHTML = `
    <div
      class="rr-stop-label"
      style="${labelBg} backdrop-filter: blur(8px); font-size: 10.5px; font-weight: 600; letter-spacing: 0.01em; padding: 2px 7px; border-radius: 999px; white-space: nowrap; margin-bottom: 4px; box-shadow: 0 4px 12px rgba(0,0,0,0.28); transition: opacity 0.25s ease, transform 0.25s ease;"
    >${label}</div>
    <div class="rr-stop-dot-wrap" style="position: relative; width: ${dotSize + 10}px; height: ${dotSize + 10}px; display: flex; align-items: center; justify-content: center;">
      <div class="rr-stop-halo" style="position: absolute; inset: 0; border-radius: 999px; background: ${routeColor}; opacity: 0; transform: scale(0.6); transition: opacity 0.35s ease, transform 0.35s ease;"></div>
      <div class="rr-stop-dot" style="position: relative; width: ${dotSize}px; height: ${dotSize}px; border-radius: 999px; background: ${ringBg}; border: 2px solid ${isStart || isEnd ? '#ffffff' : '#09090b'}; box-shadow: 0 2px 8px rgba(0,0,0,0.45); transition: transform 0.3s cubic-bezier(0.16,1,0.3,1), background-color 0.25s ease;"></div>
    </div>
  `;
  return el;
}

function zoomForDistance(distKm, aspectId, projection) {
  const safeDist = Math.max(25, distKm || 500);
  // Friendly formula that frames short drives closely and continental flights widely
  let z = 9.4 - Math.log2(safeDist / 45) * 0.92;
  if (aspectId === 'reels') z -= 0.45;
  if (aspectId === 'square') z -= 0.15;
  if (projection === 'globe' && safeDist > 1200) z -= 0.35;
  return clamp(z, 1.5, 9.8);
}

function computeFitView(map, bounds, aspectId) {
  if (!map || !bounds) return { center: [78.96, 20.59], zoom: 4 };
  const pad =
    aspectId === 'reels'
      ? { top: 102, bottom: 274, left: 48, right: 48 }
      : aspectId === 'square'
        ? { top: 96, bottom: 242, left: 60, right: 60 }
        : { top: 96, bottom: 236, left: 110, right: 110 };

  try {
    const cam = map.cameraForBounds(bounds, { padding: pad, maxZoom: 9.2 });
    if (cam && cam.center) {
      return {
        center: [cam.center.lng, cam.center.lat],
        zoom: clamp(cam.zoom, 1.25, 9.2),
      };
    }
  } catch {
    // Fallback midpoint
  }
  const [[minLng, minLat], [maxLng, maxLat]] = bounds;
  return {
    center: [(minLng + maxLng) / 2, (minLat + maxLat) / 2],
    zoom: 3.8,
  };
}

const MapStage = forwardRef(function MapStage(
  {
    tripData,
    stops,
    mapStyleId,
    projection,
    routeColor,
    lineThickness,
    cameraTilt,
    aspectId,
    progressRef,
    isPlaying,
    vehicleAvatarUrl,
    onMapInteraction,
  },
  ref
) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const styleLoadedRef = useRef(false);
  const vehicleMarkerRef = useRef(null);
  const vehicleElRef = useRef(null);
  const vehicleIconKeyRef = useRef('');
  const stopMarkersRef = useRef([]);
  const fallbackUsedRef = useRef(false);
  const userFreeCameraRef = useRef(false);
  const camStateRef = useRef({
    lng: 78.96,
    lat: 20.59,
    zoom: 4,
    pitch: 0,
    bearing: 0,
    initialized: false,
  });

  const [mapReady, setMapReady] = useState(false);

  const styleConfig = useMemo(() => getMapStyleById(mapStyleId), [mapStyleId]);

  // Keep latest props available to imperative animation calls with zero stale closures
  const latestRef = useRef({
    tripData,
    stops,
    mapStyleId,
    projection,
    routeColor,
    lineThickness,
    cameraTilt,
    aspectId,
    isLight: styleConfig.isLight,
    isPlaying,
    vehicleAvatarUrl,
  });
  latestRef.current = {
    tripData,
    stops,
    mapStyleId,
    projection,
    routeColor,
    lineThickness,
    cameraTilt,
    aspectId,
    isLight: styleConfig.isLight,
    isPlaying,
    vehicleAvatarUrl,
  };

  const syncStopMarkers = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove previous markers
    stopMarkersRef.current.forEach(({ marker }) => marker.remove());
    stopMarkersRef.current = [];

    const { stops: currentStops, routeColor: color, isLight } = latestRef.current;
    currentStops.forEach((stop, idx) => {
      const el = createStopPinEl(stop, idx, currentStops.length, color, isLight);
      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'bottom',
        offset: [0, 7],
      })
        .setLngLat([stop.lng, stop.lat])
        .addTo(map);
      stopMarkersRef.current.push({ marker, el, uid: stop.uid });
    });
  }, []);

  const syncGhostRoute = useCallback(() => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) return;
    const src = map.getSource(SOURCE_GHOST);
    if (!src) return;
    src.setData(buildRoutesFC(latestRef.current.tripData.legs));
  }, []);

  const renderAtProgress = useCallback((progress, { snapCamera = false, allowCamera = true } = {}) => {
    const map = mapRef.current;
    if (!map) return;

    const {
      tripData: trip,
      routeColor: color,
      cameraTilt: tilt,
      aspectId: aspect,
      projection: proj,
      vehicleAvatarUrl: avatarUrl,
    } = latestRef.current;
    const state = sampleTimelineState(trip, progress, false);

    // 1. Update active animated route lines
    if (styleLoadedRef.current) {
      const activeSrc = map.getSource(SOURCE_ACTIVE);
      if (activeSrc) {
        activeSrc.setData(buildRoutesFC(state.completedCoordsByLeg));
      }
    }

    // 2. Highlight visited stops softly
    stopMarkersRef.current.forEach(({ el }, idx) => {
      const halo = el.querySelector('.rr-stop-halo');
      const dot = el.querySelector('.rr-stop-dot');
      const label = el.querySelector('.rr-stop-label');
      const isVisited = idx <= state.visitedStopIndex;
      const isCurrent = idx === state.visitedStopIndex;
      if (halo) {
        halo.style.opacity = isCurrent ? '0.45' : isVisited ? '0.18' : '0';
        halo.style.transform = isCurrent ? 'scale(1.25)' : isVisited ? 'scale(1)' : 'scale(0.6)';
      }
      if (dot) {
        dot.style.transform = isCurrent ? 'scale(1.25)' : 'scale(1)';
      }
      if (label) {
        label.style.opacity = isVisited || state.phase === 'outro' ? '1' : '0.68';
      }
    });

    // 3. Position and orient the crisp rotating vehicle icon (or custom avatar badge)
    const vehicleMarker = vehicleMarkerRef.current;
    const vehicleEl = vehicleElRef.current;
    if (vehicleMarker && vehicleEl && state.vehicle) {
      const iconKey = `${state.vehicle.mode}-${color}-${avatarUrl || 'none'}`;
      if (vehicleIconKeyRef.current !== iconKey) {
        vehicleEl.innerHTML = getVehicleSvgMarkup(state.vehicle.mode, color, avatarUrl);
        vehicleIconKeyRef.current = iconKey;
      }

      vehicleMarker.setLngLat(state.vehicle.position);

      // Compute pixel-perfect heading on screen so rotation matches curves in 2D and 3D Globe
      let screenAngle = state.vehicle.bearing;
      try {
        const pPrev = map.project(state.vehicle.prevPosition);
        const pNext = map.project(state.vehicle.nextPosition);
        const dx = pNext.x - pPrev.x;
        const dy = pNext.y - pPrev.y;
        if (Math.hypot(dx, dy) > 0.25) {
          screenAngle = (Math.atan2(dx, -dy) * 180) / Math.PI;
        }
      } catch {
        // Fallback to geodesic heading
      }
      vehicleMarker.setRotation(screenAngle);
      vehicleEl.style.opacity =
        state.phase === 'outro' && state.summaryOpacity > 0.2 ? '0' : '1';
      vehicleEl.style.transition = 'opacity 0.28s ease';
    } else if (vehicleEl) {
      vehicleEl.style.opacity = '0';
    }

    // 4. Smooth cinematic camera choreography (duration-aware 1s intro zoom-in & 2s outro pull-back)
    if (!allowCamera || userFreeCameraRef.current || !trip.legs.length) return;

    const overview = computeFitView(map, trip.bounds, aspect);
    const introEnd = trip.introEnd || 0.065;
    const travelEnd = trip.travelEnd || 0.87;
    let targetLng = overview.center[0];
    let targetLat = overview.center[1];
    let targetZoom = overview.zoom;
    let targetPitch = Math.min(tilt * 0.25, 16);
    let targetBearing = 0;

    if (state.phase === 'intro') {
      const startStop = trip.legs[0].from;
      const introT = easeInOutCubic(clamp(progress / Math.max(0.01, introEnd), 0, 1));
      targetLng = lerp(overview.center[0], startStop.lng, 0.25 + introT * 0.65);
      targetLat = lerp(overview.center[1], startStop.lat, 0.25 + introT * 0.65);
      const legZ = zoomForDistance(trip.legs[0].totalKm, aspect, proj);
      targetZoom = lerp(overview.zoom - 0.15, Math.min(legZ + 0.55, 8.6), introT);
      targetPitch = lerp(8, tilt * 0.78, introT);
      targetBearing = lerp(0, -5, introT);
    } else if (state.phase === 'travel' && state.activeLeg) {
      const leg = state.activeLeg;
      const vPos = state.vehicle.position;
      const focusLng = lerp(vPos[0], leg.to.lng, 0.14);
      const focusLat = lerp(vPos[1], leg.to.lat, 0.14);
      targetLng = focusLng;
      targetLat = focusLat;

      const legZoom = zoomForDistance(leg.totalKm, aspect, proj);
      const arcBoost = leg.mode === 'flight' ? -Math.sin(state.legLocalProgress * Math.PI) * 0.45 : 0;
      targetZoom = clamp(legZoom + arcBoost, 1.5, 9.6);
      targetPitch = ['car', 'bus', 'motorbike'].includes(leg.mode) ? Math.min(tilt + 8, 56) : tilt;
      targetBearing = Math.sin(progress * Math.PI * 2) * (tilt > 10 ? 7 : 0);
    } else if (state.phase === 'pause' && state.pausedStopIndex >= 0 && trip.stops?.[state.pausedStopIndex]) {
      const stop = trip.stops[state.pausedStopIndex];
      targetLng = stop.lng;
      targetLat = stop.lat;
      const refLeg = state.activeLeg;
      targetZoom = clamp(zoomForDistance(refLeg?.totalKm || 500, aspect, proj) + 0.55, 2.2, 9.6);
      targetPitch = Math.min(tilt * 0.72, 34);
      targetBearing = 0;
    } else if (state.phase === 'outro') {
      const outroEase = easeInOutCubic(clamp((progress - travelEnd) / Math.max(0.01, 1 - travelEnd), 0, 1));
      targetLng = overview.center[0];
      targetLat = overview.center[1];
      targetZoom = overview.zoom;
      targetPitch = lerp(tilt * 0.55, proj === 'globe' ? 12 : 6, outroEase);
      targetBearing = proj === 'globe' ? lerp(0, 4, outroEase) : 0;
    }

    const cam = camStateRef.current;
    if (!cam.initialized || snapCamera) {
      cam.lng = targetLng;
      cam.lat = targetLat;
      cam.zoom = targetZoom;
      cam.pitch = targetPitch;
      cam.bearing = targetBearing;
      cam.initialized = true;
    } else {
      // Silky frame-consistent damping (handles both fast and relaxed speeds gracefully)
      const smoothing = state.phase === 'outro' ? 0.085 : 0.11;
      cam.lng = lerp(cam.lng, targetLng, smoothing);
      cam.lat = lerp(cam.lat, targetLat, smoothing);
      cam.zoom = lerp(cam.zoom, targetZoom, smoothing);
      cam.pitch = lerp(cam.pitch, targetPitch, smoothing);
      cam.bearing = lerp(cam.bearing, targetBearing, smoothing * 0.7);
    }

    map.jumpTo({
      center: [cam.lng, cam.lat],
      zoom: cam.zoom,
      pitch: cam.pitch,
      bearing: cam.bearing,
    });
  }, []);

  const fitFullTrip = useCallback(() => {
    const map = mapRef.current;
    const { tripData: trip, aspectId: aspect } = latestRef.current;
    if (!map || !trip.bounds) return;
    userFreeCameraRef.current = true;
    const overview = computeFitView(map, trip.bounds, aspect);
    map.easeTo({
      center: overview.center,
      zoom: overview.zoom,
      pitch: 10,
      bearing: 0,
      duration: 650,
    });
    camStateRef.current = {
      lng: overview.center[0],
      lat: overview.center[1],
      zoom: overview.zoom,
      pitch: 10,
      bearing: 0,
      initialized: true,
    };
  }, []);

  const resumeCameraFollow = useCallback(() => {
    userFreeCameraRef.current = false;
  }, []);

  useImperativeHandle(ref, () => ({
    renderAtProgress,
    fitFullTrip,
    resumeCameraFollow,
    getMap: () => mapRef.current,
    getMapCanvas: () => mapRef.current?.getCanvas() || null,
    resize: () => mapRef.current?.resize(),
  }));

  // Initialize MapLibre once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialStyle = getMapStyleById(latestRef.current.mapStyleId);

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: initialStyle.style,
      center: [78.96, 22.59],
      zoom: 3.9,
      pitch: 18,
      attributionControl: { compact: true },
      canvasContextAttributes: {
        preserveDrawingBuffer: true,
        antialias: true,
      },
      maxPitch: 68,
      renderWorldCopies: true,
      dragRotate: true,
    });

    mapRef.current = map;

    // Keep compact credits neatly collapsed to the quiet bottom-right icon pill
    requestAnimationFrame(() => {
      const attribEl = containerRef.current?.querySelector('.maplibregl-ctrl-attrib');
      if (attribEl) {
        attribEl.removeAttribute('open');
        attribEl.classList.remove('maplibregl-compact-show');
      }
    });

    // Create single reusable vehicle marker
    const vehicleEl = document.createElement('div');
    vehicleEl.className = 'rr-vehicle-marker';
    vehicleEl.style.width = '36px';
    vehicleEl.style.height = '36px';
    vehicleEl.style.display = 'flex';
    vehicleEl.style.alignItems = 'center';
    vehicleEl.style.justifyContent = 'center';
    vehicleEl.innerHTML = getVehicleSvgMarkup('flight', latestRef.current.routeColor);
    vehicleIconKeyRef.current = `flight-${latestRef.current.routeColor}`;
    vehicleElRef.current = vehicleEl;

    const vehicleMarker = new maplibregl.Marker({
      element: vehicleEl,
      anchor: 'center',
      rotationAlignment: 'viewport',
    })
      .setLngLat([78.96, 22.59])
      .addTo(map);
    vehicleMarkerRef.current = vehicleMarker;

    const onStyleLoad = () => {
      styleLoadedRef.current = true;
      const cur = latestRef.current;
      applyGlobeAtmosphere(map, cur.projection, cur.mapStyleId);
      addRouteLayers(map, cur.routeColor, cur.lineThickness, cur.isLight);
      syncGhostRoute();
      syncStopMarkers();
      renderAtProgress(progressRef.current || 0, { snapCamera: true, allowCamera: true });
      setMapReady(true);
    };

    map.on('style.load', onStyleLoad);

    map.on('error', (evt) => {
      const msg = String(evt?.error?.message || '');
      const curStyle = getMapStyleById(latestRef.current.mapStyleId);
      if (
        curStyle.fallbackStyle &&
        !fallbackUsedRef.current &&
        (msg.includes('style') || msg.includes('ArcGIS') || msg.includes('World_Imagery'))
      ) {
        fallbackUsedRef.current = true;
        styleLoadedRef.current = false;
        map.setStyle(curStyle.fallbackStyle);
      }
    });

    // Respect user dragging/zooming when exploring manually
    const onUserDrag = (e) => {
      if (e.originalEvent) {
        userFreeCameraRef.current = true;
        if (onMapInteraction) onMapInteraction();
      }
    };
    map.on('dragstart', onUserDrag);
    map.on('wheel', onUserDrag);
    map.on('touchstart', onUserDrag);

    // Resize observer so aspect-ratio frame changes stay pixel-sharp
    const ro = new ResizeObserver(() => {
      map.resize();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      stopMarkersRef.current.forEach(({ marker }) => marker.remove());
      stopMarkersRef.current = [];
      vehicleMarker.remove();
      map.remove();
      mapRef.current = null;
      styleLoadedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch map style cleanly
  const prevStyleRef = useRef(mapStyleId);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || prevStyleRef.current === mapStyleId) return;
    prevStyleRef.current = mapStyleId;
    fallbackUsedRef.current = false;
    styleLoadedRef.current = false;
    map.setStyle(getMapStyleById(mapStyleId).style);
  }, [mapStyleId]);

  // Switch 2D Map / 3D Globe smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) return;
    applyGlobeAtmosphere(map, projection, mapStyleId);
    renderAtProgress(progressRef.current || 0, { snapCamera: false, allowCamera: !userFreeCameraRef.current });
  }, [projection, mapStyleId, renderAtProgress, progressRef]);

  // Update vehicle marker immediately when custom avatar badge changes
  useEffect(() => {
    renderAtProgress(progressRef.current || 0, { snapCamera: false, allowCamera: false });
  }, [vehicleAvatarUrl, renderAtProgress, progressRef]);

  // Update route colors and thickness live
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) return;
    updateRouteStyles(map, routeColor, lineThickness, styleConfig.isLight);
    renderAtProgress(progressRef.current || 0, { snapCamera: false, allowCamera: false });
  }, [routeColor, lineThickness, styleConfig.isLight, renderAtProgress, progressRef]);

  // Update stops & ghost routes when trip stops or mode change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    syncStopMarkers();
    if (styleLoadedRef.current) {
      syncGhostRoute();
      renderAtProgress(progressRef.current || 0, {
        snapCamera: !isPlaying,
        allowCamera: !userFreeCameraRef.current,
      });
    }
  }, [tripData, stops, syncStopMarkers, syncGhostRoute, renderAtProgress, progressRef, isPlaying]);

  // Update framing smoothly when shape preset (9:16 / 1:1 / 16:9) or camera tilt changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const id = requestAnimationFrame(() => {
      map.resize();
      renderAtProgress(progressRef.current || 0, {
        snapCamera: false,
        allowCamera: !userFreeCameraRef.current,
      });
    });
    return () => cancelAnimationFrame(id);
  }, [aspectId, cameraTilt, renderAtProgress, progressRef]);

  // Re-engage smooth camera follow whenever playback resumes
  useEffect(() => {
    if (isPlaying) {
      userFreeCameraRef.current = false;
    }
  }, [isPlaying]);

  return (
    <div
      className="relative isolate z-0 w-full h-full overflow-hidden"
      style={{ backgroundColor: styleConfig.bgColor }}
    >
      <div ref={containerRef} className="w-full h-full" />

      {/* Subtle editorial vignette matching chosen map style */}
      <div
        className="pointer-events-none absolute inset-0 z-10 transition-all duration-500"
        style={{ background: styleConfig.vignette }}
      />

      {/* Calm initial loading shimmer */}
      {!mapReady && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/85">
          <div className="w-8 h-8 rounded-full border-2 border-white/15 border-t-orange-400 animate-spin mb-3" />
          <p className="text-xs font-medium text-zinc-400 tracking-wide">Loading your map…</p>
        </div>
      )}
    </div>
  );
});

export default MapStage;
