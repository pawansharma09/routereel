import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Maximize2,
  Monitor,
  RectangleHorizontal,
  RectangleVertical,
  Square,
} from 'lucide-react';
import MapStage from './components/MapStage';
import StageOverlays from './components/StageOverlays';
import TimelineBar from './components/TimelineBar';
import Sidebar from './components/Sidebar';
import StopsStep from './components/steps/StopsStep';
import LookSoundStep from './components/steps/LookSoundStep';
import SaveVideoStep from './components/steps/SaveVideoStep';
import { ASPECT_PRESETS, getAspectPresetById, getMapStyleById } from './data/mapStyles';
import { cloneStarterTrip } from './data/starterTrips';
import { audioEngine } from './utils/audioEngine';
import { buildStopsFromPhotos } from './utils/photoTripBuilder';
import {
  ROAD_CAPABLE_MODES,
  buildTripLegs,
  fetchRealRoadRoute,
  sampleTimelineState,
} from './utils/routing';
import { loadStudioState, saveStudioState } from './utils/storage';
import { exportTripVideo } from './utils/videoExporter';
import { clamp } from './utils/format';

function AspectIcon({ id, className = 'w-3.5 h-3.5' }) {
  if (id === 'square') return <Square className={className} />;
  if (id === 'wide') return <RectangleHorizontal className={className} />;
  return <RectangleVertical className={className} />;
}

