import React from 'react';
import { Bike, Bus, Car, Footprints, Plane, Ship, TrainFront } from 'lucide-react';

/**
 * Clean UI icons for all 7 travel modes (picker buttons, badges, Travel Passport card).
 */
export function ModeIcon({ mode, className = 'w-4 h-4' }) {
  switch (mode) {
    case 'train':
      return <TrainFront className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'motorbike':
      return <Bike className={className} />;
    case 'ship':
      return <Ship className={className} />;
    case 'walking':
      return <Footprints className={className} />;
    case 'flight':
    default:
      return <Plane className={className} />;
  }
}

/**
 * Crisp top-down SVG vehicle markup pointing straight UP (North = 0°).
 * Optionally wraps a custom circular avatar/photo badge riding cleanly inside.
 */
export function getVehicleSvgMarkup(mode, accentColor = '#fb923c', avatarUrl = '') {
  const dropShadow = 'filter: drop-shadow(0 3px 6px rgba(0,0,0,0.58));';

  if (avatarUrl) {
    return `
      <div style="position:relative; width:44px; height:44px; display:flex; align-items:center; justify-content:center; ${dropShadow}">
        <div style="position:absolute; top:-7px; left:50%; transform:translateX(-50%); width:0; height:0; border-left:6px solid transparent; border-right:6px solid transparent; border-bottom:9px solid ${accentColor};"></div>
        <div style="width:36px; height:36px; border-radius:999px; border:2.5px solid #fafafa; box-shadow:0 0 0 2px ${accentColor}; overflow:hidden; background:#18181b; display:flex; align-items:center; justify-content:center;">
          <img src="${avatarUrl}" alt="" style="width:100%; height:100%; object-fit:cover;" />
        </div>
      </div>
    `;
  }

  if (mode === 'train') {
    return `
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="${dropShadow}">
        <rect x="12" y="4" width="12" height="28" rx="6" fill="#fafafa" stroke="#09090b" stroke-width="1.6"/>
        <path d="M13.5 10.5C13.5 7.46 15.51 5.5 18 5.5C20.49 5.5 22.5 7.46 22.5 10.5V12.5H13.5V10.5Z" fill="#0f172a"/>
        <rect x="14" y="15" width="8" height="12" rx="2" fill="${accentColor}" fill-opacity="0.92"/>
        <rect x="15.5" y="17.5" width="5" height="3" rx="1" fill="#fafafa" fill-opacity="0.85"/>
        <rect x="15.5" y="22.5" width="5" height="2.6" rx="1" fill="#fafafa" fill-opacity="0.72"/>
        <circle cx="15.5" cy="6.8" r="1.1" fill="#fef08a"/>
        <circle cx="20.5" cy="6.8" r="1.1" fill="#fef08a"/>
      </svg>
    `;
  }

  if (mode === 'bus') {
    return `
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="${dropShadow}">
        <rect x="9.8" y="8" width="2.2" height="5" rx="1" fill="#09090b"/>
        <rect x="24" y="8" width="2.2" height="5" rx="1" fill="#09090b"/>
        <rect x="9.8" y="23" width="2.2" height="5" rx="1" fill="#09090b"/>
        <rect x="24" y="23" width="2.2" height="5" rx="1" fill="#09090b"/>
        <rect x="11.2" y="4" width="13.6" height="28" rx="4.2" fill="#fafafa" stroke="#09090b" stroke-width="1.5"/>
        <rect x="12.9" y="5.6" width="10.2" height="4.2" rx="1.6" fill="#0f172a"/>
        <rect x="13" y="11.5" width="10" height="17" rx="2" fill="${accentColor}"/>
        <rect x="14.5" y="13.5" width="7" height="3" rx="1" fill="#fafafa" fill-opacity="0.85"/>
        <rect x="14.5" y="18.2" width="7" height="3" rx="1" fill="#fafafa" fill-opacity="0.8"/>
        <rect x="14.5" y="22.9" width="7" height="3" rx="1" fill="#fafafa" fill-opacity="0.8"/>
      </svg>
    `;
  }

  if (mode === 'car') {
    return `
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="${dropShadow}">
        <rect x="10.2" y="9" width="2.5" height="5" rx="1.2" fill="#09090b"/>
        <rect x="23.3" y="9" width="2.5" height="5" rx="1.2" fill="#09090b"/>
        <rect x="10.2" y="22" width="2.5" height="5" rx="1.2" fill="#09090b"/>
        <rect x="23.3" y="22" width="2.5" height="5" rx="1.2" fill="#09090b"/>
        <rect x="11.5" y="5.5" width="13" height="25" rx="5.2" fill="#fafafa" stroke="#09090b" stroke-width="1.5"/>
        <path d="M13.5 13.5C13.8 11.4 15.6 10.6 18 10.6C20.4 10.6 22.2 11.4 22.5 13.5L21.7 16.3H14.3L13.5 13.5Z" fill="#0f172a"/>
        <rect x="13.8" y="16.3" width="8.4" height="7.5" rx="2.1" fill="${accentColor}"/>
        <path d="M14.2 24.4H21.8L21.2 26.8C20.8 27.6 19.6 28 18 28C16.4 28 15.2 27.6 14.8 26.8L14.2 24.4Z" fill="#0f172a" fill-opacity="0.82"/>
        <rect x="13.5" y="6.3" width="2.7" height="1.3" rx="0.65" fill="#fef08a"/>
        <rect x="19.8" y="6.3" width="2.7" height="1.3" rx="0.65" fill="#fef08a"/>
      </svg>
    `;
  }

  if (mode === 'motorbike') {
    return `
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="${dropShadow}">
        <rect x="16" y="4" width="4" height="9" rx="2" fill="#09090b"/>
        <rect x="15.8" y="23.5" width="4.4" height="8.5" rx="2.1" fill="#09090b"/>
        <rect x="9.5" y="10.2" width="17" height="2.8" rx="1.4" fill="#fafafa" stroke="#09090b" stroke-width="1.2"/>
        <rect x="14.2" y="11" width="7.6" height="16" rx="3.8" fill="${accentColor}" stroke="#09090b" stroke-width="1.4"/>
        <circle cx="18" cy="17.2" r="4.4" fill="#fafafa" stroke="#09090b" stroke-width="1.4"/>
        <path d="M14.8 15.8C15.5 14.5 16.7 13.8 18 13.8C19.3 13.8 20.5 14.5 21.2 15.8L18 16.6L14.8 15.8Z" fill="#0f172a"/>
      </svg>
    `;
  }

  if (mode === 'ship') {
    return `
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="${dropShadow}">
        <path d="M18 3.5C21.8 7.5 23.8 13.2 23.8 19.6V29.5C23.8 31.1 22.5 32.3 20.9 32.3H15.1C13.5 32.3 12.2 31.1 12.2 29.5V19.6C12.2 13.2 14.2 7.5 18 3.5Z" fill="#fafafa" stroke="#09090b" stroke-width="1.5"/>
        <path d="M18 8.2C20.1 11 21.1 14.2 21.1 18.2V27.6H14.9V18.2C14.9 14.2 15.9 11 18 8.2Z" fill="${accentColor}"/>
        <path d="M15.6 14.2H20.4L19.9 16.5H16.1L15.6 14.2Z" fill="#0f172a"/>
        <rect x="16.2" y="19" width="3.6" height="5.8" rx="1.2" fill="#fafafa" fill-opacity="0.9"/>
        <rect x="17" y="21.8" width="2" height="2" rx="0.5" fill="#0f172a" fill-opacity="0.5"/>
      </svg>
    `;
  }

  if (mode === 'walking') {
    return `
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="${dropShadow}">
        <circle cx="18" cy="18" r="11.5" fill="${accentColor}" stroke="#fafafa" stroke-width="2.2"/>
        <circle cx="15.2" cy="16.4" r="2.1" fill="#09090b"/>
        <ellipse cx="15.2" cy="21" rx="2.1" ry="3.2" fill="#09090b"/>
        <circle cx="20.8" cy="12.6" r="2.1" fill="#09090b"/>
        <ellipse cx="20.8" cy="17.2" rx="2.1" ry="3.2" fill="#09090b"/>
      </svg>
    `;
  }

  return `
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="${dropShadow}">
      <path
        d="M18 3C19.35 3 20.2 4.35 20.2 6.8V13.8L32.1 21.35C32.7 21.73 33 22.35 32.85 23.02C32.68 23.82 31.9 24.3 31.08 24.08L20.2 20.95V27.3L24.15 30.15C24.6 30.48 24.8 31.02 24.62 31.55C24.42 32.12 23.82 32.42 23.22 32.25L18 30.7L12.78 32.25C12.18 32.42 11.58 32.12 11.38 31.55C11.2 31.02 11.4 30.48 11.85 30.15L15.8 27.3V20.95L4.92 24.08C4.1 24.3 3.32 23.82 3.15 23.02C3 22.35 3.3 21.73 3.9 21.35L15.8 13.8V6.8C15.8 4.35 16.65 3 18 3Z"
        fill="#fafafa"
        stroke="#09090b"
        stroke-width="1.35"
        stroke-linejoin="round"
      />
      <path
        d="M18 5.2C18.55 5.2 18.88 6 18.88 7.5V28.4L18 28.1L17.12 28.4V7.5C17.12 6 17.45 5.2 18 5.2Z"
        fill="${accentColor}"
      />
    </svg>
  `;
}

