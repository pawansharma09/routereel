import React from 'react';
import { ChevronDown, ChevronUp, Download, MapPin, Palette } from 'lucide-react';

const STEPS = [
  { id: 1, label: 'Stops', icon: MapPin },
  { id: 2, label: 'Look & Sound', icon: Palette },
  { id: 3, label: 'Save Video', icon: Download },
];

function BrandMark({ routeColor }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 border border-white/15 shadow-inner">
        <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
          <path
            d="M5 20C9 9 19 19 23 8"
            stroke={routeColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="5" cy="20" r="2.6" fill="#fff" />
          <circle cx="23" cy="8" r="2.6" fill={routeColor} />
        </svg>
      </div>
      <div>
        <div className="font-display text-sm font-extrabold tracking-tight text-zinc-50 leading-none">
          RouteReel
        </div>
        <div className="text-[10.5px] font-medium text-zinc-500 mt-0.5 leading-none">
          Travel Map Studio
        </div>
      </div>
    </div>
  );
}

/**
 * Guided 3-step sidebar for desktop (360px fixed)
 * and native-feeling responsive bottom drawer/sheet for mobile.
 */
export default function Sidebar({
  activeStep,
  onSelectStep,
  routeColor,
  mobileOpen,
  onToggleMobileOpen,
  children,
}) {
  return (
    <>
      {/* Desktop Left Studio Sidebar (360px) */}
      <aside className="hidden lg:flex w-[360px] shrink-0 flex-col border-r border-white/[0.08] bg-zinc-950/95 z-30 h-full">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07]">
          <BrandMark routeColor={routeColor} />
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-semibold text-zinc-400">
            Free · No Watermark
          </span>
        </div>

        {/* Guided 3-Step Tab Bar */}
        <nav className="grid grid-cols-3 gap-1.5 px-4 pt-3.5 pb-2" aria-label="Studio steps">
          {STEPS.map((step) => {
            const Icon = step.icon;
            const active = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onSelectStep(step.id)}
                className={`flex flex-col items-center gap-1 rounded-xl px-2 py-2.5 border transition-all active:scale-[0.97] ${
                  active
                    ? 'border-white/20 bg-white/[0.08] text-zinc-50 shadow-sm'
                    : 'border-transparent bg-white/[0.02] text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full text-[9.5px] font-extrabold"
                    style={
                      active
                        ? { backgroundColor: routeColor, color: '#09090b' }
                        : { backgroundColor: 'rgba(255,255,255,0.1)', color: '#a1a1aa' }
                    }
                  >
                    {step.id}
                  </span>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-semibold leading-tight truncate max-w-full">
                  {step.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto studio-scroll px-4 pb-6 pt-2">
          {children}
        </div>
      </aside>

      {/* Mobile Native-Style Bottom Drawer / Sheet */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 pointer-events-none flex flex-col justify-end">
        <div
          className={`pointer-events-auto rounded-t-3xl border-t border-white/15 bg-zinc-950/95 backdrop-blur-2xl shadow-[0_-18px_50px_rgba(0,0,0,0.68)] transition-all duration-300 ease-out flex flex-col ${
            mobileOpen ? 'max-h-[68vh]' : 'max-h-[118px]'
          }`}
        >
          {/* Sheet handle + header */}
          <button
            type="button"
            onClick={onToggleMobileOpen}
            className="w-full flex flex-col items-center pt-2 pb-1.5 px-4 focus:outline-none"
            aria-label={mobileOpen ? 'Collapse editor panel' : 'Expand editor panel'}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mb-2" />
            <div className="w-full flex items-center justify-between text-[11px] font-semibold text-zinc-400">
              <span>{mobileOpen ? 'Hide editor' : 'Edit trip & look'}</span>
              {mobileOpen ? (
                <ChevronDown className="w-4 h-4 text-zinc-400" />
              ) : (
                <ChevronUp className="w-4 h-4 text-zinc-400" />
              )}
            </div>
          </button>

          {/* Compact 3-Step tabs */}
          <nav
            className="grid grid-cols-3 gap-1.5 px-3 pb-2.5 pt-0.5 border-b border-white/[0.07]"
            aria-label="Studio steps"
          >
            {STEPS.map((step) => {
              const Icon = step.icon;
              const active = activeStep === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    onSelectStep(step.id);
                    if (!mobileOpen) onToggleMobileOpen();
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-1.5 border text-[11px] font-semibold transition-all ${
                    active
                      ? 'border-white/20 bg-white/[0.09] text-zinc-50'
                      : 'border-transparent bg-white/[0.02] text-zinc-400'
                  }`}
                >
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9.5px] font-extrabold"
                    style={
                      active
                        ? { backgroundColor: routeColor, color: '#09090b' }
                        : { backgroundColor: 'rgba(255,255,255,0.1)', color: '#a1a1aa' }
                    }
                  >
                    {step.id}
                  </span>
                  <span className="truncate">{step.label}</span>
                  <Icon className="w-3 h-3 hidden sm:inline shrink-0" />
                </button>
              );
            })}
          </nav>

          {/* Expandable Sheet Content */}
          {mobileOpen && (
            <div className="flex-1 overflow-y-auto studio-scroll px-3.5 pt-3 pb-safe min-h-[180px]">
              {children}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
