import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, MapPin, Plus, Search, Sparkles, X } from 'lucide-react';
import { filterPopularCities } from '../data/cities';
import { searchPlaces } from '../utils/geocode';

/**
 * Reusable debounced city search with instant offline Indian & global suggestions.
 */
export default function CitySearch({ onSelectCity, routeColor }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [remoteResults, setRemoteResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const localMatches = useMemo(() => filterPopularCities(query, 8), [query]);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  // Debounced online place lookup
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setRemoteResults([]);
      setLoading(false);
      setErrorMsg('');
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setErrorMsg('');

    const timer = setTimeout(async () => {
      try {
        const results = await searchPlaces(q, controller.signal);
        setRemoteResults(results);
        setErrorMsg('');
      } catch (err) {
        if (err.name === 'AbortError') return;
        setRemoteResults([]);
        setErrorMsg(err.message || 'Could not search right now.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Merge offline matches first, then deduplicated online results
  const combinedResults = useMemo(() => {
    const seen = new Set();
    const out = [];

    for (const c of localMatches) {
      const k = `${c.shortName.toLowerCase()}-${c.lat.toFixed(1)}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ ...c, source: 'popular' });
      }
    }
    for (const c of remoteResults) {
      const k = `${c.shortName.toLowerCase()}-${c.lat.toFixed(1)}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ ...c, source: 'search' });
      }
    }
    return out.slice(0, 10);
  }, [localMatches, remoteResults]);

  const handlePick = (city) => {
    onSelectCity(city);
    setQuery('');
    setRemoteResults([]);
    setErrorMsg('');
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      <div
        className={`flex items-center gap-2 rounded-xl border bg-zinc-900/90 px-3 py-2.5 transition-all ${
          open ? 'border-white/25 ring-2 ring-white/5' : 'border-white/10 hover:border-white/20'
        }`}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 shrink-0 text-zinc-400 animate-spin" />
        ) : (
          <Search className="w-4 h-4 shrink-0 text-zinc-400" />
        )}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Add a city or airport (e.g. Kyoto, Manali)…"
          className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setRemoteResults([]);
              setErrorMsg('');
              inputRef.current?.focus();
            }}
            className="text-zinc-500 hover:text-zinc-200 transition-colors"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Results dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-2xl border border-white/15 bg-zinc-900/95 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl overflow-hidden">
          <div className="max-h-64 overflow-y-auto studio-scroll p-1.5">
            <div className="flex items-center justify-between px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500">
              <span className="flex items-center gap-1">
                {query.trim().length < 2 ? (
                  <>
                    <Sparkles className="w-3 h-3" /> Popular Places
                  </>
                ) : (
                  'Matching Places'
                )}
              </span>
              {loading && <span className="text-zinc-400 normal-case font-medium">Searching…</span>}
            </div>

            {errorMsg && (
              <div className="mx-1.5 mb-1.5 rounded-lg border border-amber-400/20 bg-amber-500/10 px-2.5 py-2 text-[11.5px] text-amber-200/90">
                {errorMsg}
              </div>
            )}

            {combinedResults.length === 0 && !loading && (
              <div className="px-3 py-5 text-center text-xs text-zinc-400">
                No matching places found. Try a different spelling.
              </div>
            )}

            {combinedResults.map((city) => (
              <button
                key={city.id}
                type="button"
                onClick={() => handlePick(city)}
                className="w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/[0.08] active:scale-[0.99] group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-300 group-hover:text-zinc-950 transition-colors"
                    style={{
                      '--hover-bg': routeColor,
                    }}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-zinc-100 truncate">{city.name}</span>
                      {city.code && (
                        <span className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[9.5px] font-bold tracking-wider text-zinc-300">
                          {city.code}
                        </span>
                      )}
                    </div>
                    {city.region && (
                      <div className="text-[11px] text-zinc-500 truncate">{city.region}</div>
                    )}
                  </div>
                </div>
                <Plus className="w-4 h-4 shrink-0 text-zinc-500 group-hover:text-white transition-colors" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