export default function App() {
  const initialLoad = useMemo(() => loadStudioState(), []);
  const [studio, setStudio] = useState(initialLoad.state);
  const [activeStep, setActiveStep] = useState(1);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showEditCue, setShowEditCue] = useState(true);

  // Session-only custom vehicle avatar photo (local object URL)
  const [vehicleAvatarUrl, setVehicleAvatarUrl] = useState('');
  const [photoBuildLoading, setPhotoBuildLoading] = useState(false);
  const [photoBuildNotice, setPhotoBuildNotice] = useState('');
  const objectUrlsRef = useRef(new Set());

  // Audio UI state
  const [customAudioMeta, setCustomAudioMeta] = useState(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [previewingTrackId, setPreviewingTrackId] = useState(null);

  // Video export state
  const [exportStatus, setExportStatus] = useState('idle'); // 'idle' | 'exporting' | 'done' | 'error'
  const [exportProgress, setExportProgress] = useState(0);
  const [exportResult, setExportResult] = useState(null);
  const [exportError, setExportError] = useState('');
  const exportAbortRef = useRef(null);

  // Master timeline state (0..1)
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const progressRef = useRef(0);
  const lastFrameTsRef = useRef(null);
  const rafRef = useRef(null);

  // Real road route request state (per stop uid)
  const [roadLoadingId, setRoadLoadingId] = useState(null);
  const [roadErrors, setRoadErrors] = useState({});

  // Stage sizing & refs
  const mapStageRef = useRef(null);
  const stageContainerRef = useRef(null);
  const frameWrapperRef = useRef(null);
  const [frameSize, setFrameSize] = useState({ width: 340, height: 604 });

  // Speed-scaled final duration (+ optional pause time at each stop)
  const effectiveDurationSec = useMemo(() => {
    const baseSec = studio.durationSec / Math.max(0.25, studio.playbackSpeed || 1);
    const pauseTotalSec = (studio.stopPauseSec || 0) * Math.max(0, studio.stops.length);
    return clamp(baseSec + pauseTotalSec, 2.5, 660);
  }, [studio.durationSec, studio.playbackSpeed, studio.stopPauseSec, studio.stops.length]);

  // Precompute route geometries, duration-aware intro/outro, stop pauses & passport stats
  const tripData = useMemo(
    () => buildTripLegs(studio.stops, effectiveDurationSec, studio.stopPauseSec || 0),
    [studio.stops, effectiveDurationSec, studio.stopPauseSec]
  );
  const tripState = useMemo(
    () => sampleTimelineState(tripData, progress, studio.showPhotos),
    [tripData, progress, studio.showPhotos]
  );
  const mapStyleConfig = useMemo(() => getMapStyleById(studio.mapStyle), [studio.mapStyle]);
  const aspectPreset = useMemo(() => getAspectPresetById(studio.aspect), [studio.aspect]);

  // Helper for tracking & safely revoking local object URLs
  const trackObjectUrl = useCallback((url) => {
    if (url) objectUrlsRef.current.add(url);
    return url;
  }, []);

  const revokeObjectUrl = useCallback((url) => {
    if (!url) return;
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    }
    objectUrlsRef.current.delete(url);
  }, []);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      audioEngine.stop();
      urls.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // Ignore
        }
      });
      urls.clear();
    };
  }, []);

  // Persist user trip & preferences automatically in browser storage
  useEffect(() => {
    const timer = setTimeout(() => {
      saveStudioState(studio);
    }, 300);
    return () => clearTimeout(timer);
  }, [studio]);

  // Sync audio engine settings smoothly
  useEffect(() => {
    audioEngine.setTrackId(studio.audioTrackId);
    audioEngine.setVolume(studio.audioVolume);
    audioEngine.setStartFrom(studio.audioStartFrom);
  }, [studio.audioTrackId, studio.audioVolume, studio.audioStartFrom]);

  // Keep the aspect-ratio preview stage fitted perfectly inside the viewport
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    const recalc = () => {
      const rect = el.getBoundingClientRect();
      const availW = Math.max(200, rect.width - 16);
      const availH = Math.max(200, rect.height - 12);
      const ratio = aspectPreset.ratio;

      let w = availH * ratio;
      let h = availH;
      if (w > availW) {
        w = availW;
        h = w / ratio;
      }
      setFrameSize({
        width: Math.max(180, Math.floor(w)),
        height: Math.max(180, Math.floor(h)),
      });
    };

    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspectPreset.ratio]);

  // Single master timeline animation loop (0% -> 100%)
  useEffect(() => {
    if (exportStatus === 'exporting' || !isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameTsRef.current = null;
      return;
    }

    const durationMs = Math.max(2500, effectiveDurationSec * 1000);

    const tick = (ts) => {
      if (lastFrameTsRef.current === null) {
        lastFrameTsRef.current = ts;
      }
      const deltaMs = Math.min(100, ts - lastFrameTsRef.current);
      lastFrameTsRef.current = ts;

      const next = clamp(progressRef.current + deltaMs / durationMs, 0, 1);
      progressRef.current = next;
      setProgress(next);
      mapStageRef.current?.renderAtProgress(next, { allowCamera: true });

      if (next >= 1) {
        setIsPlaying(false);
        audioEngine.stop();
        setPreviewingTrackId(null);
        lastFrameTsRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameTsRef.current = null;
    };
  }, [isPlaying, effectiveDurationSec, exportStatus]);

  // Sync audio playback when Play / Pause toggles
  const syncAudioForPlay = useCallback(
    (offsetSec) => {
      if (studio.audioTrackId === 'none' || exportStatus === 'exporting') return;
      setPreviewingTrackId(null);
      try {
        audioEngine.play(offsetSec);
      } catch {
        // Ignore silent browser restriction
      }
    },
    [studio.audioTrackId, exportStatus]
  );

  const handleTogglePlay = useCallback(() => {
    if (exportStatus === 'exporting') return;
    mapStageRef.current?.resumeCameraFollow();
    setPreviewingTrackId(null);

    if (isPlaying) {
      audioEngine.stop();
      setIsPlaying(false);
      return;
    }

    let startAt = progressRef.current;
    if (startAt >= 0.995) {
      startAt = 0;
      progressRef.current = 0;
      setProgress(0);
      mapStageRef.current?.renderAtProgress(0, { snapCamera: true, allowCamera: true });
    }
    syncAudioForPlay(startAt * effectiveDurationSec);
    setIsPlaying(true);
  }, [isPlaying, effectiveDurationSec, exportStatus, syncAudioForPlay]);

  const handleReplay = useCallback(() => {
    if (exportStatus === 'exporting') return;
    mapStageRef.current?.resumeCameraFollow();
    setPreviewingTrackId(null);
    progressRef.current = 0;
    setProgress(0);
    mapStageRef.current?.renderAtProgress(0, { snapCamera: true, allowCamera: true });
    lastFrameTsRef.current = null;
    syncAudioForPlay(0);
    setIsPlaying(true);
  }, [exportStatus, syncAudioForPlay]);

  const handleSeek = useCallback(
    (nextProgress) => {
      if (exportStatus === 'exporting') return;
      const clamped = clamp(nextProgress, 0, 1);
      mapStageRef.current?.resumeCameraFollow();
      progressRef.current = clamped;
      setProgress(clamped);
      mapStageRef.current?.renderAtProgress(clamped, { snapCamera: true, allowCamera: true });
      if (isPlaying && studio.audioTrackId !== 'none') {
        syncAudioForPlay(clamped * effectiveDurationSec);
      }
    },
    [exportStatus, isPlaying, studio.audioTrackId, effectiveDurationSec, syncAudioForPlay]
  );

  // Keyboard shortcuts: Space = Play/Pause, R = Replay
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleReplay]);

  const handleMapInteraction = useCallback(() => {
    setIsPlaying((prev) => {
      if (prev) audioEngine.stop();
      return false;
    });
  }, []);

  const handleFitRoute = useCallback(() => {
    if (exportStatus === 'exporting') return;
    audioEngine.stop();
    setIsPlaying(false);
    mapStageRef.current?.fitFullTrip();
  }, [exportStatus]);

  const handleEditCueClick = useCallback(() => {
    setShowEditCue(false);
    setActiveStep(1);
    setMobileSheetOpen(true);
  }, []);

  const handleSelectStep = useCallback((stepId) => {
    setShowEditCue(false);
    setActiveStep(stepId);
  }, []);

  // Custom vehicle avatar badge handlers
  const handleSetVehicleAvatar = useCallback(
    (file) => {
      if (!file || !file.type.startsWith('image/')) return;
      const nextUrl = trackObjectUrl(URL.createObjectURL(file));
      setVehicleAvatarUrl((prev) => {
        if (prev) revokeObjectUrl(prev);
        return nextUrl;
      });
    },
    [trackObjectUrl, revokeObjectUrl]
  );

  const handleClearVehicleAvatar = useCallback(() => {
    setVehicleAvatarUrl((prev) => {
      if (prev) revokeObjectUrl(prev);
      return '';
    });
  }, [revokeObjectUrl]);

  // Per-stop photo memories handlers (1–3 local photos per stop)
  const handleAddStopPhotos = useCallback(
    (stopUid, files) => {
      const imageFiles = files.filter((f) => f && f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;

      setStudio((prev) => ({
        ...prev,
        showPhotos: true,
        stops: prev.stops.map((s) => {
          if (s.uid !== stopUid) return s;
          const existing = s.photos || [];
          const remaining = Math.max(0, 3 - existing.length);
          if (remaining === 0) return s;
          const added = imageFiles.slice(0, remaining).map((file, i) => ({
            id: `photo-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            url: trackObjectUrl(URL.createObjectURL(file)),
            caption: '',
          }));
          return { ...s, photos: [...existing, ...added] };
        }),
      }));
    },
    [trackObjectUrl]
  );

  const handleRemoveStopPhoto = useCallback(
    (stopUid, photoId) => {
      setStudio((prev) => ({
        ...prev,
        stops: prev.stops.map((s) => {
          if (s.uid !== stopUid) return s;
          const existing = s.photos || [];
          const target = existing.find((p) => p.id === photoId);
          if (target?.url) revokeObjectUrl(target.url);
          return { ...s, photos: existing.filter((p) => p.id !== photoId) };
        }),
      }));
    },
    [revokeObjectUrl]
  );

  const handleUpdateStopPhotoCaption = useCallback((stopUid, photoId, caption) => {
    setStudio((prev) => ({
      ...prev,
      stops: prev.stops.map((s) => {
        if (s.uid !== stopUid) return s;
        return {
          ...s,
          photos: (s.photos || []).map((p) => (p.id === photoId ? { ...p, caption } : p)),
        };
      }),
    }));
  }, []);

  const handleChangeLegLabel = useCallback((stopUid, legLabel) => {
    setStudio((prev) => ({
      ...prev,
      stops: prev.stops.map((s) => (s.uid === stopUid ? { ...s, legLabel } : s)),
    }));
  }, []);

  const handleChangeStopCaption = useCallback((stopUid, caption) => {
    setStudio((prev) => ({
      ...prev,
      stops: prev.stops.map((s) => (s.uid === stopUid ? { ...s, caption } : s)),
    }));
  }, []);

  const handleBuildTripFromPhotos = useCallback(
    async (files) => {
      setPhotoBuildNotice('');
      setPhotoBuildLoading(true);
      try {
        const res = await buildStopsFromPhotos(files, trackObjectUrl);
        setPhotoBuildNotice(res.notice || '');
        if (res.stops.length >= 2) {
          setShowEditCue(false);
          setRoadErrors({});
          setStudio((prev) => {
            prev.stops.forEach((s) => (s.photos || []).forEach((p) => revokeObjectUrl(p.url)));
            return {
              ...prev,
              stops: res.stops,
              showPhotos: true,
              stopPauseSec: prev.stopPauseSec === 0 ? 1 : prev.stopPauseSec,
            };
          });
          progressRef.current = 0;
          setProgress(0);
          mapStageRef.current?.resumeCameraFollow();
          setTimeout(() => {
            mapStageRef.current?.renderAtProgress(0, { snapCamera: true, allowCamera: true });
            syncAudioForPlay(0);
            setIsPlaying(true);
          }, 80);
        } else if (res.stops.length === 1) {
          setStudio((prev) => ({
            ...prev,
            showPhotos: true,
            stops: [...prev.stops, res.stops[0]],
          }));
        }
      } catch {
        setPhotoBuildNotice(
          'We could not read those photos right now. Try selecting JPEG or HEIC photos with Location saved.'
        );
      } finally {
        setPhotoBuildLoading(false);
      }
    },
    [trackObjectUrl, revokeObjectUrl, syncAudioForPlay]
  );

  // Audio picker handlers
  const handleSelectAudioTrack = useCallback(
    (trackId) => {
      setAudioError('');
      setPreviewingTrackId(null);
      audioEngine.setTrackId(trackId);
      setStudio((prev) => ({ ...prev, audioTrackId: trackId }));
      if (trackId === 'none') {
        audioEngine.stop();
      } else if (isPlaying) {
        try {
          audioEngine.play(progressRef.current * effectiveDurationSec);
        } catch {
          // Ignore
        }
      }
    },
    [isPlaying, effectiveDurationSec]
  );

  const handlePreviewAudioTrack = useCallback(
    (trackId) => {
      setAudioError('');
      if (previewingTrackId === trackId) {
        audioEngine.stop();
        setPreviewingTrackId(null);
        return;
      }
      audioEngine.setTrackId(trackId);
      setStudio((prev) => ({ ...prev, audioTrackId: trackId }));
      setIsPlaying(false);
      try {
        audioEngine.play(0);
        setPreviewingTrackId(trackId);
      } catch (err) {
        setAudioError(err.message || 'Could not play sound right now.');
      }
    },
    [previewingTrackId]
  );

  const handleUploadCustomAudio = useCallback(
    async (file) => {
      setAudioError('');
      setAudioLoading(true);
      setPreviewingTrackId(null);
      try {
        const meta = await audioEngine.loadCustomFile(file);
        setCustomAudioMeta(meta);
        audioEngine.setTrackId('custom');
        setStudio((prev) => ({ ...prev, audioTrackId: 'custom', audioStartFrom: 0 }));
        if (isPlaying) {
          audioEngine.play(progressRef.current * effectiveDurationSec);
        }
      } catch (err) {
        setAudioError(err.message || 'We could not open this song file.');
      } finally {
        setAudioLoading(false);
      }
    },
    [isPlaying, effectiveDurationSec]
  );

  const handleRemoveCustomAudio = useCallback(() => {
    audioEngine.clearCustomFile();
    setCustomAudioMeta(null);
    setPreviewingTrackId(null);
    setStudio((prev) => ({
      ...prev,
      audioTrackId: prev.audioTrackId === 'custom' ? 'none' : prev.audioTrackId,
      audioStartFrom: 0,
    }));
  }, []);

  // Stop & leg mutation handlers
  const handleAddStop = useCallback((city) => {
    setShowEditCue(false);
    setStudio((prev) => ({
      ...prev,
      stops: [
        ...prev.stops,
        {
          uid: `stop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: city.name,
          shortName: city.shortName || city.name,
          region: city.region || '',
          country: city.country || '',
          code: city.code || '',
          lat: city.lat,
          lng: city.lng,
          modeFromPrev: 'flight',
          legLabel: '',
          caption: '',
          useRealRoad: false,
          roadCoords: null,
          photos: [],
        },
      ],
    }));
  }, []);

  const handleDeleteStop = useCallback(
    (uid) => {
      setStudio((prev) => {
        if (prev.stops.length <= 2) return prev;
        const idx = prev.stops.findIndex((s) => s.uid === uid);
        if (idx === -1) return prev;
        const removed = prev.stops[idx];
        (removed.photos || []).forEach((p) => revokeObjectUrl(p.url));

        const next = prev.stops
          .filter((s) => s.uid !== uid)
          .map((s, i, arr) =>
            i === idx && i < arr.length ? { ...s, useRealRoad: false, roadCoords: null } : s
          );
        return { ...prev, stops: next };
      });
      setRoadErrors((prev) => {
        if (!prev[uid]) return prev;
        const copy = { ...prev };
        delete copy[uid];
        return copy;
      });
    },
    [revokeObjectUrl]
  );

  const handleMoveStop = useCallback((fromIdx, toIdx) => {
    setStudio((prev) => {
      if (
        fromIdx === toIdx ||
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= prev.stops.length ||
        toIdx >= prev.stops.length
      ) {
        return prev;
      }
      const next = [...prev.stops];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return {
        ...prev,
        stops: next.map((s) => ({ ...s, useRealRoad: false, roadCoords: null })),
      };
    });
    setRoadErrors({});
  }, []);

  const handleChangeLegMode = useCallback((stopUid, mode) => {
    setStudio((prev) => ({
      ...prev,
      stops: prev.stops.map((s) =>
        s.uid === stopUid
          ? {
              ...s,
              modeFromPrev: mode,
              useRealRoad: ROAD_CAPABLE_MODES.includes(mode) ? s.useRealRoad : false,
            }
          : s
      ),
    }));
    setRoadErrors((prev) => {
      if (!prev[stopUid]) return prev;
      const copy = { ...prev };
      delete copy[stopUid];
      return copy;
    });
  }, []);

  const handleToggleRealRoad = useCallback(
    async (fromIdx, stopUid) => {
      const fromStop = studio.stops[fromIdx];
      const toStop = studio.stops.find((s) => s.uid === stopUid);
      if (!fromStop || !toStop) return;

      if (toStop.useRealRoad && toStop.roadCoords) {
        setStudio((prev) => ({
          ...prev,
          stops: prev.stops.map((s) => (s.uid === stopUid ? { ...s, useRealRoad: false } : s)),
        }));
        return;
      }

      if (toStop.roadCoords?.length >= 2) {
        setStudio((prev) => ({
          ...prev,
          stops: prev.stops.map((s) => (s.uid === stopUid ? { ...s, useRealRoad: true } : s)),
        }));
        return;
      }

      setRoadLoadingId(stopUid);
      setRoadErrors((prev) => ({ ...prev, [stopUid]: '' }));
      try {
        const result = await fetchRealRoadRoute(fromStop, toStop);
        setStudio((prev) => ({
          ...prev,
          stops: prev.stops.map((s) =>
            s.uid === stopUid ? { ...s, useRealRoad: true, roadCoords: result.coords } : s
          ),
        }));
      } catch (err) {
        setRoadErrors((prev) => ({
          ...prev,
          [stopUid]: err.message || 'Could not load road route right now.',
        }));
      } finally {
        setRoadLoadingId(null);
      }
    },
    [studio.stops]
  );

  const handleLoadStarterTrip = useCallback(
    (starterId) => {
      const trip = cloneStarterTrip(starterId);
      if (!trip) return;
      setShowEditCue(false);
      setRoadErrors({});
      setStudio((prev) => {
        prev.stops.forEach((s) => (s.photos || []).forEach((p) => revokeObjectUrl(p.url)));
        return {
          ...prev,
          title: trip.title,
          stops: trip.stops.map((s) => ({ ...s, caption: '', legLabel: '', photos: [] })),
          mapStyle: trip.mapStyle || prev.mapStyle,
          projection: trip.projection || prev.projection,
          routeColor: trip.routeColor || prev.routeColor,
        };
      });
      progressRef.current = 0;
      setProgress(0);
      mapStageRef.current?.resumeCameraFollow();
      setTimeout(() => {
        mapStageRef.current?.renderAtProgress(0, { snapCamera: true, allowCamera: true });
        syncAudioForPlay(0);
        setIsPlaying(true);
      }, 60);
    },
    [revokeObjectUrl, syncAudioForPlay]
  );

  const updateSetting = useCallback((key, value) => {
    setStudio((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Reliable watermark-free video export handler
  const handleStartExport = useCallback(async () => {
    if (exportStatus === 'exporting') return;

    setPreviewingTrackId(null);
    audioEngine.stop();
    setIsPlaying(false);
    setExportError('');
    setExportResult(null);
    setExportProgress(0);
    setExportStatus('exporting');

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const result = await exportTripVideo({
        mapStageRef,
        tripData,
        stops: studio.stops,
        title: studio.title,
        mapStyleId: studio.mapStyle,
        aspectId: studio.aspect,
        qualityId: studio.exportQuality,
        routeColor: studio.routeColor,
        effectiveDurationSec,
        showDistanceBadge: studio.showDistanceBadge,
        showSummaryCard: studio.showSummaryCard,
        showPhotos: studio.showPhotos,
        vehicleAvatarUrl,
        signal: controller.signal,
        onProgress: (p) => {
          progressRef.current = p;
          setProgress(p);
          setExportProgress(p);
        },
      });
      setExportResult(result);
      setExportProgress(1);
      setExportStatus('done');
    } catch (err) {
      if (err?.message === 'CANCELLED') {
        setExportStatus('idle');
        setExportProgress(0);
      } else {
        setExportStatus('error');
        setExportError(
          err?.message || 'Could not finish saving your video. Please try again.'
        );
      }
    } finally {
      exportAbortRef.current = null;
    }
  }, [exportStatus, tripData, studio, effectiveDurationSec, vehicleAvatarUrl]);

  const handleCancelExport = useCallback(() => {
    exportAbortRef.current?.abort();
  }, []);

  // Step content shared between desktop sidebar and mobile bottom drawer
  const stepContent = (
    <>
      {activeStep === 1 && (
        <StopsStep
          stops={studio.stops}
          tripData={tripData}
          routeColor={studio.routeColor}
          roadLoadingId={roadLoadingId}
          roadErrors={roadErrors}
          showPhotos={studio.showPhotos}
          vehicleAvatarUrl={vehicleAvatarUrl}
          photoBuildLoading={photoBuildLoading}
          photoBuildNotice={photoBuildNotice}
          onToggleShowPhotos={(v) => updateSetting('showPhotos', v)}
          onSetVehicleAvatar={handleSetVehicleAvatar}
          onClearVehicleAvatar={handleClearVehicleAvatar}
          onBuildTripFromPhotos={handleBuildTripFromPhotos}
          onAddStop={handleAddStop}
          onDeleteStop={handleDeleteStop}
          onMoveStop={handleMoveStop}
          onChangeLegMode={handleChangeLegMode}
          onChangeLegLabel={handleChangeLegLabel}
          onChangeStopCaption={handleChangeStopCaption}
          onToggleRealRoad={handleToggleRealRoad}
          onAddStopPhotos={handleAddStopPhotos}
          onRemoveStopPhoto={handleRemoveStopPhoto}
          onUpdateStopPhotoCaption={handleUpdateStopPhotoCaption}
          onLoadStarterTrip={handleLoadStarterTrip}
        />
      )}
      {activeStep === 2 && (
        <LookSoundStep
          mapStyle={studio.mapStyle}
          projection={studio.projection}
          routeColor={studio.routeColor}
          title={studio.title}
          showDistanceBadge={studio.showDistanceBadge}
          showSummaryCard={studio.showSummaryCard}
          lineThickness={studio.lineThickness}
          cameraTilt={studio.cameraTilt}
          audioTrackId={studio.audioTrackId}
          audioVolume={studio.audioVolume}
          audioStartFrom={studio.audioStartFrom}
          customAudioMeta={customAudioMeta}
          audioLoading={audioLoading}
          audioError={audioError}
          previewingTrackId={previewingTrackId}
          onChangeMapStyle={(v) => updateSetting('mapStyle', v)}
          onChangeProjection={(v) => updateSetting('projection', v)}
          onChangeRouteColor={(v) => updateSetting('routeColor', v)}
          onChangeTitle={(v) => updateSetting('title', v)}
          onChangeShowDistanceBadge={(v) => updateSetting('showDistanceBadge', v)}
          onChangeShowSummaryCard={(v) => updateSetting('showSummaryCard', v)}
          onChangeLineThickness={(v) => updateSetting('lineThickness', v)}
          onChangeCameraTilt={(v) => updateSetting('cameraTilt', v)}
          onSelectAudioTrack={handleSelectAudioTrack}
          onPreviewAudioTrack={handlePreviewAudioTrack}
          onChangeAudioVolume={(v) => updateSetting('audioVolume', v)}
          onChangeAudioStartFrom={(v) => updateSetting('audioStartFrom', v)}
          onUploadCustomAudio={handleUploadCustomAudio}
          onRemoveCustomAudio={handleRemoveCustomAudio}
        />
      )}
      {activeStep === 3 && (
        <SaveVideoStep
          durationSec={studio.durationSec}
          playbackSpeed={studio.playbackSpeed}
          stopPauseSec={studio.stopPauseSec}
          effectiveDurationSec={effectiveDurationSec}
          aspectId={studio.aspect}
          exportQuality={studio.exportQuality}
          routeColor={studio.routeColor}
          stopsCount={studio.stops.length}
          totalDistanceKm={tripData.totalDistanceKm}
          exportStatus={exportStatus}
          exportProgress={exportProgress}
          exportResult={exportResult}
          exportError={exportError}
          onChangeDuration={(v) => updateSetting('durationSec', v)}
          onChangeStopPause={(v) => updateSetting('stopPauseSec', v)}
          onChangeQuality={(v) => updateSetting('exportQuality', v)}
          onStartExport={handleStartExport}
          onCancelExport={handleCancelExport}
          onLivePreview={handleReplay}
        />
      )}
    </>
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <Sidebar
        activeStep={activeStep}
        onSelectStep={handleSelectStep}
        routeColor={studio.routeColor}
        mobileOpen={mobileSheetOpen}
        onToggleMobileOpen={() => setMobileSheetOpen((v) => !v)}
      >
        {stepContent}
      </Sidebar>

      <main className="relative flex-1 flex flex-col min-w-0 h-full studio-stage-grid overflow-hidden pb-[122px] lg:pb-0">
        <div
          className="pointer-events-none absolute inset-0 opacity-25 transition-all duration-700"
          style={{
            background: `radial-gradient(600px circle at 50% 45%, ${studio.routeColor}26, transparent 70%)`,
          }}
        />

        {/* Top Stage Bar: Shape picker + pulsing Edit cue / Fit Trip */}
        <header className="relative z-20 flex items-center justify-between gap-2 px-3 sm:px-6 pt-3 pb-2 shrink-0">
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 border border-white/15">
              <svg viewBox="0 0 28 28" className="w-4 h-4" fill="none">
                <path
                  d="M5 20C9 9 19 19 23 8"
                  stroke={studio.routeColor}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="5" cy="20" r="2.6" fill="#fff" />
                <circle cx="23" cy="8" r="2.6" fill={studio.routeColor} />
              </svg>
            </div>
            <span className="font-display text-sm font-bold tracking-tight hidden sm:inline">
              RouteReel
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-zinc-400">
            <Monitor className="w-3.5 h-3.5 text-zinc-500" />
            <span>Live Preview</span>
            <span className="text-zinc-600">·</span>
            <span className="text-[11px] text-zinc-500">Space to play · R to replay</span>
          </div>

          <div
            className="glass-pill flex items-center gap-1 rounded-full p-1"
            role="group"
            aria-label="Video shape"
          >
            {ASPECT_PRESETS.map((preset) => {
              const active = studio.aspect === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={exportStatus === 'exporting'}
                  onClick={() => updateSetting('aspect', preset.id)}
                  title={preset.hint}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95 disabled:opacity-50 ${
                    active
                      ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
                  }`}
                >
                  <AspectIcon id={preset.id} className="w-3 h-3" />
                  <span className="hidden sm:inline">{preset.label}</span>
                  <span className="sm:hidden">{preset.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            {showEditCue ? (
              <button
                type="button"
                onClick={handleEditCueClick}
                className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/50 bg-orange-500/15 px-3 py-1.5 text-[11px] font-semibold text-orange-200 hover:bg-orange-500/25 transition-all animate-pulse-cue whitespace-nowrap"
              >
                <span className="hidden sm:inline">Edit this trip</span>
                <span className="sm:hidden">Edit trip</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ) : (
              <button
                type="button"
                disabled={exportStatus === 'exporting'}
                onClick={handleFitRoute}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.1] transition-all active:scale-95 disabled:opacity-50"
                title="Zoom out to show full trip"
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">Fit Trip</span>
              </button>
            )}
          </div>
        </header>

        {/* Aspect-Ratio Framed Live Map Stage */}
        <div
          ref={stageContainerRef}
          className="relative z-10 flex-1 flex items-center justify-center min-h-0 px-2 sm:px-6"
        >
          <div
            ref={frameWrapperRef}
            id="preview-stage-frame"
            className="relative overflow-hidden rounded-[26px] border border-white/15 shadow-[0_28px_80px_rgba(0,0,0,0.72),0_0_0_1px_rgba(255,255,255,0.04)] transition-[width,height] duration-300 ease-out"
            style={{
              width: `${frameSize.width}px`,
              height: `${frameSize.height}px`,
            }}
          >
            <MapStage
              ref={mapStageRef}
              tripData={tripData}
              stops={studio.stops}
              mapStyleId={studio.mapStyle}
              projection={studio.projection}
              routeColor={studio.routeColor}
              lineThickness={studio.lineThickness}
              cameraTilt={studio.cameraTilt}
              aspectId={studio.aspect}
              progressRef={progressRef}
              isPlaying={isPlaying || exportStatus === 'exporting'}
              vehicleAvatarUrl={vehicleAvatarUrl}
              onMapInteraction={handleMapInteraction}
            />

            <StageOverlays
              title={studio.title}
              stops={studio.stops}
              tripData={tripData}
              tripState={tripState}
              showDistanceBadge={studio.showDistanceBadge}
              showSummaryCard={studio.showSummaryCard}
              routeColor={studio.routeColor}
              isLightMap={mapStyleConfig.isLight}
              aspectId={studio.aspect}
            />
          </div>
        </div>

        {/* Master Timeline Control Bar with 0.5x–3x speed selector */}
        <footer className="relative z-20 px-3 sm:px-6 pt-2.5 pb-3 sm:pb-4 shrink-0">
          <TimelineBar
            progress={progress}
            isPlaying={isPlaying}
            effectiveDurationSec={effectiveDurationSec}
            playbackSpeed={studio.playbackSpeed}
            routeColor={studio.routeColor}
            disabled={exportStatus === 'exporting'}
            onTogglePlay={handleTogglePlay}
            onReplay={handleReplay}
            onSeek={handleSeek}
            onChangeSpeed={(spd) => updateSetting('playbackSpeed', spd)}
          />
        </footer>
      </main>
    </div>
  );
}
