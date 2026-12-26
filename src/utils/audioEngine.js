/**
 * Zero-dependency Web Audio soundtrack engine:
 * - 3 original procedurally generated ambient travel tracks (no copyrighted audio)
 * - Custom song upload decoding (MP3 / WAV / M4A)
 * - Smooth sync with Play / Pause / Scrub / Volume / Start From
 * - Dedicated stream output for baking sound directly into downloaded videos
 */

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Create a soft filtered noise buffer once (used for warm vinyl hiss, brushed snares & shakers)
function createNoiseBuffer(ctx, durationSec = 2.0) {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

class TravelAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.monitorGain = null;
    this.recorderDest = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.delayWet = null;
    this.noiseBuffer = null;

    this.trackId = 'none';
    this.volume = 0.75;
    this.startFromSec = 0;
    this.customBuffer = null;
    this.customFileName = '';
    this.customDurationSec = 0;

    this.isPlaying = false;
    this.isExporting = false;
    this.synthTimer = null;
    this.nextNoteTime = 0;
    this.stepIndex = 0;
    this.customSource = null;
    this.activeNodes = new Set();
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        throw new Error('Sound playback is not supported in this browser.');
      }
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      // Subtle warm delay/echo bus for lush ambient travel feel
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.34;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.28;
      this.delayWet = this.ctx.createGain();
      this.delayWet.gain.value = 0.18;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1800;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.delayWet);
      this.delayWet.connect(this.masterGain);

      // Separate speaker monitor gain so exports bake clean audio without loud speaker jumps
      this.monitorGain = this.ctx.createGain();
      this.monitorGain.gain.value = 1;
      this.masterGain.connect(this.monitorGain);
      this.monitorGain.connect(this.ctx.destination);

      this.noiseBuffer = createNoiseBuffer(this.ctx, 2.0);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.masterGain && this.ctx && !this.isExporting) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.volume, now, 0.04);
    }
  }

  setStartFrom(sec) {
    this.startFromSec = Math.max(0, Number(sec) || 0);
  }

  setTrackId(trackId) {
    this.trackId = trackId || 'none';
    if (this.trackId === 'none') {
      this.stop();
    }
  }

  async loadCustomFile(file) {
    if (!file) return null;
    const ctx = this.ensureContext();
    let arrayBuf;
    try {
      arrayBuf = await file.arrayBuffer();
    } catch {
      throw new Error('Could not read that sound file. Please choose another MP3, WAV, or M4A.');
    }

    try {
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      this.customBuffer = decoded;
      this.customFileName = file.name || 'My Song';
      this.customDurationSec = decoded.duration || 0;
      return {
        name: this.customFileName,
        durationSec: this.customDurationSec,
      };
    } catch {
      throw new Error('We could not open this sound file. Try an MP3, WAV, or M4A file.');
    }
  }

  clearCustomFile() {
    this.stop();
    this.customBuffer = null;
    this.customFileName = '';
    this.customDurationSec = 0;
    if (this.trackId === 'custom') {
      this.trackId = 'none';
    }
  }

  trackNode(node) {
    this.activeNodes.add(node);
    node.onended = () => {
      this.activeNodes.delete(node);
    };
  }

  stopAllNodes() {
    if (this.synthTimer) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.customSource) {
      try {
        this.customSource.stop();
        this.customSource.disconnect();
      } catch {
        // Already stopped
      }
      this.customSource = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-finished nodes
      }
    });
    this.activeNodes.clear();
  }

  stop() {
    this.isPlaying = false;
    this.stopAllNodes();
  }

  // Soft warm keyboard / electric piano tone
  playTone(freq, startTime, duration, peakGain, { type = 'triangle', filterFreq = 1600, sendDelay = 0.2 } = {}) {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    if (sendDelay > 0 && this.delayNode) {
      const send = ctx.createGain();
      send.gain.value = sendDelay;
      env.connect(send);
      send.connect(this.delayNode);
    }

    this.trackNode(osc);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.06);
  }

  // Warm evolving pad chord
  playPadChord(midiNotes, startTime, duration, peakGain = 0.08, filterFreq = 950) {
    const ctx = this.ctx;
    if (!ctx) return;

    midiNotes.forEach((m, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(m), startTime);
      osc.detune.setValueAtTime((i - 1.5) * 4.5, startTime);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq * 0.6, startTime);
      filter.frequency.exponentialRampToValueAtTime(filterFreq * 1.4, startTime + duration * 0.45);
      filter.frequency.exponentialRampToValueAtTime(filterFreq * 0.65, startTime + duration);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peakGain / midiNotes.length, startTime + duration * 0.28);
      env.gain.setValueAtTime(peakGain / midiNotes.length, startTime + duration * 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);
      if (this.delayNode) {
        const send = ctx.createGain();
        send.gain.value = 0.25;
        env.connect(send);
        send.connect(this.delayNode);
      }

      this.trackNode(osc);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.12);
    });
  }

  // Soft muted kick drum
  playKick(startTime, gainVal = 0.22, punch = 110) {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(punch, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.14);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainVal, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.24);

    osc.connect(env);
    env.connect(this.masterGain);

    this.trackNode(osc);
    osc.start(startTime);
    osc.stop(startTime + 0.28);
  }

  // Crisp light shaker / brushed hi-hat
  playNoisePerc(startTime, gainVal = 0.05, hpFreq = 5200, dur = 0.07) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(hpFreq, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainVal, startTime + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    this.trackNode(src);
    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }

  scheduleLofiStep(step, t, stepSec) {
    // 82 BPM warm Fmaj7 - Dm7 - Gm7 - C9 loop (16 steps = 4 beats per bar, 4 bars = 64 steps)
    const chords = [
      [53, 57, 60, 64, 67], // Fmaj9
      [50, 53, 57, 60, 64], // Dm9
      [55, 58, 62, 65, 69], // Gm9
      [48, 55, 58, 62, 64], // C9
    ];
    const bar = Math.floor(step / 16) % 4;
    const beatStep = step % 16;

    if (beatStep === 0) {
      this.playPadChord(chords[bar], t, stepSec * 16, 0.16, 860);
      this.playTone(midiToFreq(chords[bar][0] - 12), t, stepSec * 7, 0.14, {
        type: 'sine',
        filterFreq: 320,
        sendDelay: 0,
      });
    }
    if (beatStep === 0 || beatStep === 10) {
      this.playKick(t, 0.24, 105);
    }
    if (beatStep === 4 || beatStep === 12) {
      this.playNoisePerc(t, 0.045, 2200, 0.09);
    }
    if (beatStep % 2 === 0) {
      this.playNoisePerc(t, 0.018, 6400, 0.04);
    }
    // Delicate lo-fi Rhodes melody notes
    const melody = [
      [0, 72], [6, 69], [10, 67],
      [0, 69], [6, 65], [12, 64],
      [0, 67], [6, 65], [10, 62],
      [0, 64], [4, 67], [10, 72],
    ];
    const hit = melody.find(([s], idx) => Math.floor(idx / 3) === bar && s === beatStep);
    if (hit) {
      this.playTone(midiToFreq(hit[1]), t, stepSec * 5.2, 0.075, {
        type: 'sine',
        filterFreq: 1900,
        sendDelay: 0.35,
      });
    }
  }

  scheduleCinematicStep(step, t, stepSec) {
    // 72 BPM soaring Am - F - C - G cinematic travel pad & sparkling arpeggio
    const chords = [
      [45, 52, 57, 60, 64], // Am
      [41, 48, 53, 57, 60], // F
      [48, 55, 60, 64, 67], // C
      [43, 50, 55, 59, 62], // G
    ];
    const bar = Math.floor(step / 16) % 4;
    const beatStep = step % 16;
    const chord = chords[bar];

    if (beatStep === 0) {
      this.playPadChord(chord, t, stepSec * 16.5, 0.2, 1150);
      this.playTone(midiToFreq(chord[0] - 12), t, stepSec * 15, 0.16, {
        type: 'sine',
        filterFreq: 240,
        sendDelay: 0,
      });
    }

    // Soft heartbeat pulse on downbeat & beat 3
    if (beatStep === 0 || beatStep === 8) {
      this.playKick(t, 0.16, 78);
    }

    // Sparkling sky arpeggio
    if (beatStep % 2 === 0) {
      const idx = (beatStep / 2) % chord.length;
      const note = chord[idx] + (beatStep >= 8 ? 24 : 12);
      this.playTone(midiToFreq(note), t, stepSec * 4.0, 0.052, {
        type: 'sine',
        filterFreq: 3000,
        sendDelay: 0.45,
      });
    }
  }

  scheduleUpbeatStep(step, t, stepSec) {
    // 116 BPM sunny G - D - Em - C road-trip groove
    const chords = [
      [55, 59, 62, 67], // G
      [50, 54, 57, 62], // D
      [52, 55, 59, 64], // Em
      [48, 52, 55, 60], // C
    ];
    const bass = [43, 38, 40, 36];
    const bar = Math.floor(step / 16) % 4;
    const beatStep = step % 16;
    const chord = chords[bar];

    if (beatStep === 0 || beatStep === 6 || beatStep === 12) {
      this.playTone(midiToFreq(bass[bar]), t, stepSec * 3.2, 0.14, {
        type: 'triangle',
        filterFreq: 420,
        sendDelay: 0,
      });
    }

    // Four-on-the-floor warm travel kick
    if (beatStep % 4 === 0) {
      this.playKick(t, 0.22, 128);
    }
    // Off-beat sunny shaker
    if (beatStep % 2 === 1) {
      this.playNoisePerc(t, 0.036, 5800, 0.045);
    }
    if (beatStep === 4 || beatStep === 12) {
      this.playNoisePerc(t, 0.055, 2400, 0.08);
    }

    // Bright plucked chords
    const pluckPattern = [0, 3, 6, 8, 11, 14];
    if (pluckPattern.includes(beatStep)) {
      const note = chord[beatStep % chord.length] + 12;
      this.playTone(midiToFreq(note), t, stepSec * 2.2, 0.075, {
        type: 'triangle',
        filterFreq: 2600,
        sendDelay: 0.22,
      });
    }
    if (beatStep === 0) {
      this.playPadChord(chord, t, stepSec * 15, 0.1, 1300);
    }
  }

  startBuiltinSynth(trackId, timelineOffsetSec = 0) {
    const ctx = this.ctx;
    if (!ctx) return;

    const bpm =
      trackId === 'upbeat-road-trip' ? 116 : trackId === 'cinematic-horizon' ? 72 : 82;
    const stepSec = 60 / bpm / 4; // 16th note
    const totalOffset = Math.max(0, this.startFromSec + timelineOffsetSec);
    this.stepIndex = Math.floor(totalOffset / stepSec) % 64;
    this.nextNoteTime = ctx.currentTime + 0.04;

    const scheduleAhead = 0.22;
    const tick = () => {
      if (!this.isPlaying) return;
      while (this.nextNoteTime < ctx.currentTime + scheduleAhead) {
        if (trackId === 'cinematic-horizon') {
          this.scheduleCinematicStep(this.stepIndex, this.nextNoteTime, stepSec);
        } else if (trackId === 'upbeat-road-trip') {
          this.scheduleUpbeatStep(this.stepIndex, this.nextNoteTime, stepSec);
        } else {
          this.scheduleLofiStep(this.stepIndex, this.nextNoteTime, stepSec);
        }
        this.nextNoteTime += stepSec;
        this.stepIndex = (this.stepIndex + 1) % 64;
      }
    };

    tick();
    this.synthTimer = setInterval(tick, 60);
  }

  startCustomBuffer(timelineOffsetSec = 0, durationSec = null) {
    const ctx = this.ctx;
    if (!ctx || !this.customBuffer) return;

    const bufDur = this.customBuffer.duration || 1;
    const offset = (this.startFromSec + Math.max(0, timelineOffsetSec)) % bufDur;

    const src = ctx.createBufferSource();
    src.buffer = this.customBuffer;
    src.loop = true;
    src.connect(this.masterGain);

    this.customSource = src;
    this.trackNode(src);
    src.start(ctx.currentTime + 0.02, offset);
    if (durationSec && durationSec > 0) {
      src.stop(ctx.currentTime + durationSec + 0.2);
    }
  }

  play(timelineOffsetSec = 0, { forExport = false, exportDurationSec = 15 } = {}) {
    if (this.trackId === 'none') {
      this.stop();
      return null;
    }

    const ctx = this.ensureContext();
    this.stopAllNodes();
    this.isPlaying = true;
    this.isExporting = forExport;

    // Gentle fade-in (and fade-out if exporting a fixed-length clip)
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.28);

    if (forExport && exportDurationSec > 1.5) {
      const fadeStart = now + Math.max(0.5, exportDurationSec - 1.1);
      this.masterGain.gain.setValueAtTime(this.volume, fadeStart);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + exportDurationSec);
    }

    if (this.trackId === 'custom' && this.customBuffer) {
      this.startCustomBuffer(timelineOffsetSec, forExport ? exportDurationSec : null);
    } else if (this.trackId !== 'custom') {
      this.startBuiltinSynth(this.trackId, timelineOffsetSec);
    }

    return ctx;
  }

  /**
   * Starts audio routed directly to a recorder stream for clean video baking.
   * Returns a MediaStream (with audio track) or null if "No Sound".
   */
  startExportStream(exportDurationSec) {
    if (this.trackId === 'none') return null;
    if (this.trackId === 'custom' && !this.customBuffer) return null;

    const ctx = this.ensureContext();

    // Disconnect previous recorder destination if any
    if (this.recorderDest) {
      try {
        this.masterGain.disconnect(this.recorderDest);
      } catch {
        // Ignore
      }
      this.recorderDest = null;
    }

    this.recorderDest = ctx.createMediaStreamDestination();
    this.masterGain.connect(this.recorderDest);
    // Keep speakers quiet during video creation so there are no jarring jumps
    this.monitorGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);

    this.play(0, { forExport: true, exportDurationSec });
    return this.recorderDest.stream;
  }

  endExportStream() {
    this.stop();
    this.isExporting = false;
    if (this.ctx && this.monitorGain) {
      this.monitorGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.03);
    }
    if (this.recorderDest && this.masterGain) {
      try {
        this.masterGain.disconnect(this.recorderDest);
      } catch {
        // Ignore
      }
      this.recorderDest = null;
    }
  }
}

export const audioEngine = new TravelAudioEngine();