/**
 * Draws the crisp rotating vehicle icon (or custom circular avatar badge)
 * onto the 2D off-screen video compositor canvas at exact export resolution.
 */
export function drawVehicleOnCanvas(ctx, { x, y, angleDeg, mode, accentColor, scale = 1, avatarImg = null }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
    ctx.save();
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(-6, -18);
    ctx.lineTo(6, -18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fillStyle = accentColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, 16.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fafafa';
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
    ctx.clip();
    const iw = avatarImg.naturalWidth;
    const ih = avatarImg.naturalHeight;
    const r = Math.max(29 / iw, 29 / ih);
    ctx.drawImage(avatarImg, -(iw * r) / 2, -(ih * r) / 2, iw * r, ih * r);
    ctx.restore();

    ctx.restore();
    return;
  }

  ctx.rotate((angleDeg * Math.PI) / 180);

  if (mode === 'train') {
    ctx.fillStyle = '#fafafa';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -6, -14, 12, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, -4.5, -12, 9, 6.5, 4);
    ctx.fill();
    ctx.fillStyle = accentColor;
    roundRectPath(ctx, -4, -3, 8, 12, 2);
    ctx.fill();
    ctx.fillStyle = '#fafafa';
    roundRectPath(ctx, -2.5, -0.5, 5, 3, 1);
    ctx.fill();
    roundRectPath(ctx, -2.5, 4.5, 5, 2.5, 1);
    ctx.fill();
  } else if (mode === 'bus') {
    ctx.fillStyle = '#09090b';
    roundRectPath(ctx, -8.2, -10, 2.2, 5, 1);
    ctx.fill();
    roundRectPath(ctx, 6, -10, 2.2, 5, 1);
    ctx.fill();
    roundRectPath(ctx, -8.2, 5, 2.2, 5, 1);
    ctx.fill();
    roundRectPath(ctx, 6, 5, 2.2, 5, 1);
    ctx.fill();

    ctx.fillStyle = '#fafafa';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -6.8, -14, 13.6, 28, 4.2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, -5.1, -12.4, 10.2, 4.2, 1.5);
    ctx.fill();
    ctx.fillStyle = accentColor;
    roundRectPath(ctx, -5, -6.5, 10, 17, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(250,250,250,0.85)';
    roundRectPath(ctx, -3.5, -4.5, 7, 3, 1);
    ctx.fill();
    roundRectPath(ctx, -3.5, 0.2, 7, 3, 1);
    ctx.fill();
    roundRectPath(ctx, -3.5, 4.9, 7, 3, 1);
    ctx.fill();
  } else if (mode === 'car') {
    ctx.fillStyle = '#09090b';
    roundRectPath(ctx, -8, -9, 2.6, 5, 1);
    ctx.fill();
    roundRectPath(ctx, 5.4, -9, 2.6, 5, 1);
    ctx.fill();
    roundRectPath(ctx, -8, 4, 2.6, 5, 1);
    ctx.fill();
    roundRectPath(ctx, 5.4, 4, 2.6, 5, 1);
    ctx.fill();

    ctx.fillStyle = '#fafafa';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -6.5, -12.5, 13, 25, 5);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, -4.5, -6, 9, 4.5, 1.5);
    ctx.fill();
    ctx.fillStyle = accentColor;
    roundRectPath(ctx, -4.2, -1.5, 8.4, 7.5, 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-4.5, -11.4, 2.6, 1.4);
    ctx.fillRect(1.9, -11.4, 2.6, 1.4);
  } else if (mode === 'motorbike') {
    ctx.fillStyle = '#09090b';
    roundRectPath(ctx, -2, -14, 4, 9, 2);
    ctx.fill();
    roundRectPath(ctx, -2.2, 5.5, 4.4, 8.5, 2);
    ctx.fill();
    ctx.fillStyle = '#fafafa';
    roundRectPath(ctx, -8.5, -7.8, 17, 2.8, 1.4);
    ctx.fill();
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, -3.8, -7, 7.6, 16, 3.8);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.arc(0, -0.8, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = '#fafafa';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -2.2, 2.8, Math.PI, 0);
    ctx.fill();
  } else if (mode === 'ship') {
    ctx.fillStyle = '#fafafa';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -14.5);
    ctx.quadraticCurveTo(6, -9, 6, 1.5);
    ctx.lineTo(6, 11.5);
    ctx.quadraticCurveTo(6, 14, 3, 14);
    ctx.lineTo(-3, 14);
    ctx.quadraticCurveTo(-6, 14, -6, 11.5);
    ctx.lineTo(-6, 1.5);
    ctx.quadraticCurveTo(-6, -9, 0, -14.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -9.8);
    ctx.quadraticCurveTo(3.2, -6, 3.2, 0.5);
    ctx.lineTo(3.2, 9.5);
    ctx.lineTo(-3.2, 9.5);
    ctx.lineTo(-3.2, 0.5);
    ctx.quadraticCurveTo(-3.2, -6, 0, -9.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-2.4, -3.5, 4.8, 2.2);
  } else if (mode === 'walking') {
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fillStyle = accentColor;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#fafafa';
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(-2.8, -1.6, 2, 0, Math.PI * 2);
    ctx.arc(2.8, -5.4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-2.8, 3, 2, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(2.8, -0.8, 2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#fafafa';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.quadraticCurveTo(2.2, -14.2, 2.2, -11.2);
    ctx.lineTo(2.2, -4.2);
    ctx.lineTo(14.1, 3.35);
    ctx.quadraticCurveTo(15.2, 4.3, 14.7, 5.2);
    ctx.quadraticCurveTo(14.1, 6.2, 13.0, 5.9);
    ctx.lineTo(2.2, 2.95);
    ctx.lineTo(2.2, 9.3);
    ctx.lineTo(6.2, 12.2);
    ctx.quadraticCurveTo(6.9, 13.1, 6.5, 13.9);
    ctx.quadraticCurveTo(6.0, 14.5, 5.1, 14.2);
    ctx.lineTo(0, 12.7);
    ctx.lineTo(-5.1, 14.2);
    ctx.quadraticCurveTo(-6.0, 14.5, -6.5, 13.9);
    ctx.quadraticCurveTo(-6.9, 13.1, -6.2, 12.2);
    ctx.lineTo(-2.2, 9.3);
    ctx.lineTo(-2.2, 2.95);
    ctx.lineTo(-13.0, 5.9);
    ctx.quadraticCurveTo(-14.1, 6.2, -14.7, 5.2);
    ctx.quadraticCurveTo(-15.2, 4.3, -14.1, 3.35);
    ctx.lineTo(-2.2, -4.2);
    ctx.lineTo(-2.2, -11.2);
    ctx.quadraticCurveTo(-2.2, -14.2, 0, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -12.8);
    ctx.lineTo(1, -10.5);
    ctx.lineTo(1, 10.4);
    ctx.lineTo(0, 10.1);
    ctx.lineTo(-1, 10.4);
    ctx.lineTo(-1, -10.5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
