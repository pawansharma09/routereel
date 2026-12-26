import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Globe,
  Loader2,
  Map as MapIcon,
  Music2,
  Play,
  SlidersHorizontal,
  Square,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AUDIO_TRACKS, MAP_STYLES, ROUTE_COLORS } from '../../data/mapStyles';
import { formatSeconds } from '../../utils/format';

function StyleThumbnail({ preview, routeColor }) {
  return (
    <div
      className="relative h-12 w-full overflow-hidden rounded-lg border border-white/10"
      style={{ backgroundColor: preview.water }}
    >
      <svg viewBox="0 0 120 48" className="w-full h-full" preserveAspectRatio="none">
        <path
          d="M0 10 C18 6, 30 18, 44 12 C56 6, 66 20, 82 14 C96 8, 108 16, 120 12 L120 48 L0 48 Z"
          fill={preview.land}
        />
        <path
          d="M14 26 C26 22, 34 32, 52 28 C66 24, 78 36, 98 30 L120 26 L120 48 L0 48 L0 32 Z"
          fill={preview.accent}
          opacity="0.55"
        />
        <path
          d="M20 34 Q58 6 98 20"
          fill="none"
          stroke={routeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="20" cy="34" r="3" fill="#fff" />
        <circle cx="98" cy="20" r="3" fill={routeColor} stroke="#fff" strokeWidth="1" />
      </svg>
    </div>
  );
}

function ToggleRow({ label, hint, checked, onChange, routeColor }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold text-zinc-100">{label}</div>
        {hint && <div className="text-[11px] text-zinc-500 mt-0.5">{hint}</div>}
      </div>
      <div
        className="relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200"
        style={{ backgroundColor: checked ? routeColor : 'rgba(255,255,255,0.14)' }}
      >
        <div
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </div>
    </button>
  );
}

/**
 * Step 2 — Look & Sound:
 * Map style cards, 2D/3D Globe toggle, color swatches, trip title, badge toggles,
 * friendly Music & Audio picker, and collapsed "More Options" (Line Thickness, Camera Tilt, Start From trim).
 */
