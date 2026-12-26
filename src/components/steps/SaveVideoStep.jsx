import React from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Film,
  Info,
  Loader2,
  PauseCircle,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DURATION_PRESETS,
  QUALITY_PRESETS,
  STOP_PAUSE_OPTIONS,
  getAspectPresetById,
  getExportDimensions,
} from '../../data/mapStyles';
import { formatDurationFriendly, formatKm } from '../../utils/format';

/**
 * Step 3 — Save Video:
 * Standard/HD toggle, Fast/Normal/Relaxed presets, custom duration slider (5s–300s),
 * Pause at each stop (0s / 1s / 2s / 3s), big Download Video CTA, progress & Cancel.
 */
export default function SaveVideoStep({
  durationSec,
  playbackSpeed,
  stopPauseSec,
  effectiveDurationSec,
  aspectId,
  exportQuality,
  routeColor,
  stopsCount,
  totalDistanceKm,
  exportStatus,
  exportProgress,
  exportResult,
  exportError,
  onChangeDuration,
  onChangeStopPause,
  onChangeQuality,
  onStartExport,
  onCancelExport,
  onLivePreview,
}) {
  const aspectPreset = getAspectPresetById(aspectId);
  const dims = getExportDimensions(aspectId, exportQuality);
  const isExporting = exportStatus === 'exporting';
  const pct = Math.round(exportProgress * 100);

  return (
    <div className="space-y-4">
      {/* Recap header card */}
      <section className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-950 shadow-sm"
              style={{ backgroundColor: routeColor }}
            >
              <Film className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-zinc-100 truncate">
                {aspectPreset.label}
              </h3>
              <p className="text-[11px] text-zinc-400 tabular-nums">
                {stopsCount} stops · {formatKm(totalDistanceKm)} km · {dims.width}×{dims.height}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isExporting}
            onClick={onLivePreview}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12] transition-all disabled:opacity-40"
            title="Watch preview from start"
            aria-label="Watch preview from start"
          >
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          </button>
        </div>
      </section>

      {/* Quality Toggle: Standard / HD */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          Quality
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {QUALITY_PRESETS.map((q) => {
            const active = exportQuality === q.id;
            const qDims = getExportDimensions(aspectId, q.id);
            return (
              <button
                key={q.id}
                type="button"
                disabled={isExporting}
                onClick={() => onChangeQuality(q.id)}
                className={`rounded-xl border px-3 py-2.5 text-left transition-all active:scale-[0.98] disabled:opacity-50 ${
                  active
                    ? 'border-white/40 bg-white/[0.09] shadow-sm'
                    : 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-zinc-100">{q.label}</span>
                  <span className="text-[10px] font-semibold text-zinc-400 tabular-nums">
                    {qDims.width}×{qDims.height}
                  </span>
                </div>
                <div className="text-[10.5px] text-zinc-500 mt-0.5">{q.note}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trip Length + Custom Slider (5s to 300s) + Pause at each stop */}
      <section
        className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5"
        style={{ '--accent-color': routeColor }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-zinc-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Trip Length
            </h3>
          </div>
          <span className="text-xs font-bold text-zinc-100 tabular-nums">
            {formatDurationFriendly(durationSec)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {DURATION_PRESETS.map((preset) => {
            const active = durationSec === preset.seconds;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isExporting}
                onClick={() => onChangeDuration(preset.seconds)}
                className={`rounded-xl border px-2 py-2 text-center transition-all active:scale-[0.97] disabled:opacity-50 ${
                  active
                    ? 'border-white/40 bg-zinc-100 text-zinc-950 font-bold shadow-sm'
                    : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 font-semibold hover:bg-white/[0.08]'
                }`}
              >
                <div className="text-xs">{preset.label}</div>
                <div className={`text-[10px] ${active ? 'text-zinc-600' : 'text-zinc-500'}`}>
                  {preset.seconds}s
                </div>
              </button>
            );
          })}
        </div>

        <div>
          <input
            type="range"
            min={5}
            max={300}
            step={1}
            disabled={isExporting}
            value={durationSec}
            onChange={(e) => onChangeDuration(Number(e.target.value))}
            className="studio-slider disabled:opacity-50"
            aria-label="Custom trip length in seconds"
          />
          <div className="flex items-center justify-between text-[10.5px] text-zinc-500 mt-1.5 tabular-nums">
            <span>5s</span>
            <span className="text-zinc-300 font-medium">
              Final video: {formatDurationFriendly(effectiveDurationSec)}
              {playbackSpeed !== 1 ? ` (${playbackSpeed}x)` : ''}
            </span>
            <span>5m</span>
          </div>
        </div>

        {/* Pause at each stop (0s / 1s / 2s / 3s) */}
        <div className="border-t border-white/[0.07] pt-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <PauseCircle className="w-3.5 h-3.5 text-zinc-400" />
              <span className="text-xs font-semibold text-zinc-200">Pause at each stop</span>
            </div>
            <span className="text-[10.5px] text-zinc-500">Time for photos</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {STOP_PAUSE_OPTIONS.map((sec) => {
              const active = stopPauseSec === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  disabled={isExporting}
                  onClick={() => onChangeStopPause(sec)}
                  className={`rounded-lg border py-1.5 text-xs font-semibold tabular-nums transition-all active:scale-95 disabled:opacity-50 ${
                    active
                      ? 'border-white/40 bg-zinc-100 text-zinc-950 font-bold'
                      : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {sec}s
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Download Video CTA & live progress panel */}
      <section id="save-video-slot" className="space-y-3">
        {!isExporting ? (
          <button
            type="button"
            onClick={onStartExport}
            className="w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 px-4 font-display text-sm font-extrabold text-zinc-950 shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all hover:brightness-110 active:scale-[0.98]"
            style={{ backgroundColor: routeColor }}
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            Download Video
          </button>
        ) : (
          <div className="rounded-2xl border border-white/15 bg-zinc-900/90 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Loader2 className="w-4 h-4 shrink-0 animate-spin" style={{ color: routeColor }} />
                <span className="text-xs font-bold text-zinc-100 truncate">
                  Creating your video…
                </span>
              </div>
              <span className="text-xs font-extrabold tabular-nums text-zinc-200">{pct}%</span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${Math.max(2, pct)}%`,
                  backgroundColor: routeColor,
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-zinc-400">
                Please keep this tab open until it finishes.
              </p>
              <button
                type="button"
                onClick={onCancelExport}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-rose-500/15 hover:text-rose-200 hover:border-rose-400/30 transition-colors shrink-0"
              >
                <X className="w-3 h-3" />
                Cancel
              </button>
            </div>
          </div>
        )}

        {exportStatus === 'done' && exportResult && (
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-200">
                Video saved! Check your Downloads folder.
              </div>
              <div className="text-[10.5px] text-emerald-200/80 truncate mt-0.5">
                {exportResult.filename} · {exportResult.sizeMb.toFixed(1)} MB
              </div>
            </div>
          </div>
        )}

        {exportStatus === 'error' && exportError && (
          <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-[11.5px] text-amber-200 leading-snug">
            {exportError}
          </div>
        )}

        <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 flex items-start gap-2">
          <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Want trending Instagram music? Choose{' '}
            <span className="text-zinc-200 font-semibold">&apos;No Sound&apos;</span> and add it in
            Reels.
          </p>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 pt-0.5">
          <Sparkles className="w-3 h-3" style={{ color: routeColor }} />
          <span>Smooth video · Zero watermarks · Saves on your device</span>
        </div>
      </section>
    </div>
  );
}
