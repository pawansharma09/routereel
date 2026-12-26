import { drawVehicleOnCanvas } from '../components/icons/VehicleIcons';
import { getExportDimensions, getMapStyleById, getTravelModeById } from '../data/mapStyles';
import { audioEngine } from './audioEngine';
import { clamp, easeOutBack, formatKm, shortCityLabel } from './format';
import { sampleTimelineState } from './routing';

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function loadImage(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!url.startsWith('blob:') && !url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function pickRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined') return { mimeType: '', ext: 'mp4' };
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
    } catch {
      // Keep checking
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const imgRatio = iw / ih;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (imgRatio > boxRatio) {
    sw = ih * boxRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / boxRatio;
    sy = (ih - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawVignette(ctx, W, H, mapStyleId) {
  const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.72);
  if (mapStyleId === 'light') {
    grad.addColorStop(0, 'rgba(15,23,42,0)');
    grad.addColorStop(1, 'rgba(15,23,42,0.14)');
  } else if (mapStyleId === 'vintage') {
    grad.addColorStop(0, 'rgba(180,140,80,0.05)');
    grad.addColorStop(1, 'rgba(62,45,25,0.32)');
  } else if (mapStyleId === 'satellite') {
    grad.addColorStop(0, 'rgba(0,8,20,0)');
    grad.addColorStop(1, 'rgba(0,8,20,0.48)');
  } else {
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.5)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

function drawModeGlyph(ctx, mode, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = r * 0.24;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mode === 'train') {
    roundRect(ctx, -r * 0.55, -r * 0.72, r * 1.1, r * 1.25, r * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r * 0.15);
    ctx.lineTo(r * 0.45, r * 0.15);
    ctx.moveTo(-r * 0.4, r * 0.8);
    ctx.lineTo(-r * 0.15, r * 0.52);
    ctx.moveTo(r * 0.4, r * 0.8);
    ctx.lineTo(r * 0.15, r * 0.52);
    ctx.stroke();
  } else if (mode === 'bus') {
    roundRect(ctx, -r * 0.65, -r * 0.68, r * 1.3, r * 1.2, r * 0.24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, -r * 0.05);
    ctx.lineTo(r * 0.62, -r * 0.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.35, r * 0.66, r * 0.14, 0, Math.PI * 2);
    ctx.arc(r * 0.35, r * 0.66, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 'car') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, r * 0.15);
    ctx.lineTo(-r * 0.45, -r * 0.45);
    ctx.lineTo(r * 0.45, -r * 0.45);
    ctx.lineTo(r * 0.75, r * 0.15);
    ctx.lineTo(r * 0.75, r * 0.52);
    ctx.lineTo(-r * 0.75, r * 0.52);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.58, r * 0.18, 0, Math.PI * 2);
    ctx.arc(r * 0.42, r * 0.58, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 'motorbike') {
    ctx.beginPath();
    ctx.arc(-r * 0.52, r * 0.35, r * 0.3, 0, Math.PI * 2);
    ctx.arc(r * 0.52, r * 0.35, r * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, r * 0.35);
    ctx.lineTo(0, -r * 0.15);
    ctx.lineTo(r * 0.52, r * 0.35);
    ctx.moveTo(r * 0.15, -r * 0.48);
    ctx.lineTo(r * 0.5, -r * 0.48);
    ctx.stroke();
  } else if (mode === 'ship') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, r * 0.1);
    ctx.lineTo(r * 0.8, r * 0.1);
    ctx.lineTo(r * 0.52, r * 0.62);
    ctx.lineTo(-r * 0.52, r * 0.62);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, r * 0.1);
    ctx.lineTo(0, -r * 0.68);
    ctx.lineTo(r * 0.55, -r * 0.25);
    ctx.lineTo(0, -r * 0.1);
    ctx.stroke();
  } else if (mode === 'walking') {
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.2, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.42, r * 0.22, 0, Math.PI * 2);
    ctx.arc(-r * 0.25, r * 0.36, r * 0.16, 0, Math.PI * 2);
    ctx.arc(r * 0.28, r * 0.18, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.82);
    ctx.lineTo(r * 0.2, -r * 0.2);
    ctx.lineTo(r * 0.82, r * 0.22);
    ctx.lineTo(r * 0.2, r * 0.12);
    ctx.lineTo(r * 0.2, r * 0.55);
    ctx.lineTo(r * 0.45, r * 0.78);
    ctx.lineTo(0, r * 0.65);
    ctx.lineTo(-r * 0.45, r * 0.78);
    ctx.lineTo(-r * 0.2, r * 0.55);
    ctx.lineTo(-r * 0.2, r * 0.12);
    ctx.lineTo(-r * 0.82, r * 0.22);
    ctx.lineTo(-r * 0.2, -r * 0.2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawStopPins(ctx, map, mapCssW, mapCssH, W, H, stops, state, routeColor, isLight, scale) {
  if (!map || !stops || stops.length === 0) return null;

  const srcRatio = mapCssW / Math.max(1, mapCssH);
  const dstRatio = W / Math.max(1, H);
  let drawW = W;
  let drawH = H;
  let offsetX = 0;
  let offsetY = 0;
  if (srcRatio > dstRatio) {
    drawH = H;
    drawW = H * srcRatio;
    offsetX = (W - drawW) / 2;
  } else {
    drawW = W;
    drawH = W / srcRatio;
    offsetY = (H - drawH) / 2;
  }
  const toX = (px) => offsetX + (px / Math.max(1, mapCssW)) * drawW;
  const toY = (py) => offsetY + (py / Math.max(1, mapCssH)) * drawH;

  stops.forEach((stop, idx) => {
    let pt;
    try {
      pt = map.project([stop.lng, stop.lat]);
    } catch {
      return;
    }
    const x = toX(pt.x);
    const y = toY(pt.y);
    if (x < -120 || x > W + 120 || y < -120 || y > H + 120) return;

    const isStart = idx === 0;
    const isEnd = idx === stops.length - 1;
    const isVisited = idx <= state.visitedStopIndex;
    const isCurrent = idx === state.visitedStopIndex;

    if (isCurrent || isVisited) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, (isCurrent ? 18 : 13) * scale, 0, Math.PI * 2);
      ctx.fillStyle = routeColor;
      ctx.globalAlpha = isCurrent ? 0.34 : 0.16;
      ctx.fill();
      ctx.restore();
    }

    const r = (isStart || isEnd ? 6.8 : 4.8) * scale;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8 * scale;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = isStart || isEnd ? routeColor : '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = isStart || isEnd ? '#ffffff' : '#09090b';
    ctx.stroke();
    ctx.restore();

    const label = shortCityLabel(stop);
    ctx.save();
    ctx.globalAlpha = isVisited || state.phase === 'outro' ? 1 : 0.72;
    ctx.font = `600 ${Math.round(11 * scale)}px Inter, system-ui, sans-serif`;
    const tw = ctx.measureText(label).width;
    const pw = tw + 15 * scale;
    const ph = 19 * scale;
    const px = x - pw / 2;
    const py = y - r - ph - 6 * scale;

    ctx.shadowColor = 'rgba(0,0,0,0.32)';
    ctx.shadowBlur = 10 * scale;
    roundRect(ctx, px, py, pw, ph, ph / 2);
    ctx.fillStyle = isLight ? 'rgba(255,255,255,0.9)' : 'rgba(9,9,11,0.84)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1 * scale;
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.16)';
    ctx.stroke();

    ctx.fillStyle = isLight ? '#0f172a' : '#f4f4f5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, py + ph / 2 + 0.5 * scale);
    ctx.restore();
  });

  return { toX, toY };
}