export default function LookSoundStep({
  mapStyle,
  projection,
  routeColor,
  title,
  showDistanceBadge,
  showSummaryCard,
  lineThickness,
  cameraTilt,
  audioTrackId,
  audioVolume,
  audioStartFrom,
  customAudioMeta,
  audioLoading,
  audioError,
  previewingTrackId,
  onChangeMapStyle,
  onChangeProjection,
  onChangeRouteColor,
  onChangeTitle,
  onChangeShowDistanceBadge,
  onChangeShowSummaryCard,
  onChangeLineThickness,
  onChangeCameraTilt,
  onSelectAudioTrack,
  onPreviewAudioTrack,
  onChangeAudioVolume,
  onChangeAudioStartFrom,
  onUploadCustomAudio,
  onRemoveCustomAudio,
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const fileInputRef = useRef(null);

  const maxStartFrom =
    audioTrackId === 'custom' && customAudioMeta?.durationSec
      ? Math.max(0, Math.floor(customAudioMeta.durationSec - 1))
      : 120;

  return (
    <div className="space-y-5">
      {/* Trip Title */}
      <section>
        <label
          htmlFor="trip-title-input"
          className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2"
        >
          Trip Title
        </label>
        <input
          id="trip-title-input"
          type="text"
          value={title}
          maxLength={60}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="My 2026 Travel Recap"
          className="w-full rounded-xl border border-white/10 bg-zinc-900/90 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-white/25 focus:outline-none focus:ring-2 focus:ring-white/5 transition-all"
        />
      </section>

      {/* Map style visual thumbnail cards */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          Map Style
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {MAP_STYLES.map((style) => {
            const active = mapStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => onChangeMapStyle(style.id)}
                className={`relative rounded-xl border p-1.5 text-left transition-all active:scale-[0.98] ${
                  active
                    ? 'border-white/40 bg-white/[0.08] shadow-md'
                    : 'border-white/[0.08] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]'
                }`}
              >
                <StyleThumbnail preview={style.preview} routeColor={routeColor} />
                <div className="flex items-center justify-between px-1 pt-1.5 pb-0.5">
                  <div>
                    <div className="text-xs font-semibold text-zinc-100 leading-tight">
                      {style.label}
                    </div>
                    <div className="text-[10px] text-zinc-500 leading-tight">{style.caption}</div>
                  </div>
                  {active && (
                    <span
                      className="flex h-4 w-4 items-center justify-center rounded-full text-zinc-950"
                      style={{ backgroundColor: routeColor }}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2D Map / 3D Globe toggle */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          Map View
        </h3>
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white/[0.04] p-1 border border-white/[0.08]">
          <button
            type="button"
            onClick={() => onChangeProjection('mercator')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
              projection === 'mercator'
                ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            2D Map
          </button>
          <button
            type="button"
            onClick={() => onChangeProjection('globe')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
              projection === 'globe'
                ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            3D Globe
          </button>
        </div>
      </section>

      {/* Route color swatches */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          Route Color
        </h3>
        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
          {ROUTE_COLORS.map((swatch) => {
            const active = routeColor.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => onChangeRouteColor(swatch.hex)}
                title={swatch.label}
                aria-label={swatch.label}
                className={`relative h-7 w-7 rounded-full transition-transform active:scale-90 ${
                  active
                    ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-zinc-900'
                    : 'hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.hex }}
              >
                {active && <Check className="w-3.5 h-3.5 mx-auto stroke-[3] text-zinc-950" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* On-map overlays */}
      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
          On-Screen Labels
        </h3>
        <ToggleRow
          label="Distance Badge"
          hint="Live km counter and current leg pill"
          checked={showDistanceBadge}
          onChange={onChangeShowDistanceBadge}
          routeColor={routeColor}
        />
        <ToggleRow
          label="End Summary Card"
          hint="Total km and cities card at the finish"
          checked={showSummaryCard}
          onChange={onChangeShowSummaryCard}
          routeColor={routeColor}
        />
      </section>

      {/* Simple Music & Audio Picker */}
      <section id="audio-slot" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Music & Sound
          </h3>
          {audioTrackId !== 'none' && (
            <span className="text-[10.5px] font-semibold tabular-nums text-zinc-400">
              {Math.round(audioVolume * 100)}%
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          {AUDIO_TRACKS.map((track) => {
            const selected = audioTrackId === track.id;
            const isPreviewing = previewingTrackId === track.id;
            return (
              <div
                key={track.id}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-all ${
                  selected
                    ? 'border-white/30 bg-white/[0.08]'
                    : 'border-white/[0.08] bg-white/[0.025] hover:border-white/15 hover:bg-white/[0.05]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectAudioTrack(track.id)}
                  className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={
                      selected
                        ? { backgroundColor: routeColor, color: '#09090b' }
                        : { backgroundColor: 'rgba(255,255,255,0.07)', color: '#a1a1aa' }
                    }
                  >
                    {track.id === 'none' ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Music2 className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-zinc-100 truncate">
                        {track.label}
                      </span>
                      {track.badge && (
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-400/25 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                          {track.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-zinc-500 leading-snug mt-0.5">
                      {track.subtitle}
                    </div>
                  </div>
                </button>

                {track.type === 'builtin' && (
                  <button
                    type="button"
                    onClick={() => onPreviewAudioTrack(track.id)}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all active:scale-95 ${
                      isPreviewing
                        ? 'border-white/30 bg-zinc-100 text-zinc-950'
                        : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/[0.12]'
                    }`}
                    aria-label={isPreviewing ? `Stop ${track.label} sample` : `Listen to ${track.label}`}
                    title={isPreviewing ? 'Stop sample' : 'Quick listen'}
                  >
                    {isPreviewing ? (
                      <Square className="w-2.5 h-2.5 fill-current" />
                    ) : (
                      <Play className="w-3 h-3 fill-current ml-0.5" />
                    )}
                  </button>
                )}
              </div>
            );
          })}

          {/* Custom uploaded song slot if added */}
          {customAudioMeta && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-all ${
                audioTrackId === 'custom'
                  ? 'border-white/30 bg-white/[0.08]'
                  : 'border-white/[0.08] bg-white/[0.025]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectAudioTrack('custom')}
                className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                  style={
                    audioTrackId === 'custom'
                      ? { backgroundColor: routeColor, color: '#09090b' }
                      : { backgroundColor: 'rgba(255,255,255,0.07)', color: '#a1a1aa' }
                  }
                >
                  <Music2 className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-100 truncate">
                    {customAudioMeta.name}
                  </div>
                  <div className="text-[10.5px] text-zinc-500">
                    Your song · {formatSeconds(customAudioMeta.durationSec)}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onPreviewAudioTrack('custom')}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all ${
                  previewingTrackId === 'custom'
                    ? 'border-white/30 bg-zinc-100 text-zinc-950'
                    : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/[0.12]'
                }`}
                aria-label="Listen to your uploaded song"
              >
                {previewingTrackId === 'custom' ? (
                  <Square className="w-2.5 h-2.5 fill-current" />
                ) : (
                  <Play className="w-3 h-3 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onRemoveCustomAudio}
                className="p-1 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                aria-label="Remove uploaded song"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Upload Your Own Song button */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadCustomAudio(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={audioLoading}
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.025] hover:bg-white/[0.07] px-3 py-2.5 text-xs font-semibold text-zinc-200 transition-all active:scale-[0.98] disabled:opacity-60"
          >
            {audioLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Loading your song…
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" style={{ color: routeColor }} />
                Upload Your Own Song
              </>
            )}
          </button>

          {audioError && (
            <p className="rounded-lg border border-amber-400/20 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-200 leading-snug">
              {audioError}
            </p>
          )}
        </div>

        {/* Simple Volume slider */}
        {audioTrackId !== 'none' && (
          <div
            className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 flex items-center gap-2.5"
            style={{ '--accent-color': routeColor }}
          >
            <Volume2 className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(audioVolume * 100)}
              onChange={(e) => onChangeAudioVolume(Number(e.target.value) / 100)}
              className="studio-slider"
              aria-label="Music volume"
            />
          </div>
        )}
      </section>

      {/* Collapsed More Options drawer (Line Thickness, Camera Tilt, Start From trim) */}
      <section className="border-t border-white/[0.08] pt-3">
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className="w-full flex items-center justify-between rounded-xl px-2 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/[0.05] transition-colors"
          aria-expanded={moreOpen}
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
            More Options
          </span>
          {moreOpen ? (
            <ChevronUp className="w-4 h-4 text-zinc-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-500" />
          )}
        </button>

        {moreOpen && (
          <div
            className="mt-2 space-y-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 animate-fade-up"
            style={{ '--accent-color': routeColor }}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="line-thickness" className="text-xs font-medium text-zinc-300">
                  Line Thickness
                </label>
                <span className="text-[11px] font-semibold text-zinc-400 tabular-nums">
                  {lineThickness}px
                </span>
              </div>
              <input
                id="line-thickness"
                type="range"
                min={2}
                max={8}
                step={0.5}
                value={lineThickness}
                onChange={(e) => onChangeLineThickness(Number(e.target.value))}
                className="studio-slider"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="camera-tilt" className="text-xs font-medium text-zinc-300">
                  Camera Tilt
                </label>
                <span className="text-[11px] font-semibold text-zinc-400 tabular-nums">
                  {cameraTilt === 0 ? 'Flat' : `${cameraTilt}°`}
                </span>
              </div>
              <input
                id="camera-tilt"
                type="range"
                min={0}
                max={55}
                step={1}
                value={cameraTilt}
                onChange={(e) => onChangeCameraTilt(Number(e.target.value))}
                className="studio-slider"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 mt-1">
                <span>Top-down</span>
                <span>Cinematic</span>
              </div>
            </div>

            <div className="border-t border-white/[0.07] pt-3">
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="audio-start-from" className="text-xs font-medium text-zinc-300">
                  Start From (song trim)
                </label>
                <span className="text-[11px] font-semibold text-zinc-400 tabular-nums">
                  {formatSeconds(audioStartFrom)}
                </span>
              </div>
              <input
                id="audio-start-from"
                type="range"
                min={0}
                max={maxStartFrom}
                step={1}
                value={Math.min(audioStartFrom, maxStartFrom)}
                onChange={(e) => onChangeAudioStartFrom(Number(e.target.value))}
                className="studio-slider"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Skip straight to the best part of your song.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
