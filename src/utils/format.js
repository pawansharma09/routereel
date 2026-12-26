export function formatKm(km) {
  if (!Number.isFinite(km) || km < 0) return '0';
  const rounded = Math.round(km);
  return rounded.toLocaleString('en-IN');
}

export function formatSeconds(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const s = Math.floor(sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

export function formatDurationFriendly(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0s';
  const total = Math.round(sec);
  if (total < 60) return `${total}s`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}

export function shortCityLabel(stop) {
  if (!stop) return '';
  if (stop.shortName && stop.shortName.trim()) return stop.shortName.trim();
  return (stop.name || '').split(',')[0].trim();
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
