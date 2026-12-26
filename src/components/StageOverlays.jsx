import React from 'react';
import { Globe2, MapPin, Stamp } from 'lucide-react';
import { ModeIcon } from './icons/VehicleIcons';
import { getTravelModeById } from '../data/mapStyles';
import { clamp, easeOutBack, formatKm, shortCityLabel } from '../utils/format';

/**
 * Toggleable editorial overlays inside the aspect-ratio preview frame:
 * 1. Trip Title hook
 * 2. Large crisp Polaroid photo memory pop-up card (~1.5s or full stop pause)
 * 3. Live km counter & current leg pill badge (with optional custom leg label)
 * 4. Upgraded "Travel Passport" closing summary card (km, stops, states/countries, modes used)
 */
export default function StageOverlays({
  title,
  stops,
  tripData,
  tripState,
  showDistanceBadge,
  showSummaryCard,
  routeColor,
  isLightMap,
  aspectId,
}) {
  const {
    activeLeg,
    distanceKm,
    totalDistanceKm,
    summaryOpacity,
    phase,
    activePhotoCard,
    pausedStopIndex,
  } = tripState;
  const trimmedTitle = (title || '').trim();
  const passport = tripData?.passport || { regionCount: 1, regionLabel: 'State', modesUsed: [] };

  const cardClasses = isLightMap
    ? 'bg-white/85 text-zinc-900 border-zinc-900/15 shadow-[0_10px_32px_rgba(15,23,42,0.14)]'
    : 'bg-zinc-950/80 text-zinc-50 border-white/15 shadow-[0_14px_40px_rgba(0,0,0,0.48)]';

  const mutedText = isLightMap ? 'text-zinc-600' : 'text-zinc-400';

  const isCompact = aspectId === 'reels';
  const summaryVisible = showSummaryCard && summaryOpacity > 0.02;

  const photoScale = activePhotoCard
    ? 0.84 + 0.16 * easeOutBack(clamp(activePhotoCard.localT / 0.2, 0, 1))
    : 1;

  // Show a crisp stop micro-caption pill if paused at a stop without a photo card
  const pausedStop = pausedStopIndex >= 0 ? stops[pausedStopIndex] : null;
  const showPausedCaptionOnly =
    pausedStop && pausedStop.caption?.trim() && (!activePhotoCard || activePhotoCard.opacity < 0.1);

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between px-3.5 pt-3.5 pb-8 sm:px-4 sm:pt-4 sm:pb-8 overflow-hidden">
      {/* Top area: Trip Title hook */}
      <div className="flex flex-col items-center gap-2">
        {trimmedTitle && (
          <div
            className={`max-w-[92%] rounded-2xl border px-3.5 py-2 text-center backdrop-blur-md transition-all duration-300 ${cardClasses}`}
            style={{
              transform: phase === 'intro' ? 'translateY(0) scale(1.03)' : 'translateY(0) scale(0.96)',
            }}
          >
            <div className="flex items-center justify-center gap-1.5 mb-0.5">
              <span
                className="inline-block w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: routeColor }}
              />
              <span className={`text-[9.5px] font-semibold uppercase tracking-[0.16em] ${mutedText}`}>
                Travel Recap
              </span>
            </div>
            <h2
              className={`font-display font-bold leading-tight tracking-tight truncate ${
                isCompact ? 'text-[15px] sm:text-base' : 'text-base sm:text-lg'
              }`}
            >
              {trimmedTitle}
            </h2>
          </div>
        )}
      </div>

      {/* Large Crisp Polaroid Photo Memory Pop-Up Card (sized generously for 9:16 Reels) */}
      {activePhotoCard && activePhotoCard.photo && activePhotoCard.opacity > 0.02 && (
        <div
          className={`absolute z-40 pointer-events-none ${
            aspectId === 'wide'
              ? 'right-7 top-1/2 -translate-y-1/2'
              : 'left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2'
          }`}
        >
          <div
            className="relative"
            style={{
              opacity: activePhotoCard.opacity,
              transform: `translateY(${(1 - activePhotoCard.opacity) * 20}px) rotate(${activePhotoCard.tiltDeg}deg) scale(${photoScale})`,
              transition: 'opacity 90ms linear',
            }}
          >
            {activePhotoCard.photos.length > 1 && (
              <div
                className="absolute inset-0 rounded-[20px] bg-zinc-100/90 shadow-xl"
                style={{ transform: 'rotate(-4.5deg) translate(-5px, 5px)' }}
              />
            )}

            <div
              className={`relative rounded-[20px] bg-zinc-50 p-3 pb-4 shadow-[0_26px_64px_rgba(0,0,0,0.58)] border border-black/5 ${
                isCompact ? 'w-[266px] sm:w-[288px]' : 'w-[236px] sm:w-[258px]'
              }`}
            >
              <div className="relative aspect-[4/3.6] w-full overflow-hidden rounded-2xl bg-zinc-200">
                <img
                  src={activePhotoCard.photo.url}
                  alt={activePhotoCard.caption || shortCityLabel(activePhotoCard.stop)}
                  className="h-full w-full object-cover"
                />
                {activePhotoCard.photos.length > 1 && (
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-zinc-950/75 px-2.5 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-sm tabular-nums">
                    {activePhotoCard.photoIndex + 1} / {activePhotoCard.photos.length}
                  </span>
                )}
              </div>

              <div className="mt-3 px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: routeColor }}
                  />
                  <span className="font-display text-base font-extrabold text-zinc-900 truncate leading-tight">
                    {shortCityLabel(activePhotoCard.stop)}
                  </span>
                </div>
                {activePhotoCard.caption && (
                  <p className="mt-1 text-xs font-medium text-zinc-600 line-clamp-2 leading-snug">
                    {activePhotoCard.caption}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle stop micro-caption pill when paused on a stop without photos */}
      {showPausedCaptionOnly && (
        <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 z-30 max-w-[82%]">
          <div
            className={`rounded-2xl border px-3.5 py-2 backdrop-blur-md text-center animate-fade-up ${cardClasses}`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: routeColor }}>
              {shortCityLabel(pausedStop)}
            </div>
            <div className="text-xs font-semibold mt-0.5">{pausedStop.caption.trim()}</div>
          </div>
        </div>
      )}

      {/* Bottom area: Upgraded Travel Passport Card OR Live Leg Pill + km Counter */}
      <div className="flex flex-col items-center gap-2">
        {summaryVisible && (
          <div
            className={`w-full max-w-[312px] rounded-2xl border p-3.5 backdrop-blur-xl ${cardClasses}`}
            style={{
              opacity: summaryOpacity,
              transform: `translateY(${(1 - summaryOpacity) * 18}px) scale(${0.95 + summaryOpacity * 0.05})`,
            }}
          >
            {/* Passport Header */}
            <div
              className={`flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-dashed ${
                isLightMap ? 'border-zinc-900/15' : 'border-white/15'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Globe2 className="w-3 h-3 shrink-0" style={{ color: routeColor }} />
                  <p className={`text-[9.5px] font-bold uppercase tracking-[0.18em] ${mutedText}`}>
                    Travel Passport
                  </p>
                </div>
                <p className="font-display text-sm font-extrabold leading-snug truncate mt-0.5">
                  {trimmedTitle || 'My Trip'}
                </p>
              </div>
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-dashed"
                style={{ borderColor: `${routeColor}80`, backgroundColor: `${routeColor}18`, color: routeColor }}
              >
                <Stamp className="w-4 h-4" />
              </div>
            </div>

            {/* 3-stat Grid: Total km, Stops, States/Countries */}
            <div className="grid grid-cols-3 gap-1.5 mb-2.5">
              <div
                className={`rounded-xl px-2 py-2 border text-center ${
                  isLightMap
                    ? 'bg-zinc-900/[0.04] border-zinc-900/[0.08]'
                    : 'bg-white/[0.05] border-white/[0.08]'
                }`}
              >
                <div className={`text-[9px] font-semibold uppercase tracking-wide ${mutedText}`}>
                  Distance
                </div>
                <div className="font-display text-[13.5px] font-extrabold tabular-nums leading-tight mt-0.5">
                  {formatKm(totalDistanceKm)}
                </div>
                <div className={`text-[9px] font-semibold ${mutedText}`}>km</div>
              </div>

              <div
                className={`rounded-xl px-2 py-2 border text-center ${
                  isLightMap
                    ? 'bg-zinc-900/[0.04] border-zinc-900/[0.08]'
                    : 'bg-white/[0.05] border-white/[0.08]'
                }`}
              >
                <div className={`text-[9px] font-semibold uppercase tracking-wide ${mutedText}`}>
                  Stops
                </div>
                <div className="font-display text-[13.5px] font-extrabold tabular-nums leading-tight mt-0.5">
                  {stops.length}
                </div>
                <div className={`text-[9px] font-semibold ${mutedText}`}>cities</div>
              </div>

              <div
                className={`rounded-xl px-2 py-2 border text-center ${
                  isLightMap
                    ? 'bg-zinc-900/[0.04] border-zinc-900/[0.08]'
                    : 'bg-white/[0.05] border-white/[0.08]'
                }`}
              >
                <div className={`text-[9px] font-semibold uppercase tracking-wide ${mutedText}`}>
                  {passport.regionLabel}
                </div>
                <div className="font-display text-[13.5px] font-extrabold tabular-nums leading-tight mt-0.5">
                  {passport.regionCount}
                </div>
                <div className={`text-[9px] font-semibold ${mutedText}`}>visited</div>
              </div>
            </div>

            {/* Transport Mode Chips Used */}
            {passport.modesUsed?.length > 0 && (
              <div className="flex items-center flex-wrap gap-1 mb-2.5">
                {passport.modesUsed.map((modeId) => {
                  const m = getTravelModeById(modeId);
                  return (
                    <span
                      key={modeId}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                        isLightMap
                          ? 'bg-zinc-900/[0.05] border-zinc-900/10 text-zinc-700'
                          : 'bg-white/[0.07] border-white/10 text-zinc-200'
                      }`}
                    >
                      <ModeIcon mode={modeId} className="w-2.5 h-2.5" />
                      {m.label}
                    </span>
                  );
                })}
              </div>
            )}

            {/* Route chain */}
            <div className="flex items-center flex-wrap gap-x-1 gap-y-0.5">
              {stops.slice(0, 6).map((s, idx) => (
                <React.Fragment key={s.uid}>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] font-medium ${
                      isLightMap ? 'text-zinc-700' : 'text-zinc-200'
                    }`}
                  >
                    {idx === 0 && (
                      <MapPin className="w-2.5 h-2.5 shrink-0" style={{ color: routeColor }} />
                    )}
                    {shortCityLabel(s)}
                  </span>
                  {idx < Math.min(stops.length, 6) - 1 && (
                    <span className={`text-[9.5px] ${mutedText}`}>→</span>
                  )}
                </React.Fragment>
              ))}
              {stops.length > 6 && (
                <span className={`text-[10px] font-medium ${mutedText}`}>
                  +{stops.length - 6} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Live Leg Pill (with optional custom leg label) & km Counter */}
        {showDistanceBadge && activeLeg && summaryOpacity < 0.72 && (
          <div
            className="flex flex-col items-center gap-1.5 transition-opacity duration-200 max-w-[96%]"
            style={{ opacity: Math.max(0, 1 - summaryOpacity * 1.4) }}
          >
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 backdrop-blur-md text-xs font-semibold max-w-full ${cardClasses}`}
            >
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: `${routeColor}28`, color: routeColor }}
              >
                <ModeIcon mode={activeLeg.mode} className="w-3 h-3" />
              </span>
              <span className="truncate max-w-[96px]">{shortCityLabel(activeLeg.from)}</span>
              <span className={mutedText}>→</span>
              <span className="truncate max-w-[96px]">{shortCityLabel(activeLeg.to)}</span>
              {activeLeg.label && (
                <>
                  <span className={`text-[10px] ${mutedText}`}>·</span>
                  <span className="truncate max-w-[100px] text-[10.5px] font-bold" style={{ color: routeColor }}>
                    {activeLeg.label}
                  </span>
                </>
              )}
            </div>

            <div
              className={`inline-flex items-baseline gap-1 rounded-full border px-3 py-0.5 backdrop-blur-md ${cardClasses}`}
            >
              <span
                className="font-display text-sm font-extrabold tabular-nums tracking-tight"
                style={{ color: routeColor }}
              >
                {formatKm(distanceKm)}
              </span>
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                km
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