function drawPolaroidCard(ctx, W, H, card, imageMap, routeColor, scale, aspectId) {
  if (!card || card.opacity <= 0.02 || !card.photo) return;
  const img = imageMap.get(card.photo.url);
  if (!img) return;

  const enter = clamp(card.localT / 0.2, 0, 1);
  const popScale = 0.84 + 0.16 * easeOutBack(enter);

  // Large crisp polaroid sizing tailored for vertical 9:16 Reels
  const cardW = (aspectId === 'reels' ? 282 : 248) * scale;
  const photoH = (aspectId === 'reels' ? 244 : 204) * scale;
  const padSide = 13 * scale;
  const padTop = 13 * scale;
  const hasCaption = Boolean(card.caption && card.caption.trim());
  const padBottom = (hasCaption ? 64 : 46) * scale;
  const cardH = padTop + photoH + padBottom;

  const cx = aspectId === 'wide' ? W - cardW * 0.65 - 30 * scale : W / 2;
  const cy = aspectId === 'wide' ? H * 0.5 : H * 0.44;

  ctx.save();
  ctx.globalAlpha = clamp(card.opacity, 0, 1);
  ctx.translate(cx, cy + (1 - clamp(card.opacity, 0, 1)) * 22 * scale);
  ctx.rotate((card.tiltDeg * Math.PI) / 180);
  ctx.scale(popScale, popScale);

  if (card.photos.length > 1) {
    ctx.save();
    ctx.rotate(-0.075);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    roundRect(ctx, -cardW / 2 - 5 * scale, -cardH / 2 + 5 * scale, cardW, cardH, 20 * scale);
    ctx.fill();
    ctx.restore();
  }

  ctx.shadowColor = 'rgba(0,0,0,0.56)';
  ctx.shadowBlur = 40 * scale;
  ctx.shadowOffsetY = 16 * scale;
  ctx.fillStyle = '#fafafa';
  roundRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 20 * scale);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const ix = -cardW / 2 + padSide;
  const iy = -cardH / 2 + padTop;
  const iw = cardW - padSide * 2;
  ctx.save();
  roundRect(ctx, ix, iy, iw, photoH, 14 * scale);
  ctx.clip();
  drawCoverImage(ctx, img, ix, iy, iw, photoH);
  ctx.restore();

  if (card.photos.length > 1) {
    const pill = `${card.photoIndex + 1} / ${card.photos.length}`;
    ctx.font = `700 ${Math.round(11 * scale)}px Inter, system-ui, sans-serif`;
    const bw = ctx.measureText(pill).width + 14 * scale;
    const bh = 21 * scale;
    const bx = ix + iw - bw - 10 * scale;
    const by = iy + 10 * scale;
    roundRect(ctx, bx, by, bw, bh, bh / 2);
    ctx.fillStyle = 'rgba(9,9,11,0.72)';
    ctx.fill();
    ctx.fillStyle = '#fafafa';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pill, bx + bw / 2, by + bh / 2);
  }

  const textX = -cardW / 2 + padSide + 4 * scale;
  const cityY = iy + photoH + 22 * scale;
  ctx.fillStyle = routeColor;
  ctx.beginPath();
  ctx.arc(textX + 4.5 * scale, cityY - 1 * scale, 4.2 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18181b';
  ctx.font = `800 ${Math.round(16 * scale)}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(shortCityLabel(card.stop), textX + 15 * scale, cityY);

  if (hasCaption) {
    ctx.fillStyle = '#52525b';
    ctx.font = `500 ${Math.round(12 * scale)}px Inter, system-ui, sans-serif`;
    ctx.fillText(card.caption.trim().slice(0, 35), textX, cityY + 21 * scale, iw - 6 * scale);
  }

  ctx.restore();
}

function drawOverlays(ctx, W, H, opts, state, tripData, scale) {
  const { title, stops, showDistanceBadge, showSummaryCard, routeColor, isLight, aspectId } = opts;
  const trimmedTitle = (title || '').trim();
  const passport = tripData?.passport || { regionCount: 1, regionLabel: 'State', modesUsed: [] };
  const cardBg = isLight ? 'rgba(255,255,255,0.88)' : 'rgba(9,9,11,0.8)';
  const cardBorder = isLight ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.16)';
  const textMain = isLight ? '#09090b' : '#fafafa';
  const textMuted = isLight ? '#52525b' : '#a1a1aa';

  // Top trip title hook
  if (trimmedTitle) {
    ctx.save();
    ctx.font = `700 ${Math.round((aspectId === 'reels' ? 16 : 18) * scale)}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    const titleW = Math.min(W * 0.86, ctx.measureText(trimmedTitle).width + 44 * scale);
    const pillW = Math.max(150 * scale, titleW);
    const pillH = 54 * scale;
    const px = (W - pillW) / 2;
    const py = 26 * scale;

    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 24 * scale;
    roundRect(ctx, px, py, pillW, pillH, 16 * scale);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1.2 * scale;
    ctx.strokeStyle = cardBorder;
    ctx.stroke();

    ctx.font = `700 ${Math.round(9 * scale)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const eyebrow = 'TRAVEL RECAP';
    const ew = ctx.measureText(eyebrow).width;
    ctx.fillStyle = routeColor;
    ctx.beginPath();
    ctx.arc(W / 2 - ew / 2 - 8 * scale, py + 16 * scale, 2.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = textMuted;
    ctx.fillText(eyebrow, W / 2 + 4 * scale, py + 16 * scale);

    ctx.font = `800 ${Math.round((aspectId === 'reels' ? 15.5 : 17.5) * scale)}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    ctx.fillStyle = textMain;
    ctx.fillText(trimmedTitle.slice(0, 42), W / 2, py + 36 * scale);
    ctx.restore();
  }

  // Stop micro-caption pill when paused on a stop without photos
  const pausedStop = state.pausedStopIndex >= 0 ? stops[state.pausedStopIndex] : null;
  if (pausedStop && pausedStop.caption?.trim() && (!state.activePhotoCard || state.activePhotoCard.opacity < 0.1)) {
    ctx.save();
    ctx.font = `600 ${Math.round(12 * scale)}px Inter, system-ui, sans-serif`;
    const cap = pausedStop.caption.trim();
    const cw = Math.min(W * 0.8, Math.max(120 * scale, ctx.measureText(cap).width + 32 * scale));
    const ch = 46 * scale;
    const cx = (W - cw) / 2;
    const cy = H * 0.36 - ch / 2;
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 20 * scale;
    roundRect(ctx, cx, cy, cw, ch, 14 * scale);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1 * scale;
    ctx.strokeStyle = cardBorder;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = routeColor;
    ctx.font = `700 ${Math.round(9.5 * scale)}px Inter, system-ui, sans-serif`;
    ctx.fillText(shortCityLabel(pausedStop).toUpperCase(), W / 2, cy + 15 * scale);
    ctx.fillStyle = textMain;
    ctx.font = `600 ${Math.round(12 * scale)}px Inter, system-ui, sans-serif`;
    ctx.fillText(cap, W / 2, cy + 31 * scale, cw - 20 * scale);
    ctx.restore();
  }

  // Upgraded Travel Passport Ending Card
  if (showSummaryCard && state.summaryOpacity > 0.02) {
    const op = clamp(state.summaryOpacity, 0, 1);
    const hasModes = passport.modesUsed?.length > 0;
    const cw = Math.min(W * 0.88, 316 * scale);
    const ch = (hasModes ? 196 : 168) * scale;
    const cx = (W - cw) / 2;
    const cy = H - ch - 30 * scale + (1 - op) * 20 * scale;

    ctx.save();
    ctx.globalAlpha = op;
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 34 * scale;
    roundRect(ctx, cx, cy, cw, ch, 18 * scale);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1.2 * scale;
    ctx.strokeStyle = cardBorder;
    ctx.stroke();

    // Header: TRAVEL PASSPORT + stamp ring
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = routeColor;
    ctx.beginPath();
    ctx.arc(cx + 20 * scale, cy + 20 * scale, 3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = textMuted;
    ctx.font = `700 ${Math.round(9.5 * scale)}px Inter, system-ui, sans-serif`;
    ctx.fillText('TRAVEL PASSPORT', cx + 28 * scale, cy + 20 * scale);

    ctx.fillStyle = textMain;
    ctx.font = `800 ${Math.round(14.5 * scale)}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    ctx.fillText((trimmedTitle || 'My Trip').slice(0, 26), cx + 16 * scale, cy + 39 * scale);

    // Circular stamp emblem
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx + cw - 32 * scale, cy + 30 * scale, 16 * scale, 0, Math.PI * 2);
    ctx.fillStyle = `${routeColor}22`;
    ctx.fill();
    ctx.lineWidth = 1.6 * scale;
    ctx.setLineDash([3 * scale, 2.5 * scale]);
    ctx.strokeStyle = `${routeColor}99`;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = routeColor;
    ctx.font = `800 ${Math.round(8.5 * scale)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('DONE', cx + cw - 32 * scale, cy + 30.5 * scale);
    ctx.restore();

    // Dashed divider
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([3 * scale, 3 * scale]);
    ctx.moveTo(cx + 16 * scale, cy + 54 * scale);
    ctx.lineTo(cx + cw - 16 * scale, cy + 54 * scale);
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1 * scale;
    ctx.stroke();
    ctx.restore();

    // 3 Stat Tiles: Distance, Stops, States/Countries
    const gap = 7 * scale;
    const boxW = (cw - 32 * scale - gap * 2) / 3;
    const boxH = 56 * scale;
    const boxY = cy + 63 * scale;
    const tileBg = isLight ? 'rgba(15,23,42,0.05)' : 'rgba(255,255,255,0.06)';
    const tileBorder = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)';

    const stats = [
      { label: 'DISTANCE', value: formatKm(state.totalDistanceKm), unit: 'km' },
      { label: 'STOPS', value: String(stops.length), unit: 'cities' },
      { label: passport.regionLabel.toUpperCase(), value: String(passport.regionCount), unit: 'visited' },
    ];

    stats.forEach((st, idx) => {
      const bx = cx + 16 * scale + idx * (boxW + gap);
      roundRect(ctx, bx, boxY, boxW, boxH, 12 * scale);
      ctx.fillStyle = tileBg;
      ctx.fill();
      ctx.strokeStyle = tileBorder;
      ctx.lineWidth = 1 * scale;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = textMuted;
      ctx.font = `700 ${Math.round(8.2 * scale)}px Inter, system-ui, sans-serif`;
      ctx.fillText(st.label, bx + boxW / 2, boxY + 14 * scale);

      ctx.fillStyle = textMain;
      ctx.font = `800 ${Math.round(14.5 * scale)}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
      ctx.fillText(st.value, bx + boxW / 2, boxY + 31 * scale, boxW - 8 * scale);

      ctx.fillStyle = textMuted;
      ctx.font = `600 ${Math.round(8.5 * scale)}px Inter, system-ui, sans-serif`;
      ctx.fillText(st.unit, bx + boxW / 2, boxY + 46 * scale);
    });

    // Transport modes used chips row
    let footerY = cy + 138 * scale;
    if (hasModes) {
      let mx = cx + 16 * scale;
      const my = cy + 128 * scale;
      const chipH = 20 * scale;
      ctx.font = `600 ${Math.round(9.5 * scale)}px Inter, system-ui, sans-serif`;
      passport.modesUsed.slice(0, 5).forEach((modeId) => {
        const mLabel = getTravelModeById(modeId).label;
        const chipW = ctx.measureText(mLabel).width + 24 * scale;
        if (mx + chipW > cx + cw - 14 * scale) return;
        roundRect(ctx, mx, my, chipW, chipH, chipH / 2);
        ctx.fillStyle = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)';
        ctx.fill();
        drawModeGlyph(ctx, modeId, mx + 11 * scale, my + chipH / 2, 4.6 * scale, routeColor);
        ctx.fillStyle = isLight ? '#27272a' : '#e4e4e7';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(mLabel, mx + 19 * scale, my + chipH / 2 + 0.4 * scale);
        mx += chipW + 5 * scale;
      });
      footerY = cy + 162 * scale;
    }

    // Wrapped 2-line route chain footer so final city never clips
    const maxLineW = cw - 32 * scale;
    const parts = stops.slice(0, 6).map((s) => shortCityLabel(s));
    if (stops.length > 6) parts.push(`+${stops.length - 6} more`);

    ctx.textAlign = 'left';
    ctx.fillStyle = isLight ? '#3f3f46' : '#e4e4e7';
    ctx.font = `600 ${Math.round(10 * scale)}px Inter, system-ui, sans-serif`;

    const lines = [];
    let currentLine = '';
    parts.forEach((name, idx) => {
      const piece = idx === 0 ? name : ` → ${name}`;
      const candidate = currentLine + piece;
      if (currentLine && ctx.measureText(candidate).width > maxLineW && lines.length < 1) {
        lines.push(`${currentLine} →`);
        currentLine = name;
      } else {
        currentLine = candidate;
      }
    });
    if (currentLine) lines.push(currentLine);

    if (lines.length === 1) {
      ctx.fillText(lines[0], cx + 16 * scale, footerY + 4 * scale, maxLineW);
    } else {
      ctx.fillText(lines[0], cx + 16 * scale, footerY - 2 * scale, maxLineW);
      ctx.fillText(lines[1], cx + 16 * scale, footerY + 13 * scale, maxLineW);
    }

    ctx.restore();
    return;
  }

  // Live leg pill (with optional custom leg label) + km counter
  if (showDistanceBadge && state.activeLeg && state.summaryOpacity < 0.72) {
    const op = Math.max(0, 1 - state.summaryOpacity * 1.4);
    const baseText = `${shortCityLabel(state.activeLeg.from)} → ${shortCityLabel(state.activeLeg.to)}`;
    const customLabel = state.activeLeg.label ? ` · ${state.activeLeg.label}` : '';

    ctx.save();
    ctx.globalAlpha = op;

    ctx.font = `700 ${Math.round(11.5 * scale)}px Inter, system-ui, sans-serif`;
    const baseW = ctx.measureText(baseText).width;
    ctx.font = `700 ${Math.round(10.5 * scale)}px Inter, system-ui, sans-serif`;
    const labelW = customLabel ? ctx.measureText(customLabel).width : 0;
    const lw = Math.min(W * 0.9, baseW + labelW + 44 * scale);
    const lh = 30 * scale;
    const lx = (W - lw) / 2;
    const ly = H - 96 * scale;

    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 18 * scale;
    roundRect(ctx, lx, ly, lw, lh, lh / 2);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1 * scale;
    ctx.strokeStyle = cardBorder;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(lx + 15 * scale, ly + lh / 2, 9.5 * scale, 0, Math.PI * 2);
    ctx.fillStyle = `${routeColor}30`;
    ctx.fill();
    drawModeGlyph(ctx, state.activeLeg.mode, lx + 15 * scale, ly + lh / 2, 6 * scale, routeColor);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(11.5 * scale)}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = textMain;
    ctx.fillText(baseText, lx + 30 * scale, ly + lh / 2 + 0.5 * scale);
    if (customLabel) {
      ctx.font = `700 ${Math.round(10.5 * scale)}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = routeColor;
      ctx.fillText(customLabel, lx + 30 * scale + baseW, ly + lh / 2 + 0.5 * scale, lw - baseW - 40 * scale);
    }

    // km counter pill
    const kmNum = formatKm(state.distanceKm);
    ctx.font = `800 ${Math.round(14 * scale)}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    const nw = ctx.measureText(kmNum).width;
    ctx.font = `700 ${Math.round(10 * scale)}px Inter, system-ui, sans-serif`;
    const uw = ctx.measureText('KM').width;
    const kw = nw + uw + 28 * scale;
    const kh = 26 * scale;
    const kx = (W - kw) / 2;
    const ky = H - 60 * scale;

    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 14 * scale;
    roundRect(ctx, kx, ky, kw, kh, kh / 2);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1 * scale;
    ctx.strokeStyle = cardBorder;
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `800 ${Math.round(14 * scale)}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
    ctx.fillStyle = routeColor;
    ctx.fillText(kmNum, kx + 12 * scale, ky + kh / 2 + 0.5 * scale);
    ctx.font = `700 ${Math.round(10 * scale)}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = textMuted;
    ctx.fillText('KM', kx + 16 * scale + nw, ky + kh / 2 + 0.8 * scale);

    ctx.restore();
  }
}

export async function exportTripVideo({
  mapStageRef,
  tripData,
  stops,
  title,
  mapStyleId,
  aspectId,
  qualityId,
  routeColor,
  effectiveDurationSec,
  showDistanceBadge,
  showSummaryCard,
  showPhotos,
  vehicleAvatarUrl,
  onProgress,
  signal,
}) {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Your browser does not support saving videos. Try Chrome, Edge, or Safari.');
  }

  const map = mapStageRef.current?.getMap?.();
  const mapCanvas = mapStageRef.current?.getMapCanvas?.();
  if (!map || !mapCanvas) {
    throw new Error('The map is still loading. Wait a moment and try again.');
  }

  const { width: W, height: H } = getExportDimensions(aspectId, qualityId);
  const styleConfig = getMapStyleById(mapStyleId);

  const scale =
    aspectId === 'reels' ? W / 360 : aspectId === 'square' ? W / 490 : H / 510;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Could not prepare the video screen. Please refresh and try again.');
  }

  const imageMap = new Map();
  const allUrls = [];
  if (showPhotos) {
    stops.forEach((s) => {
      (s.photos || []).forEach((p) => {
        if (p?.url) allUrls.push(p.url);
      });
    });
  }
  const uniqueUrls = [...new Set(allUrls)];
  const [avatarImg, ...loadedPhotos] = await Promise.all([
    loadImage(vehicleAvatarUrl),
    ...uniqueUrls.map((u) => loadImage(u)),
  ]);
  uniqueUrls.forEach((u, i) => {
    if (loadedPhotos[i]) imageMap.set(u, loadedPhotos[i]);
  });

  if (signal?.aborted) throw new Error('CANCELLED');

  mapStageRef.current.resumeCameraFollow();
  mapStageRef.current.renderAtProgress(0, { snapCamera: true, allowCamera: true });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const drawFrameAt = (progress) => {
    const state = sampleTimelineState(tripData, progress, showPhotos);

    ctx.fillStyle = styleConfig.bgColor || '#09090b';
    ctx.fillRect(0, 0, W, H);

    const srcW = mapCanvas.width || mapCanvas.clientWidth || 1;
    const srcH = mapCanvas.height || mapCanvas.clientHeight || 1;
    const srcRatio = srcW / srcH;
    const dstRatio = W / H;
    let drawW = W;
    let drawH = H;
    let ox = 0;
    let oy = 0;
    if (srcRatio > dstRatio) {
      drawH = H;
      drawW = H * srcRatio;
      ox = (W - drawW) / 2;
    } else {
      drawW = W;
      drawH = W / srcRatio;
      oy = (H - drawH) / 2;
    }

    ctx.drawImage(mapCanvas, ox, oy, drawW, drawH);
    drawVignette(ctx, W, H, mapStyleId);

    const mapCssW = mapCanvas.clientWidth || srcW;
    const mapCssH = mapCanvas.clientHeight || srcH;
    const proj = drawStopPins(
      ctx,
      map,
      mapCssW,
      mapCssH,
      W,
      H,
      stops,
      state,
      routeColor,
      styleConfig.isLight,
      scale
    );

    if (proj && state.vehicle && !(state.phase === 'outro' && state.summaryOpacity > 0.2)) {
      try {
        const pt = map.project(state.vehicle.position);
        const vx = proj.toX(pt.x);
        const vy = proj.toY(pt.y);
        let screenAngle = state.vehicle.bearing;
        const pPrev = map.project(state.vehicle.prevPosition);
        const pNext = map.project(state.vehicle.nextPosition);
        const dx = pNext.x - pPrev.x;
        const dy = pNext.y - pPrev.y;
        if (Math.hypot(dx, dy) > 0.25) {
          screenAngle = (Math.atan2(dx, -dy) * 180) / Math.PI;
        }
        drawVehicleOnCanvas(ctx, {
          x: vx,
          y: vy,
          angleDeg: screenAngle,
          mode: state.vehicle.mode,
          accentColor: routeColor,
          scale: scale * 1.15,
          avatarImg,
        });
      } catch {
        // Ignore single projection edge case
      }
    }

    if (showPhotos && state.activePhotoCard) {
      drawPolaroidCard(ctx, W, H, state.activePhotoCard, imageMap, routeColor, scale, aspectId);
    }

    drawOverlays(
      ctx,
      W,
      H,
      {
        title,
        stops,
        showDistanceBadge,
        showSummaryCard,
        routeColor,
        isLight: styleConfig.isLight,
        aspectId,
      },
      state,
      tripData,
      scale
    );
  };

  try {
    drawFrameAt(0);
    ctx.getImageData(0, 0, 1, 1);
  } catch {
    throw new Error(
      'This map style cannot be saved in your browser right now. Please switch to Dark, Light, or Vintage and try again.'
    );
  }

  const videoStream = canvas.captureStream(60);
  const audioStream = audioEngine.startExportStream(effectiveDurationSec);
  const tracks = [...videoStream.getVideoTracks()];
  if (audioStream) tracks.push(...audioStream.getAudioTracks());
  const combinedStream = new MediaStream(tracks);

  const { mimeType, ext } = pickRecorderMimeType();
  const targetVideoBits = qualityId === 'hd' ? 8_000_000 : 4_200_000;
  const recorderOpts = mimeType
    ? { mimeType, videoBitsPerSecond: targetVideoBits, audioBitsPerSecond: 128_000 }
    : { videoBitsPerSecond: targetVideoBits };

  let recorder;
  try {
    recorder = new MediaRecorder(combinedStream, recorderOpts);
  } catch {
    audioEngine.endExportStream();
    throw new Error('Could not start saving your video. Please try another browser like Chrome.');
  }

  const chunks = [];
  recorder.ondataavailable = (evt) => {
    if (evt.data && evt.data.size > 0) chunks.push(evt.data);
  };

  return new Promise((resolve, reject) => {
    let rafId = null;
    let settled = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      audioEngine.endExportStream();
      videoStream.getTracks().forEach((t) => t.stop());
      combinedStream.getTracks().forEach((t) => t.stop());
    };

    const fail = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const handleAbort = () => {
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore
        }
      }
      fail(new Error('CANCELLED'));
    };

    if (signal) signal.addEventListener('abort', handleAbort, { once: true });

    recorder.onerror = () => {
      fail(new Error('Something stopped the video from saving. Please try again.'));
    };

    recorder.onstop = () => {
      if (signal) signal.removeEventListener('abort', handleAbort);
      if (settled) return;
      settled = true;
      cleanup();

      if (chunks.length === 0) {
        reject(new Error('No video data was saved. Please keep this tab open and try again.'));
        return;
      }

      const finalType = mimeType || chunks[0].type || `video/${ext}`;
      const blob = new Blob(chunks, { type: finalType });
      const safeSlug =
        (title || 'travel-recap')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || 'travel-recap';
      const filename = `${safeSlug}-${aspectId}-${qualityId}.${ext}`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10000);

      resolve({
        filename,
        sizeMb: blob.size / (1024 * 1024),
        ext,
      });
    };

    recorder.start(120);
    const startTs = performance.now();
    const durationMs = Math.max(2500, effectiveDurationSec * 1000);

    const tick = (now) => {
      if (settled || signal?.aborted) return;
      const elapsed = now - startTs;
      const progress = clamp(elapsed / durationMs, 0, 1);

      mapStageRef.current.renderAtProgress(progress, { allowCamera: true });
      drawFrameAt(progress);

      if (onProgress) onProgress(progress);

      if (progress >= 1) {
        setTimeout(() => {
          if (!settled && recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 180);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}
