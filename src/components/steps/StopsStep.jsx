import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  GripVertical,
  ImagePlus,
  Images,
  Loader2,
  Navigation,
  Sparkles,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import CitySearch from '../CitySearch';
import { ModeIcon } from '../icons/VehicleIcons';
import { STARTER_TRIPS } from '../../data/starterTrips';
import { TRAVEL_MODES } from '../../data/mapStyles';
import { ROAD_CAPABLE_MODES } from '../../utils/routing';
import { formatKm, shortCityLabel } from '../../utils/format';

/**
 * Step 1 — Stops:
 * Starter trips, Build Trip from Photos, Show photos toggle, Vehicle photo badge,
 * city search, reorderable stops with 35-char micro-captions, 7 transport modes,
 * optional short leg labels, Real Road Route, and 1–3 photo memories per stop.
 */
export default function StopsStep({
  stops,
  tripData,
  routeColor,
  roadLoadingId,
  roadErrors,
  showPhotos,
  vehicleAvatarUrl,
  photoBuildLoading,
  photoBuildNotice,
  onToggleShowPhotos,
  onSetVehicleAvatar,
  onClearVehicleAvatar,
  onBuildTripFromPhotos,
  onAddStop,
  onDeleteStop,
  onMoveStop,
  onChangeLegMode,
  onChangeLegLabel,
  onChangeStopCaption,
  onToggleRealRoad,
  onAddStopPhotos,
  onRemoveStopPhoto,
  onUpdateStopPhotoCaption,
  onLoadStarterTrip,
}) {
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const [openPhotoStopId, setOpenPhotoStopId] = useState(null);
  const avatarInputRef = useRef(null);
  const bulkPhotoInputRef = useRef(null);

  const handleDragStart = (idx) => setDragIdx(idx);

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    if (overIdx !== idx) setOverIdx(idx);
  };

  const handleDrop = (idx) => {
    if (dragIdx !== null && dragIdx !== idx) {
      onMoveStop(dragIdx, idx);
    }
    setDragIdx(null);
    setOverIdx(null);
  };

  const handleDragEnd = () => {
    setDragIdx(null);
    setOverIdx(null);
  };

  const totalPhotos = stops.reduce((acc, s) => acc + (s.photos?.length || 0), 0);

  return (
    <div className="space-y-5">
      {/* 1-click starter trips */}
      <section>
        <div className="flex items-center gap-1.5 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Quick Start Trips
          </h3>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {STARTER_TRIPS.map((trip) => (
            <button
              key={trip.id}
              type="button"
              onClick={() => onLoadStarterTrip(trip.id)}
              className="group rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-2.5 text-left transition-all hover:bg-white/[0.08] hover:border-white/20 active:scale-[0.97]"
            >
              <div className="text-xs font-semibold text-zinc-100 leading-tight truncate">
                {trip.label}
              </div>
              <div className="text-[10px] text-zinc-500 mt-0.5 truncate">
                {trip.stops.length} stops
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Optional Build Trip from Photos + Show Photos + Traveler Badge */}
      <section className="space-y-2">
        <input
          ref={bulkPhotoInputRef}
          type="file"
          accept="image/*,.heic,.heif"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            if (files.length > 0) onBuildTripFromPhotos(files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          disabled={photoBuildLoading}
          onClick={() => bulkPhotoInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.11] px-3 py-2.5 text-xs font-semibold text-zinc-100 transition-all active:scale-[0.98] disabled:opacity-60"
        >
          {photoBuildLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: routeColor }} />
              Reading photo locations…
            </>
          ) : (
            <>
              <Images className="w-3.5 h-3.5" style={{ color: routeColor }} />
              Build Trip from Photos
            </>
          )}
        </button>

        {photoBuildNotice && (
          <p className="rounded-lg border border-amber-400/20 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-200 leading-snug">
            {photoBuildNotice}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] text-zinc-200">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-100">Show photos</div>
              <div className="text-[10.5px] text-zinc-500 truncate">
                {totalPhotos > 0
                  ? `${totalPhotos} photo${totalPhotos === 1 ? '' : 's'} pop open at stops`
                  : 'Add 1–3 private photos to any stop'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onToggleShowPhotos(!showPhotos)}
            className="relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200"
            style={{ backgroundColor: showPhotos ? routeColor : 'rgba(255,255,255,0.14)' }}
            aria-label="Show photos at stops"
            aria-pressed={showPhotos}
          >
            <span
              className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                showPhotos ? 'translate-x-[18px]' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {vehicleAvatarUrl ? (
              <img
                src={vehicleAvatarUrl}
                alt="Your vehicle badge"
                className="h-8 w-8 rounded-full object-cover border-2 shrink-0"
                style={{ borderColor: routeColor }}
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-zinc-300">
                <UserCircle2 className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-100">Traveler photo badge</div>
              <div className="text-[10.5px] text-zinc-500 truncate">
                {vehicleAvatarUrl ? 'Rides along your moving route' : 'Optional photo inside marker'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onSetVehicleAvatar(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-zinc-100 hover:bg-white/[0.12] transition-colors"
            >
              {vehicleAvatarUrl ? 'Change' : 'Add'}
            </button>
            {vehicleAvatarUrl && (
              <button
                type="button"
                onClick={onClearVehicleAvatar}
                className="rounded-lg p-1 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                aria-label="Remove traveler photo badge"
                title="Use default icon"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* City search */}
      <section>
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          Add a Stop
        </label>
        <CitySearch onSelectCity={onAddStop} routeColor={routeColor} />
      </section>

      {/* Reorderable stop & leg list */}
      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Your Route ({stops.length} stops)
          </h3>
          {tripData.totalDistanceKm > 0 && (
            <span className="text-[11px] font-semibold tabular-nums" style={{ color: routeColor }}>
              {formatKm(tripData.totalDistanceKm)} km total
            </span>
          )}
        </div>

        <div className="space-y-1">
          {stops.map((stop, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === stops.length - 1;
            const leg = !isFirst ? tripData.legs[idx - 1] : null;
            const isRoadLoading = roadLoadingId === stop.uid;
            const roadError = roadErrors[stop.uid];
            const isDragging = dragIdx === idx;
            const isOver = overIdx === idx && dragIdx !== idx;
            const photos = stop.photos || [];
            const photoDrawerOpen = openPhotoStopId === stop.uid;
            const canUseRoad = ROAD_CAPABLE_MODES.includes(stop.modeFromPrev);

            return (
              <div key={stop.uid}>
                {/* Travel leg connector between previous stop and this stop */}
                {!isFirst && (
                  <div className="pl-4 pr-0.5 py-1.5 relative">
                    <div className="absolute left-[19px] top-0 bottom-0 w-px bg-white/15" />

                    <div className="relative flex flex-col gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2 ml-3">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center flex-wrap gap-1">
                          {TRAVEL_MODES.map((m) => {
                            const active = (stop.modeFromPrev || 'flight') === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => onChangeLegMode(stop.uid, m.id)}
                                title={m.label}
                                aria-label={`Switch leg to ${m.label}`}
                                className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all active:scale-95 ${
                                  active
                                    ? 'text-zinc-950 shadow-sm'
                                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]'
                                }`}
                                style={active ? { backgroundColor: routeColor } : undefined}
                              >
                                <ModeIcon mode={m.id} className="w-3.5 h-3.5" />
                              </button>
                            );
                          })}
                        </div>
                        {leg && (
                          <span className="text-[10px] font-medium text-zinc-500 tabular-nums shrink-0">
                            {formatKm(leg.totalKm)} km
                          </span>
                        )}
                      </div>

                      {/* Optional short label per leg (e.g. "Vande Bharat", "6E-204", "Overnight Volvo") */}
                      <input
                        type="text"
                        value={stop.legLabel || ''}
                        maxLength={28}
                        onChange={(e) => onChangeLegLabel(stop.uid, e.target.value)}
                        placeholder="Label (e.g. Vande Bharat, 6E-204)…"
                        className="w-full rounded-lg border border-white/[0.07] bg-zinc-950/60 px-2.5 py-1.5 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:border-white/20 focus:outline-none transition-colors"
                      />

                      {canUseRoad && (
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleRealRoad(idx - 1, stop.uid)}
                            disabled={isRoadLoading}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-all active:scale-[0.98] ${
                              stop.useRealRoad && stop.roadCoords
                                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                                : 'border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]'
                            } ${isRoadLoading ? 'opacity-70 cursor-wait' : ''}`}
                          >
                            {isRoadLoading ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Finding real road…
                              </>
                            ) : stop.useRealRoad && stop.roadCoords ? (
                              <>
                                <Check className="w-3 h-3" />
                                Real Road Route On
                              </>
                            ) : (
                              <>
                                <Navigation className="w-3 h-3" />
                                Use Real Road Route
                              </>
                            )}
                          </button>
                          {roadError && (
                            <p className="text-[10.5px] text-amber-300/90 leading-snug px-0.5">
                              {roadError}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Stop row card + micro-caption + expandable photo tray */}
                <div
                  draggable
                  onDragStart={() => handleDragStart(idx)}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDrop={() => handleDrop(idx)}
                  onDragEnd={handleDragEnd}
                  className={`rounded-xl border transition-all select-none overflow-hidden ${
                    isDragging
                      ? 'opacity-45 scale-[0.98] border-white/25 bg-zinc-800'
                      : isOver
                        ? 'border-orange-400/60 bg-orange-500/10'
                        : 'border-white/[0.08] bg-zinc-900/75 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center gap-2 px-2.5 py-2.5">
                    <div
                      className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-300 transition-colors shrink-0"
                      title="Drag to reorder"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </div>

                    <div
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold"
                      style={
                        isFirst || isLast
                          ? { backgroundColor: routeColor, color: '#09090b' }
                          : { backgroundColor: 'rgba(255,255,255,0.09)', color: '#e4e4e7' }
                      }
                    >
                      {idx + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-zinc-100 truncate">
                          {shortCityLabel(stop)}
                        </span>
                        {stop.code && (
                          <span className="text-[9.5px] font-bold tracking-wider text-zinc-500">
                            {stop.code}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={stop.caption || ''}
                        maxLength={35}
                        onChange={(e) => onChangeStopCaption(stop.uid, e.target.value)}
                        placeholder="Add short note (e.g. Best chai stop!)"
                        aria-label={`Short note for ${shortCityLabel(stop)}`}
                        className="mt-0.5 w-full bg-transparent text-[11px] text-zinc-300 placeholder:text-zinc-500 focus:outline-none focus:text-zinc-100"
                      />
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenPhotoStopId((cur) => (cur === stop.uid ? null : stop.uid))
                        }
                        className={`relative p-1.5 rounded-lg transition-colors ${
                          photos.length > 0 || photoDrawerOpen
                            ? 'text-zinc-950'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]'
                        }`}
                        style={
                          photos.length > 0 || photoDrawerOpen
                            ? {
                                backgroundColor:
                                  photos.length > 0 ? `${routeColor}30` : 'rgba(255,255,255,0.12)',
                                color: photos.length > 0 ? routeColor : '#f4f4f5',
                              }
                            : undefined
                        }
                        aria-label={`Photos for ${stop.name}`}
                        title="Add 1–3 photos"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        {photos.length > 0 && (
                          <span
                            className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[8.5px] font-extrabold text-zinc-950"
                            style={{ backgroundColor: routeColor }}
                          >
                            {photos.length}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isFirst}
                        onClick={() => onMoveStop(idx, idx - 1)}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.08] disabled:opacity-25 disabled:pointer-events-none transition-colors"
                        aria-label={`Move ${stop.name} up`}
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isLast}
                        onClick={() => onMoveStop(idx, idx + 1)}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.08] disabled:opacity-25 disabled:pointer-events-none transition-colors"
                        aria-label={`Move ${stop.name} down`}
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={stops.length <= 2}
                        onClick={() => onDeleteStop(stop.uid)}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-20 disabled:pointer-events-none transition-colors"
                        aria-label={`Remove ${stop.name}`}
                        title={stops.length <= 2 ? 'Keep at least 2 stops' : 'Remove stop'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expandable 1–3 Photo Memories Tray */}
                  {(photoDrawerOpen || photos.length > 0) && (
                    <div className="border-t border-white/[0.07] bg-zinc-950/50 px-3 py-2.5 space-y-2">
                      {photos.length > 0 && (
                        <div className="space-y-2">
                          {photos.map((photo) => (
                            <div
                              key={photo.id}
                              className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.03] p-1.5"
                            >
                              <img
                                src={photo.url}
                                alt={photo.caption || shortCityLabel(stop)}
                                className="h-10 w-10 rounded-md object-cover shrink-0"
                              />
                              <input
                                type="text"
                                value={photo.caption || ''}
                                maxLength={35}
                                onChange={(e) =>
                                  onUpdateStopPhotoCaption(stop.uid, photo.id, e.target.value)
                                }
                                placeholder="Photo caption (optional)…"
                                className="flex-1 min-w-0 bg-transparent text-[11.5px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => onRemoveStopPhoto(stop.uid, photo.id)}
                                className="p-1 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                                aria-label="Remove photo"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {photos.length < 3 ? (
                        <label className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/15 bg-white/[0.02] hover:bg-white/[0.06] py-1.5 px-2.5 text-[11px] font-semibold text-zinc-300 cursor-pointer transition-colors">
                          <ImagePlus className="w-3.5 h-3.5" style={{ color: routeColor }} />
                          <span>Add photo ({photos.length}/3) · stays on your device</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              const files = Array.from(e.target.files || []);
                              if (files.length > 0) onAddStopPhotos(stop.uid, files);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      ) : (
                        <div className="text-center text-[10.5px] text-zinc-500">
                          All 3 photo slots added for {shortCityLabel(stop)}.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {stops.length <= 2 && (
          <p className="text-[11px] text-zinc-500 mt-2.5 text-center">
            Keep at least 2 stops to animate your route.
          </p>
        )}
      </section>
    </div>
  );
}
