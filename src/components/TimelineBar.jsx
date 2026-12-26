import React from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { SPEED_OPTIONS } from '../data/mapStyles';
import { formatSeconds } from '../utils/format';

/**
 * Single master timeline control bar synced to 0%–100%,
 * with speed selector (0.5x, 1x, 1.5x, 2x, 3x) next to Play.
 */
export default function TimelineBar({
  progress,
  isPlaying,
  effectiveDurationSec,
  playbackSpeed,
  routeColor,
  disabled = false,
  onTogglePlay,
  onReplay,
  onSeek,
  onChangeSpeed,
}) {
  const pct = Math.round(progress * 100);
  const currentSec = progress * effectiveDurationSec;

  return (
    <div
      className="glass-panel rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 w-full max-w-[740px] mx-auto shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
      style={{ '--accent-color': routeColor }}
    >
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Play / Pause */}
        <button
          type="button"
          onClick={onTogglePlay}
          disabled={disabled}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-950 font-semibold transition-transform active:scale-95 hover:brightness-110 shadow-lg disabled:opacity-50"
          style={{ backgroundColor: routeColor }}
          aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
          title="Play / Pause (Space)"
        >
          {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
        </button>

        {/* Replay */}
        <button
          type="button"
          onClick={onReplay}
          disabled={disabled}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-zinc-300 border border-white/[0.08] hover:bg-white/[0.11] hover:text-white transition-all active:scale-95 disabled:opacity-50"
          aria-label="Replay from start"
          title="Replay (R)"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        {/* Clean Speed Selector next to Play (desktop) */}
        <div
          className="hidden sm:flex items-center gap-0.5 rounded-xl bg-white/[0.04] p-1 border border-white/[0.08] shrink-0"
          role="group"
          aria-label="Playback speed"
        >
          {SPEED_OPTIONS.map((spd) => {
            const active = playbackSpeed === spd;
            return (
              <button
                key={spd}
                type="button"
                disabled={disabled}
                onClick={() => onChangeSpeed(spd)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-all tabular-nums disabled:opacity-50 ${
                  active
                    ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
                }`}
              >
                {spd}x
              </button>
            );
          })}
        </div>

        {/* Master scrub slider */}
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="relative flex items-center">
            <input
              type="range"
              min={0}
              max={1000}
              disabled={disabled}
              value={Math.round(progress * 1000)}
              onChange={(e) => onSeek(Number(e.target.value) / 1000)}
              className="studio-slider disabled:opacity-50"
              aria-label="Timeline position"
              style={{
                background: `linear-gradient(to right, ${routeColor} 0%, ${routeColor} ${pct}%, rgba(255,255,255,0.14) ${pct}%, rgba(255,255,255,0.14) 100%)`,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[10.5px] font-medium text-zinc-400 tabular-nums px-0.5">
            <span>{formatSeconds(currentSec)}</span>
            <span className="text-zinc-500">{pct}%</span>
            <span>{formatSeconds(effectiveDurationSec)}</span>
          </div>
        </div>
      </div>

      {/* Compact speed pills on small screens */}
      <div className="flex sm:hidden items-center justify-between gap-1.5 mt-2 pt-2 border-t border-white/[0.07]">
        <span className="text-[10.5px] font-medium text-zinc-400">Speed</span>
        <div className="flex items-center gap-1">
          {SPEED_OPTIONS.map((spd) => {
            const active = playbackSpeed === spd;
            return (
              <button
                key={spd}
                type="button"
                disabled={disabled}
                onClick={() => onChangeSpeed(spd)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-all tabular-nums ${
                  active
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'bg-white/[0.05] text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {spd}x
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
