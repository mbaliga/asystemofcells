// Generated: Bocal's own TypeScript (pitch-engine, harmonics, notation, pitch-history, pulse-schedule, sax-data, fingering-charts), bundled as it stands in web-source/app.
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// music-math.ts
function hzToMidi(hz) {
  return 69 + 12 * Math.log2(hz / 440);
}
function midiToHz(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}
function median(values) {
  if (values.length === 0) return 0;
  const ordered = [...values].sort((left, right) => left - right);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2 === 0 ? (ordered[middle - 1] + ordered[middle]) / 2 : ordered[middle];
}
function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

// pitch-engine.ts
function frameRms(buffer) {
  let total = 0;
  for (let index = 0; index < buffer.length; index += 1) total += buffer[index] * buffer[index];
  return Math.sqrt(total / Math.max(buffer.length, 1));
}
function detectPitchYin(buffer, sampleRate, minHz = 120, maxHz = 1600, threshold = 0.13) {
  const minimumTau = Math.max(2, Math.floor(sampleRate / maxHz));
  const maximumTau = Math.min(Math.floor(sampleRate / minHz), Math.floor(buffer.length / 2));
  if (maximumTau <= minimumTau + 2) return null;
  const windowLength = buffer.length - maximumTau;
  const difference = new Float32Array(maximumTau + 1);
  const normalized = new Float32Array(maximumTau + 1);
  normalized[0] = 1;
  for (let tau = 1; tau <= maximumTau; tau += 1) {
    let sum = 0;
    for (let index = 0; index < windowLength; index += 1) {
      const delta = buffer[index] - buffer[index + tau];
      sum += delta * delta;
    }
    difference[tau] = sum;
  }
  let running = 0;
  let bestTau = -1;
  let bestValue = Number.POSITIVE_INFINITY;
  for (let tau = 1; tau <= maximumTau; tau += 1) {
    running += difference[tau];
    normalized[tau] = running > 0 ? difference[tau] * tau / running : 1;
    if (tau >= minimumTau && normalized[tau] < bestValue) {
      bestValue = normalized[tau];
      bestTau = tau;
    }
  }
  let selectedTau = -1;
  for (let tau = minimumTau; tau <= maximumTau; tau += 1) {
    if (normalized[tau] >= threshold) continue;
    while (tau + 1 <= maximumTau && normalized[tau + 1] < normalized[tau]) tau += 1;
    selectedTau = tau;
    break;
  }
  if (selectedTau < 0 && bestValue < 0.2) selectedTau = bestTau;
  if (selectedTau < 0) return null;
  const halfTau = selectedTau / 2;
  if (halfTau >= minimumTau) {
    const lower = Math.floor(halfTau);
    const upper = Math.min(maximumTau, lower + 1);
    const halfValue = lower === upper ? normalized[lower] : normalized[lower] + (normalized[upper] - normalized[lower]) * (halfTau - lower);
    if (Number.isFinite(halfValue) && halfValue <= normalized[selectedTau] * 1.05) {
      selectedTau = Math.round(halfTau);
    }
  }
  const left = normalized[Math.max(1, selectedTau - 1)];
  const center = normalized[selectedTau];
  const right = normalized[Math.min(maximumTau, selectedTau + 1)];
  const denominator = left - 2 * center + right;
  const adjustment = Math.abs(denominator) > 1e-9 ? 0.5 * (left - right) / denominator : 0;
  const refinedTau = selectedTau + clamp(adjustment, -0.5, 0.5);
  const hz = sampleRate / refinedTau;
  const confidence = clamp(1 - center, 0, 1);
  if (!Number.isFinite(hz) || hz < minHz || hz > maxHz) return null;
  return { hz, confidence };
}
var StablePitchTracker = class {
  constructor(options = {}) {
    __publicField(this, "minHz");
    __publicField(this, "maxHz");
    __publicField(this, "yinThreshold");
    __publicField(this, "minimumConfidence");
    __publicField(this, "calibrationMs");
    __publicField(this, "acquireFrames");
    __publicField(this, "switchFrames");
    __publicField(this, "holdMs");
    __publicField(this, "clearMs");
    __publicField(this, "smoothingAlpha");
    __publicField(this, "smoothingAlphaHigh");
    __publicField(this, "noiseFloor", 35e-4);
    __publicField(this, "startedAt", null);
    __publicField(this, "lockedMidi", null);
    /**
     * A manually locked target note (TonalEnergy "Target", Tunable's note
     * lock): when set, every reliable frame reports cents against this exact
     * MIDI note instead of letting YIN's nearest-neighbour rounding pick (and
     * switch) the note on its own. Survives `reset()` -- a target the player
     * chose stays chosen across a Stop/Start cycle within the same page
     * session; only `setTarget(null)` or a fresh page load clears it, per the
     * "persisted per session only" requirement.
     */
    __publicField(this, "targetMidi", null);
    __publicField(this, "pendingMidi", null);
    __publicField(this, "pendingFrames", 0);
    __publicField(this, "pendingCents", []);
    __publicField(this, "centsHistory", []);
    __publicField(this, "smoothedCents", 0);
    __publicField(this, "lastReliableAt", Number.NEGATIVE_INFINITY);
    __publicField(this, "lastConfidence", 0);
    /**
     * Whether the most recent `process()` frame carried a reliable pitch
     * candidate of its own (confident, above the gate, past calibration) --
     * as opposed to a "holding" frame that only repeats the previous lock. The
     * vocal graph reads this, with `rawHz`, to plot unsmoothed singing pitch
     * through slides; the tuner readout never needs it.
     */
    __publicField(this, "lastFrameReliable", false);
    this.minHz = options.minHz ?? 120;
    this.maxHz = options.maxHz ?? 1600;
    this.yinThreshold = options.yinThreshold ?? 0.13;
    this.minimumConfidence = options.minimumConfidence ?? 0.88;
    this.calibrationMs = options.calibrationMs ?? 320;
    this.acquireFrames = options.acquireFrames ?? 3;
    this.switchFrames = options.switchFrames ?? 3;
    this.holdMs = options.holdMs ?? 550;
    this.clearMs = options.clearMs ?? 1200;
    this.smoothingAlpha = options.smoothingAlpha ?? 0.22;
    this.smoothingAlphaHigh = options.smoothingAlphaHigh ?? 0.34;
  }
  /**
   * Updates the tunable options in place -- unlike replacing the tracker
   * with `new StablePitchTracker(options)`, this leaves `noiseFloor`,
   * `startedAt`, `lockedMidi` and `centsHistory` untouched, so switching
   * Sensitivity, Damping or the instrument's frequency range mid-session
   * doesn't drop an active lock or restart the 320ms room calibration (see
   * tuner.md finding "Changing Sensitivity or Damping mid-session rebuilds
   * the tracker").
   */
  configure(options) {
    if (options.minHz !== void 0) this.minHz = options.minHz;
    if (options.maxHz !== void 0) this.maxHz = options.maxHz;
    if (options.yinThreshold !== void 0) this.yinThreshold = options.yinThreshold;
    if (options.minimumConfidence !== void 0) this.minimumConfidence = options.minimumConfidence;
    if (options.calibrationMs !== void 0) this.calibrationMs = options.calibrationMs;
    if (options.acquireFrames !== void 0) this.acquireFrames = options.acquireFrames;
    if (options.switchFrames !== void 0) this.switchFrames = options.switchFrames;
    if (options.holdMs !== void 0) this.holdMs = options.holdMs;
    if (options.clearMs !== void 0) this.clearMs = options.clearMs;
    if (options.smoothingAlpha !== void 0) this.smoothingAlpha = options.smoothingAlpha;
    if (options.smoothingAlphaHigh !== void 0) this.smoothingAlphaHigh = options.smoothingAlphaHigh;
  }
  reset() {
    this.noiseFloor = 35e-4;
    this.startedAt = null;
    this.lockedMidi = this.targetMidi;
    this.pendingMidi = null;
    this.pendingFrames = 0;
    this.pendingCents = [];
    this.centsHistory = [];
    this.smoothedCents = 0;
    this.lastReliableAt = Number.NEGATIVE_INFINITY;
    this.lastConfidence = 0;
  }
  /**
   * Locks (or, with `null`, releases) the target note every reliable frame
   * is measured against, regardless of what YIN's nearest-neighbour
   * rounding would otherwise pick -- a 60-cent-sharp tone reads +60 against
   * the lock instead of switching notes at the halfway point. Resets the
   * smoothing history so the displayed cents don't jump from whatever the
   * previous note's smoothed value happened to be.
   */
  setTarget(midi) {
    this.targetMidi = midi;
    this.lockedMidi = midi;
    this.pendingMidi = null;
    this.pendingFrames = 0;
    this.pendingCents = [];
    this.centsHistory = [];
    this.smoothedCents = 0;
  }
  getTarget() {
    return this.targetMidi;
  }
  process(buffer, sampleRate, nowMs) {
    if (this.startedAt === null) this.startedAt = nowMs;
    this.lastFrameReliable = false;
    const rms = frameRms(buffer);
    const gate = clamp(this.noiseFloor * 3.1, 9e-3, 0.045);
    const candidate = rms >= 4e-3 ? detectPitchYin(buffer, sampleRate, this.minHz, this.maxHz, this.yinThreshold) : null;
    const reliable = Boolean(candidate && candidate.confidence >= this.minimumConfidence && rms >= gate);
    if (!reliable && (!candidate || candidate.confidence < 0.72)) {
      const boundedNoise = clamp(rms, 5e-4, 0.04);
      this.noiseFloor = this.noiseFloor * 0.94 + boundedNoise * 0.06;
    }
    if (nowMs - this.startedAt < this.calibrationMs) {
      return { state: "calibrating", hz: null, rawHz: candidate?.hz ?? null, confidence: candidate?.confidence ?? 0, rms, gate, accepted: false };
    }
    if (!reliable || !candidate) return this.unreliableReading(nowMs, rms, gate, candidate);
    this.lastFrameReliable = true;
    const rawMidi = hzToMidi(candidate.hz);
    const candidateMidi = Math.round(rawMidi);
    this.lastConfidence = candidate.confidence;
    if (this.targetMidi !== null) {
      const centsFromTarget = (rawMidi - this.targetMidi) * 100;
      this.pendingMidi = null;
      this.pendingFrames = 0;
      this.pendingCents = [];
      this.lastReliableAt = nowMs;
      this.pushCents(centsFromTarget);
      const target = median(this.centsHistory.slice(-5));
      const alpha = candidate.confidence >= 0.96 ? this.smoothingAlphaHigh : this.smoothingAlpha;
      this.smoothedCents += (target - this.smoothedCents) * alpha;
      return this.lockedReading(candidate.hz, candidate.confidence, rms, gate, true);
    }
    if (this.lockedMidi === null) {
      this.advancePending(candidateMidi, rawMidi);
      if (this.pendingFrames < this.acquireFrames || this.pendingSpread() > 42) {
        return { state: "acquiring", hz: null, rawHz: candidate.hz, confidence: candidate.confidence, rms, gate, accepted: false };
      }
      this.acquire(candidateMidi, rawMidi, nowMs);
      return this.lockedReading(candidate.hz, candidate.confidence, rms, gate, true);
    }
    const centsFromLock = (rawMidi - this.lockedMidi) * 100;
    if (Math.abs(centsFromLock) <= 65) {
      this.pendingMidi = null;
      this.pendingFrames = 0;
      this.pendingCents = [];
      this.lastReliableAt = nowMs;
      this.pushCents(centsFromLock);
      const target = median(this.centsHistory.slice(-5));
      const alpha = candidate.confidence >= 0.96 ? this.smoothingAlphaHigh : this.smoothingAlpha;
      this.smoothedCents += (target - this.smoothedCents) * alpha;
      return this.lockedReading(candidate.hz, candidate.confidence, rms, gate, true);
    }
    this.advancePending(candidateMidi, rawMidi);
    if (this.pendingFrames >= this.switchFrames && this.pendingSpread() <= 42) {
      this.acquire(candidateMidi, rawMidi, nowMs);
      return this.lockedReading(candidate.hz, candidate.confidence, rms, gate, true);
    }
    return this.lockedReading(candidate.hz, candidate.confidence, rms, gate, false, "holding");
  }
  advancePending(candidateMidi, rawMidi) {
    if (this.pendingMidi === candidateMidi) {
      this.pendingFrames += 1;
      this.pendingCents.push((rawMidi - candidateMidi) * 100);
      this.pendingCents = this.pendingCents.slice(-Math.max(this.acquireFrames, this.switchFrames));
      return;
    }
    this.pendingMidi = candidateMidi;
    this.pendingFrames = 1;
    this.pendingCents = [(rawMidi - candidateMidi) * 100];
  }
  pendingSpread() {
    if (this.pendingCents.length < 2) return 0;
    return Math.max(...this.pendingCents) - Math.min(...this.pendingCents);
  }
  acquire(candidateMidi, rawMidi, nowMs) {
    this.lockedMidi = candidateMidi;
    this.centsHistory = [(rawMidi - candidateMidi) * 100];
    this.smoothedCents = this.centsHistory[0];
    this.lastReliableAt = nowMs;
    this.pendingMidi = null;
    this.pendingFrames = 0;
    this.pendingCents = [];
  }
  pushCents(cents) {
    this.centsHistory.push(cents);
    this.centsHistory = this.centsHistory.slice(-9);
  }
  lockedReading(rawHz, confidence, rms, gate, accepted, state = "locked") {
    const hz = this.lockedMidi === null ? null : midiToHz(this.lockedMidi) * 2 ** (this.smoothedCents / 1200);
    return { state, hz, rawHz, confidence, rms, gate, accepted };
  }
  unreliableReading(nowMs, rms, gate, candidate) {
    this.pendingMidi = null;
    this.pendingFrames = 0;
    this.pendingCents = [];
    const elapsed = nowMs - this.lastReliableAt;
    if (this.lockedMidi !== null && elapsed <= this.holdMs) {
      return this.lockedReading(candidate?.hz ?? null, this.lastConfidence, rms, gate, false, "holding");
    }
    if (this.targetMidi === null && elapsed > Math.min(this.holdMs, this.clearMs)) {
      this.lockedMidi = null;
      this.centsHistory = [];
      this.smoothedCents = 0;
    }
    return { state: "silence", hz: null, rawHz: candidate?.hz ?? null, confidence: candidate?.confidence ?? 0, rms, gate, accepted: false };
  }
};
var SENSITIVITY_PRESETS = {
  wide: { acquireFrames: 2, switchFrames: 2, minimumConfidence: 0.8 },
  medium: { acquireFrames: 3, switchFrames: 3, minimumConfidence: 0.88 },
  fine: { acquireFrames: 4, switchFrames: 4, minimumConfidence: 0.92 },
  "ultra-fine": { acquireFrames: 6, switchFrames: 6, minimumConfidence: 0.96 }
};
var DAMPING_PRESETS = {
  slow: { holdMs: 900, smoothingAlpha: 0.14, smoothingAlphaHigh: 0.22 },
  normal: { holdMs: 550, smoothingAlpha: 0.22, smoothingAlphaHigh: 0.34 },
  fast: { holdMs: 300, smoothingAlpha: 0.34, smoothingAlphaHigh: 0.5 }
};

// harmonics.ts
function findHarmonicPeaks(spectrum, binHz, f0Hz, harmonicCount, nyquistLimitHz) {
  const results = [];
  for (let n = 1; n <= harmonicCount; n += 1) {
    const targetHz = f0Hz * n;
    if (targetHz > nyquistLimitHz || binHz <= 0) {
      results.push(null);
      continue;
    }
    const loBin = Math.max(1, Math.min(spectrum.length - 3, Math.floor(targetHz * 0.97 / binHz)));
    const hiBin = Math.max(loBin, Math.min(spectrum.length - 2, Math.ceil(targetHz * 1.03 / binHz)));
    let peakBin = loBin;
    let peakValue = spectrum[loBin];
    for (let bin = loBin; bin <= hiBin; bin += 1) {
      if (spectrum[bin] > peakValue) {
        peakValue = spectrum[bin];
        peakBin = bin;
      }
    }
    const left = spectrum[peakBin - 1];
    const center = spectrum[peakBin];
    const right = spectrum[peakBin + 1];
    const denominator = left - 2 * center + right;
    const subBin = Math.abs(denominator) > 1e-9 ? Math.max(-0.5, Math.min(0.5, 0.5 * (left - right) / denominator)) : 0;
    const measuredHz = (peakBin + subBin) * binHz;
    results.push({ n, targetHz, measuredHz, cents: 1200 * Math.log2(measuredHz / targetHz), level: peakValue });
  }
  return results;
}
function advanceHarmonicSmoothing(previous, peaks, alpha = 0.3) {
  return peaks.map((peak, index) => {
    if (!peak) return null;
    const prior = previous[index];
    return prior ? {
      levelDb: prior.levelDb + (peak.level - prior.levelDb) * alpha,
      cents: prior.cents + (peak.cents - prior.cents) * alpha
    } : { levelDb: peak.level, cents: peak.cents };
  });
}

// notation.ts
var SPELLINGS = [
  { letter: 0, accidental: 0 },
  // C
  { letter: 0, accidental: 1 },
  // C sharp
  { letter: 1, accidental: 0 },
  // D
  { letter: 2, accidental: -1 },
  // E flat
  { letter: 2, accidental: 0 },
  // E
  { letter: 3, accidental: 0 },
  // F
  { letter: 3, accidental: 1 },
  // F sharp
  { letter: 4, accidental: 0 },
  // G
  { letter: 5, accidental: -1 },
  // A flat
  { letter: 5, accidental: 0 },
  // A
  { letter: 6, accidental: -1 },
  // B flat
  { letter: 6, accidental: 0 }
  // B
];
function spellingFor(midi) {
  return SPELLINGS[(midi % 12 + 12) % 12];
}
var WESTERN = ["C", "C\u266F", "D", "E\u266D", "E", "F", "F\u266F", "G", "A\u266D", "A", "B\u266D", "B"];
var SOLFEGE = ["Do", "Do\u266F", "Re", "Mi\u266D", "Mi", "Fa", "Fa\u266F", "Sol", "La\u266D", "La", "Si\u266D", "Si"];
var SARGAM = ["Sa", "re", "Re", "ga", "Ga", "Ma", "ma", "Pa", "dha", "Dha", "ni", "Ni"];
function noteName(midi, system, tonic = 0) {
  const pc = (midi % 12 + 12) % 12;
  switch (system) {
    case "solfege":
      return SOLFEGE[pc];
    case "sargam":
      return SARGAM[((pc - tonic) % 12 + 12) % 12];
    case "western":
    case "staff":
    default:
      return WESTERN[pc];
  }
}
function octaveOf(midi) {
  return Math.floor(midi / 12) - 1;
}
function octaveLabel(midi, system, tonic = 0) {
  if (system !== "sargam") return String(octaveOf(midi));
  return String(Math.floor((midi - tonic) / 12) - 1);
}
function fullNoteLabel(midi, system, tonic = 0) {
  return `${noteName(midi, system, tonic)}${octaveLabel(midi, system, tonic)}`;
}
var TONIC_CHOICES = WESTERN.map((name, pc) => ({ pc, name }));

// pitch-history.ts
var PitchHistoryBuffer = class {
  constructor(capacity) {
    __publicField(this, "capacity");
    __publicField(this, "samples", []);
    this.capacity = Math.max(1, Math.floor(capacity));
  }
  push(sample) {
    this.samples.push(sample);
    if (this.samples.length > this.capacity) {
      this.samples.splice(0, this.samples.length - this.capacity);
    }
  }
  clear() {
    this.samples = [];
  }
  /** A fresh, ordered copy -- safe for a caller to keep or mutate. */
  toArray() {
    return this.samples.slice();
  }
  get length() {
    return this.samples.length;
  }
  /** Time of the oldest / newest sample held, or null when empty. */
  get oldestMs() {
    return this.samples.length ? this.samples[0].tMs : null;
  }
  get latestMs() {
    return this.samples.length ? this.samples[this.samples.length - 1].tMs : null;
  }
  /**
   * The samples with `fromMs <= tMs <= toMs`, oldest first. Samples arrive in
   * time order, so both ends are found by binary search and only the slice
   * is copied -- the vocal graph calls this every frame over a buffer that
   * can hold two minutes of readings.
   */
  between(fromMs, toMs) {
    const items = this.samples;
    let low = 0;
    let high = items.length;
    while (low < high) {
      const mid = low + high >> 1;
      if (items[mid].tMs < fromMs) low = mid + 1;
      else high = mid;
    }
    const start = low;
    high = items.length;
    while (low < high) {
      const mid = low + high >> 1;
      if (items[mid].tMs <= toMs) low = mid + 1;
      else high = mid;
    }
    return items.slice(start, low);
  }
  getCapacity() {
    return this.capacity;
  }
};

// pulse-schedule.ts
function defaultAccentPattern(beatsPerBar) {
  return Array.from({ length: Math.max(1, beatsPerBar) }, (_, index) => index === 0 ? "accent" : "normal");
}
function seededUnit(seed, index) {
  let h = (Math.imul(seed | 0, 668265261) ^ Math.imul(index | 0, 2246822507)) >>> 0;
  h = (h ^ h >>> 15) >>> 0;
  h = Math.imul(h, 739982445) >>> 0;
  h = (h ^ h >>> 12) >>> 0;
  h = Math.imul(h, 695872825) >>> 0;
  h = (h ^ h >>> 15) >>> 0;
  return h / 4294967296;
}
function bpmForBar(segment, barInSegment) {
  if (segment.rampToBpm === void 0 || segment.bars === void 0) return segment.bpm;
  const rampBar = barInSegment - segment.countInBars;
  if (rampBar < 0) return segment.bpm;
  const rampBars = Math.max(1, segment.bars - segment.countInBars);
  const span = Math.max(1, rampBars - 1);
  const progress = Math.min(1, rampBar / span);
  return segment.bpm + (segment.rampToBpm - segment.bpm) * progress;
}
function* segmentTimeline(plan) {
  if (plan.segments.length === 0) throw new Error("PulsePlan needs at least one segment");
  for (; ; ) {
    for (let index = 0; index < plan.segments.length; index += 1) {
      yield { segment: plan.segments[index], segmentIndex: index };
    }
    if (plan.loop) continue;
    const lastIndex = plan.segments.length - 1;
    const last = plan.segments[lastIndex];
    const held = {
      ...last,
      bars: void 0,
      bpm: bpmForBar(last, Math.max(0, (last.bars ?? 1) - 1)),
      rampToBpm: void 0
    };
    for (; ; ) yield { segment: held, segmentIndex: lastIndex };
  }
}
function* schedulePulse(plan, startTime) {
  let when = startTime;
  let index = 0;
  let bar = 0;
  let playedBeatIndex = 0;
  for (const { segment, segmentIndex } of segmentTimeline(plan)) {
    if (!(segment.beatsPerBar > 0) || !(segment.subdivision > 0) || !(segment.bpm > 0)) {
      throw new Error(`PulseSegment has an invalid beatsPerBar/subdivision/bpm: ${JSON.stringify({ beatsPerBar: segment.beatsPerBar, subdivision: segment.subdivision, bpm: segment.bpm })}`);
    }
    const totalBars = segment.bars ?? Infinity;
    const pattern = segment.accentPattern.length > 0 ? segment.accentPattern : defaultAccentPattern(segment.beatsPerBar);
    for (let barInSegment = 0; barInSegment < totalBars; barInSegment += 1) {
      const bpmNow = bpmForBar(segment, barInSegment);
      const beatSeconds = 60 / bpmNow;
      const secondsPerTick = beatSeconds / segment.subdivision;
      const countIn = barInSegment < segment.countInBars;
      const mutedBar = segment.muteEveryBars > 0 && !countIn && (barInSegment - segment.countInBars + 1) % segment.muteEveryBars === 0;
      const gapPlayBars = segment.gapPlayBars ?? 0;
      const gapRestBars = segment.gapRestBars ?? 0;
      const gapCycleLength = gapPlayBars > 0 && gapRestBars > 0 ? gapPlayBars + gapRestBars : 0;
      const gapResting = gapCycleLength > 0 && !countIn && (barInSegment - segment.countInBars) % gapCycleLength >= gapPlayBars;
      const dropProbability = segment.dropProbability ?? 0;
      for (let beat = 0; beat < segment.beatsPerBar; beat += 1) {
        const mark = pattern[beat % pattern.length];
        const dropped = !countIn && dropProbability > 0 && seededUnit(segment.dropSeed ?? 0, playedBeatIndex) < dropProbability;
        if (!countIn) playedBeatIndex += 1;
        for (let subTick = 0; subTick < segment.subdivision; subTick += 1) {
          yield {
            index,
            when,
            segmentIndex,
            bar,
            barInSegment,
            beat,
            subTick,
            accent: subTick === 0 && mark === "accent",
            silent: mark === "silent" || mutedBar || gapResting || dropped,
            countIn,
            mutedBar,
            gapResting,
            dropped,
            bpmNow,
            beatsPerBar: segment.beatsPerBar,
            subdivision: segment.subdivision,
            voice: segment.voice,
            label: segment.label
          };
          const ratio = segment.swingRatio;
          if (segment.subdivision === 2 && ratio !== void 0 && ratio !== 0.5) {
            const clamped = Math.min(0.75, Math.max(0.5, ratio));
            when += subTick === 0 ? beatSeconds * clamped : beatSeconds * (1 - clamped);
          } else {
            when += secondsPerTick;
          }
          index += 1;
        }
      }
      bar += 1;
    }
  }
}

// sax-data.ts
var SAX_KEYS = [
  { id: "octave", short: "Oct", name: "Octave lever", hand: "Left", finger: "Thumb", position: [-0.16, 1.82, -0.43], side: "back" },
  /**
   * The baritone's low A key -- a second left-thumb lever, below the thumb
   * rest, that only baritone saxophones have (see the `bari-sax`-scoped a3
   * fingering below). Bocal's 3D model is an alto, which has no such key, so
   * this position is an approximate placement for the 2D chart only; the sax
   * lab must filter it out of the 3D marker set (SaxophoneLab.tsx does).
   */
  { id: "lowA", short: "A", name: "Low A key (baritone only)", hand: "Left", finger: "Thumb", position: [-0.16, 1.6, -0.43], side: "back" },
  { id: "frontF", short: "F\u2191", name: "Front F touch", hand: "Left", finger: "Index", position: [-0.27, 2.4, 0.4], side: "left" },
  { id: "lh1", short: "1", name: "B pearl", hand: "Left", finger: "Index", position: [-0.19, 2.08, 0.45] },
  { id: "bis", short: "Bis", name: "Bis B\u266D pearl", hand: "Left", finger: "Index edge", position: [0.15, 1.82, 0.46], side: "right" },
  { id: "lh2", short: "2", name: "A pearl", hand: "Left", finger: "Middle", position: [-0.18, 1.47, 0.47] },
  { id: "lh3", short: "3", name: "G pearl", hand: "Left", finger: "Ring", position: [-0.16, 0.84, 0.48] },
  { id: "palmD", short: "D", name: "High D palm touch", hand: "Left", finger: "Palm", position: [-0.48, 2.18, 0.07], side: "left" },
  { id: "palmEb", short: "E\u266D", name: "High E\u266D palm touch", hand: "Left", finger: "Palm", position: [-0.53, 1.68, 0.06], side: "left" },
  { id: "palmF", short: "F", name: "High F palm touch", hand: "Left", finger: "Palm", position: [-0.54, 1.18, 0.05], side: "left" },
  { id: "gsharp", short: "G\u266F", name: "G\u266F touch", hand: "Left", finger: "Pinky", position: [-0.56, 0.42, 0.24], side: "left" },
  { id: "lowCsharp", short: "C\u266F", name: "Low C\u266F roller", hand: "Left", finger: "Pinky", position: [-0.64, 0.12, 0.2], side: "left" },
  { id: "lowB", short: "B", name: "Low B roller", hand: "Left", finger: "Pinky", position: [-0.66, -0.2, 0.17], side: "left" },
  { id: "lowBb", short: "B\u266D", name: "Low B\u266D touch", hand: "Left", finger: "Pinky", position: [-0.61, -0.52, 0.13], side: "left" },
  { id: "rh1", short: "1", name: "F pearl", hand: "Right", finger: "Index", position: [0.2, 0.18, 0.48] },
  { id: "rh2", short: "2", name: "E pearl", hand: "Right", finger: "Middle", position: [0.2, -0.46, 0.49] },
  { id: "rh3", short: "3", name: "D pearl", hand: "Right", finger: "Ring", position: [0.2, -1.09, 0.5] },
  { id: "sideC", short: "C", name: "Side C touch", hand: "Right", finger: "Index side", position: [0.57, 0.48, 0.2], side: "right" },
  { id: "sideBb", short: "B\u266D", name: "Side B\u266D touch", hand: "Right", finger: "Index side", position: [0.59, 0.04, 0.18], side: "right" },
  { id: "highFsharp", short: "F\u266F\u2191", name: "High F\u266F touch", hand: "Right", finger: "Middle-side reach", position: [0.61, -0.66, 0.15], side: "right" },
  { id: "altFsharp", short: "F\u266F", name: "Alternate / fork F\u266F touch", hand: "Right", finger: "Ring-side reach", position: [0.57, -1.29, 0.16], side: "right" },
  { id: "sideE", short: "E\u2191", name: "High E side touch", hand: "Right", finger: "Index side", position: [0.54, 0.91, 0.16], side: "right" },
  { id: "lowC", short: "C", name: "Low C roller", hand: "Right", finger: "Pinky", position: [0.57, -1.42, 0.23], side: "right" },
  { id: "lowEb", short: "E\u266D", name: "Low E\u266D roller", hand: "Right", finger: "Pinky", position: [0.6, -1.74, 0.18], side: "right" }
];
var baseSix = ["lh1", "lh2", "lh3", "rh1", "rh2", "rh3"];
var oct = (keys6) => ["octave", ...keys6];
var SAXOPHONE_FINGERINGS = [
  {
    id: "a3",
    note: "A",
    octave: 3,
    midi: 57,
    keys: [...baseSix, "lowC", "lowA"],
    level: "Low",
    instrument: ["bari-sax"],
    hint: "Finger low C (all six main keys plus the right-pinky low C key), then press the left-thumb low A key below the thumb rest."
  },
  { id: "bb3", note: "B\u266D", octave: 3, midi: 58, keys: [...baseSix, "lowBb"], level: "Low", hint: "All six main fingers, then roll the left pinky to low B\u266D." },
  { id: "b3", note: "B", octave: 3, midi: 59, keys: [...baseSix, "lowB"], level: "Low", hint: "All six main fingers with the left-pinky low B key." },
  {
    id: "c4",
    note: "C",
    octave: 4,
    midi: 60,
    keys: [...baseSix, "lowC"],
    level: "Low",
    hint: "All six main fingers with the right-pinky low C key.",
    trills: [{
      from: "c4",
      to: "d4",
      keys: ["lowC"],
      hint: "Keep all six main pearls down and trill by tapping the right-pinky low C key on and off.",
      review: "unverified"
    }]
  },
  { id: "cs4", note: "C\u266F", octave: 4, midi: 61, keys: [...baseSix, "lowCsharp"], level: "Low", hint: "All six main fingers with the left-pinky low C\u266F key." },
  { id: "d4", note: "D", octave: 4, midi: 62, keys: baseSix, level: "Low", hint: "Close the six main pearl keys. Keep both pinkies relaxed." },
  { id: "eb4", note: "E\u266D", octave: 4, midi: 63, keys: [...baseSix, "lowEb"], level: "Low", hint: "Six main keys plus the right-pinky E\u266D key." },
  { id: "e4", note: "E", octave: 4, midi: 64, keys: ["lh1", "lh2", "lh3", "rh1", "rh2"], level: "Middle", hint: "Lift the right ring finger; keep the other five main keys closed." },
  {
    id: "f4",
    note: "F",
    octave: 4,
    midi: 65,
    keys: ["lh1", "lh2", "lh3", "rh1"],
    level: "Middle",
    hint: "Left hand down, plus the right index finger.",
    trills: [{
      from: "f4",
      to: "g4",
      keys: ["rh1"],
      hint: "Keep the left-hand stack (B, A, G) down and trill by lifting and dropping the right index F pearl.",
      review: "unverified"
    }]
  },
  {
    id: "fs4",
    note: "F\u266F",
    octave: 4,
    midi: 66,
    keys: ["lh1", "lh2", "lh3", "rh2"],
    level: "Middle",
    primaryLabel: "Regular F\u266F",
    hint: "Left hand down, plus the right middle finger.",
    alternates: [{
      id: "fork-fs4",
      label: "Alternate / fork F\u266F",
      keys: ["lh1", "lh2", "lh3", "rh1", "altFsharp"],
      hint: "Keep the left-hand stack and right-index F pearl down, then add the separate alternate F\u266F touch.",
      useWhen: "Useful for F\u2013F\u266F trills and some chromatic passages; check pitch and feel on your own instrument."
    }]
  },
  { id: "g4", note: "G", octave: 4, midi: 67, keys: ["lh1", "lh2", "lh3"], level: "Middle", hint: "Only the three left-hand main keys." },
  { id: "gs4", note: "A\u266D", octave: 4, midi: 68, keys: ["lh1", "lh2", "lh3", "gsharp"], level: "Middle", hint: "Finger G and add the left-pinky G\u266F key." },
  { id: "a4", note: "A", octave: 4, midi: 69, keys: ["lh1", "lh2"], level: "Middle", hint: "Left index and middle fingers. Keep the ring finger hovering close." },
  {
    id: "bb4",
    note: "B\u266D",
    octave: 4,
    midi: 70,
    keys: ["lh1", "bis"],
    level: "Middle",
    primaryLabel: "Bis B\u266D",
    hint: "Use the left index to cover B and the small bis key together.",
    alternates: [
      {
        id: "side-bb4",
        label: "Side B\u266D",
        keys: ["lh1", "sideBb"],
        hint: "Hold the B pearl with the left index and open the side B\u266D vent with the right index side.",
        useWhen: "Often cleaner beside B natural or in B\u2013B\u266D trills; bis is usually the default for scale passages."
      },
      {
        id: "long-bb4",
        label: "Long B\u266D (1+1)",
        keys: ["lh1", "rh1"],
        hint: "Hold the B pearl with the left index and add the right index F pearl instead of bis or side.",
        useWhen: "Published as a third option, sometimes used approaching from low F or in specific chromatic runs; bis is still the usual default.",
        review: "unverified"
      }
    ]
  },
  {
    id: "b4",
    note: "B",
    octave: 4,
    midi: 71,
    keys: ["lh1"],
    level: "Middle",
    hint: "Left index finger only.",
    trills: [{
      from: "b4",
      to: "c5",
      keys: ["sideC"],
      hint: "Hold the B fingering with the left index down and trill by tapping the side C key with the right index side.",
      review: "unverified"
    }]
  },
  {
    id: "c5",
    note: "C",
    octave: 5,
    midi: 72,
    keys: ["lh2"],
    level: "Middle",
    primaryLabel: "Regular C",
    hint: "Left middle finger only; the index finger floats above B.",
    alternates: [{
      id: "side-c5",
      label: "Side C",
      keys: ["lh1", "sideC"],
      hint: "Hold B with the left index and open the side C vent with the right index side.",
      useWhen: "Useful for B\u2013C trills and for matching colour or intonation in slower passages."
    }]
  },
  { id: "cs5", note: "C\u266F", octave: 5, midi: 73, keys: [], level: "Middle", hint: "Open fingering. Keep every finger curved and close to its key." },
  { id: "d5", note: "D", octave: 5, midi: 74, keys: oct(baseSix), level: "Upper", hint: "Six main fingers plus the left-thumb octave key." },
  { id: "eb5", note: "E\u266D", octave: 5, midi: 75, keys: oct([...baseSix, "lowEb"]), level: "Upper", hint: "Upper D fingering plus the right-pinky E\u266D key." },
  { id: "e5", note: "E", octave: 5, midi: 76, keys: oct(["lh1", "lh2", "lh3", "rh1", "rh2"]), level: "Upper", hint: "Octave key with the five main fingers used for middle E." },
  { id: "f5", note: "F", octave: 5, midi: 77, keys: oct(["lh1", "lh2", "lh3", "rh1"]), level: "Upper", hint: "Octave key, left hand down, right index." },
  {
    id: "fs5",
    note: "F\u266F",
    octave: 5,
    midi: 78,
    keys: oct(["lh1", "lh2", "lh3", "rh2"]),
    level: "Upper",
    primaryLabel: "Regular F\u266F",
    hint: "Octave key, left hand down, right middle.",
    alternates: [{
      id: "fork-fs5",
      label: "Alternate / fork F\u266F",
      keys: oct(["lh1", "lh2", "lh3", "rh1", "altFsharp"]),
      hint: "Keep the octave, left-hand stack and right-index F pearl down, then add the alternate F\u266F touch.",
      useWhen: "Useful for F\u2013F\u266F trills and selected chromatic connections."
    }]
  },
  { id: "g5", note: "G", octave: 5, midi: 79, keys: oct(["lh1", "lh2", "lh3"]), level: "Upper", hint: "Octave key plus the three left-hand main keys." },
  { id: "gs5", note: "A\u266D", octave: 5, midi: 80, keys: oct(["lh1", "lh2", "lh3", "gsharp"]), level: "Upper", hint: "Upper G with the left-pinky G\u266F key." },
  { id: "a5", note: "A", octave: 5, midi: 81, keys: oct(["lh1", "lh2"]), level: "Upper", hint: "Octave key with left index and middle fingers." },
  {
    id: "bb5",
    note: "B\u266D",
    octave: 5,
    midi: 82,
    keys: oct(["lh1", "bis"]),
    level: "Upper",
    primaryLabel: "Bis B\u266D",
    hint: "Octave key with the B and bis keys under the left index.",
    alternates: [
      {
        id: "side-bb5",
        label: "Side B\u266D",
        keys: oct(["lh1", "sideBb"]),
        hint: "Add the octave lever to the B-plus-side-B\u266D fingering.",
        useWhen: "Often cleaner beside upper B natural or for a B\u2013B\u266D trill."
      },
      {
        id: "long-bb5",
        label: "Long B\u266D (1+1)",
        keys: oct(["lh1", "rh1"]),
        hint: "Add the octave lever to the B-plus-right-index (long B\u266D) fingering.",
        useWhen: "Published as a third option; bis is still the usual default for scale passages.",
        review: "unverified"
      }
    ]
  },
  { id: "b5", note: "B", octave: 5, midi: 83, keys: oct(["lh1"]), level: "Upper", hint: "Octave key and left index finger." },
  {
    id: "c6",
    note: "C",
    octave: 6,
    midi: 84,
    keys: oct(["lh2"]),
    level: "Upper",
    primaryLabel: "Regular C",
    hint: "Octave key and left middle finger.",
    alternates: [{
      id: "side-c6",
      label: "Side C",
      keys: oct(["lh1", "sideC"]),
      hint: "Hold the octave and B controls, then open the side C vent.",
      useWhen: "Useful for B\u2013C trills and selected colour or intonation choices."
    }]
  },
  { id: "cs6", note: "C\u266F", octave: 6, midi: 85, keys: ["octave"], level: "Upper", hint: "Octave key only; keep the main stack open and relaxed." },
  { id: "d6", note: "D", octave: 6, midi: 86, keys: ["octave", "palmD"], level: "Upper", hint: "Octave key plus the first left-hand palm key." },
  { id: "eb6", note: "E\u266D", octave: 6, midi: 87, keys: ["octave", "palmD", "palmEb"], level: "Upper", hint: "Octave key plus the first two left-hand palm keys." },
  {
    id: "e6",
    note: "E",
    octave: 6,
    midi: 88,
    keys: ["octave", "palmD", "palmEb", "sideE"],
    level: "Upper",
    primaryLabel: "Palm E",
    hint: "Octave and D/E\u266D palm keys, then add the upper right-hand side key.",
    alternates: [{
      id: "front-e6",
      label: "Front E",
      keys: ["octave", "frontF", "lh2", "lh3"],
      hint: "Press octave, front F, A and G touch-pieces. The front-F linkage supplies the B-pad state without a fingertip on the B pearl.",
      useWhen: "A useful bridge from A or C into the upper register and toward altissimo; voicing and intonation need practice."
    }]
  },
  {
    id: "f6",
    note: "F",
    octave: 6,
    midi: 89,
    keys: ["octave", "palmD", "palmEb", "palmF", "sideE"],
    level: "Upper",
    primaryLabel: "Palm F",
    hint: "Octave, all three left-hand palm keys and the upper right-hand E side touch.",
    alternates: [{
      id: "front-f6",
      label: "Front F",
      keys: ["octave", "frontF", "lh2"],
      hint: "Press octave, front F and the A pearl. The front-F linkage closes the required B pad automatically.",
      useWhen: "Useful for leaps and as a bridge to front-fingering altissimo; expect a different colour from palm F."
    }]
  },
  {
    id: "fs6",
    note: "F\u266F",
    octave: 6,
    midi: 90,
    keys: ["octave", "frontF", "lh2", "highFsharp"],
    level: "Upper",
    primaryLabel: "Front F + high F\u266F",
    hint: "Build front F with the A pearl, then add the separate keyed high-F\u266F touch.",
    alternates: [{
      id: "palm-fs6",
      label: "Palm route",
      keys: ["octave", "palmD", "palmEb", "palmF", "sideE", "highFsharp"],
      hint: "Use the complete palm-F fingering, including the upper E side touch, and add the keyed high-F\u266F touch.",
      useWhen: "Useful when approaching from palm D, E\u266D, E or F; compare response and pitch with the front route."
    }]
  },
  /**
   * Altissimo (written G6 through C7). Altissimo is fundamentally different
   * from everything above: every fingering here shifts with the horn,
   * mouthpiece, reed and player, and published charts routinely disagree on
   * the "best" option for a given note. So, unlike the rest of this file:
   *   - every entry carries level: "Altissimo", which SaxFingeringLab keeps
   *     out of Challenge mode's default question pool (see SaxophoneLab.tsx);
   *   - each note lists 2-3 widely published options rather than one
   *     "correct" answer, because no single fingering is right for every
   *     setup;
   *   - every entry and alternate here carries review: "unverified" --
   *     nobody who teaches saxophone has checked these for Bocal, which the
   *     lab surfaces as a badge next to the fingering.
   *
   * Sources cross-checked for every fingering below (both consulted 2026-09-02):
   *   1. The Woodwind Fingering Guide's "Lower Altissimo" (F#6-A6) and
   *      "Middle Altissimo" (Bb6-C#7) charts:
   *      https://www.wfg.woodwind.org/sax/sax_alt_4.html
   *      https://www.wfg.woodwind.org/sax/sax_alt_5.html
   *      An aggregator of fingerings drawn from published altissimo methods
   *      (Rascher- and Rousseau-style), some entries annotated by which
   *      saxophone they suit best -- those annotations are kept in `useWhen`
   *      below where they exist (e.g. "for alto", "for tenor").
   *   2. The front-F and palm-key "overtone" fingering families used as the
   *      standard entry-level teaching approach to altissimo, as described
   *      in method-literature summaries at saxteacheruk.com and bettersax.com
   *      (both consulted the same date).
   * Every option below appears in source (1) and matches the general
   * fingering family described in source (2); options that could not be
   * cross-checked this way were left out rather than guessed. None of the
   * key combinations below duplicate a standard-range fingering above --
   * two different notes sharing one exact key combination would break the
   * lab's key-to-note matching in Learn mode.
   */
  {
    id: "g6",
    note: "G",
    octave: 6,
    midi: 91,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "frontF"],
    primaryLabel: "Front F",
    hint: "Octave key and the front F touch alone -- the simplest published starting point for altissimo G.",
    alternates: [
      {
        id: "g6-frontF-f",
        label: "Front F + right F",
        keys: ["octave", "frontF", "rh1"],
        hint: "Add the right index F pearl to the front-F fingering for a steadier core.",
        useWhen: "A common addition when the plain front-F version feels thin or hard to center.",
        review: "unverified"
      },
      {
        id: "g6-frontF-sideBb",
        label: "Front F + side B\u266D",
        keys: ["octave", "frontF", "sideBb"],
        hint: "Add the side B\u266D vent to the front-F fingering.",
        useWhen: "A published pitch/response adjustment; try it if the plain front-F version is flat or unstable.",
        review: "unverified"
      }
    ]
  },
  {
    id: "gs6",
    note: "A\u266D",
    octave: 6,
    midi: 92,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "lh1", "lh3"],
    primaryLabel: "Cross fingering",
    hint: "Octave key with the left index and ring finger, middle finger lifted -- a cross-fingering rather than a palm or front-F route.",
    alternates: [
      {
        id: "gs6-frontF-sideE",
        label: "Front F + side E",
        keys: ["octave", "frontF", "sideE"],
        hint: "Front F touch plus the upper right-hand side E key.",
        useWhen: "A front-F-family option for players already using front F through this part of the range.",
        review: "unverified"
      },
      {
        id: "gs6-cross-sideC",
        label: "Left cross + side C + F",
        keys: ["octave", "lh1", "sideC", "rh1"],
        hint: "Left index and right index F pearl down, plus the side C vent open.",
        useWhen: "An alternative when the plain cross fingering is unstable; adds venting from the side C key.",
        review: "unverified"
      }
    ]
  },
  {
    id: "a6",
    note: "A",
    octave: 6,
    midi: 93,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "lh2", "lh3"],
    primaryLabel: "Core altissimo A",
    hint: "Octave key with the left middle and ring fingers only.",
    alternates: [
      {
        id: "a6-sideC",
        label: "+ side C",
        keys: ["octave", "lh2", "lh3", "sideC"],
        hint: "Add the side C vent to the core A6 fingering.",
        useWhen: "A published stabilizing addition; try it if the plain fingering is unfocused.",
        review: "unverified"
      },
      {
        id: "a6-gsharp",
        label: "+ G\u266F",
        keys: ["octave", "lh2", "lh3", "gsharp"],
        hint: "Add the left-pinky G\u266F key to the core A6 fingering.",
        useWhen: "Published for baritone specifically, but worth trying as a general option on any horn.",
        review: "unverified"
      }
    ]
  },
  {
    id: "bb6",
    note: "B\u266D",
    octave: 6,
    midi: 94,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "lh3", "sideC"],
    primaryLabel: "Ring finger + side C",
    hint: "Octave key, left ring finger, and the side C vent.",
    alternates: [
      {
        id: "bb6-palmD",
        label: "Palm D + ring stack",
        keys: ["octave", "palmD", "lh2", "lh3"],
        hint: "Palm D key with the left middle and ring fingers, no right hand.",
        useWhen: "Published as working on alto and tenor with no right-hand fingers.",
        review: "unverified"
      },
      {
        id: "bb6-ring-f",
        label: "Ring stack + F",
        keys: ["octave", "lh2", "lh3", "rh1"],
        hint: "Left middle and ring fingers plus the right index F pearl.",
        useWhen: "An alternative when the side-C version does not speak cleanly.",
        review: "unverified"
      }
    ]
  },
  {
    id: "b6",
    note: "B",
    octave: 6,
    midi: 95,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "palmD", "lh3", "rh1", "rh2"],
    primaryLabel: "Palm D + ring finger + right hand",
    hint: "Palm D key with the left ring finger, right index and right middle fingers.",
    alternates: [
      {
        id: "b6-alto-tenor",
        label: "Ring + F, both hands (alto and tenor)",
        keys: ["octave", "lh1", "lh3", "rh1", "rh3"],
        hint: "Left index and ring fingers with the right index and ring fingers, no palm keys.",
        useWhen: "Published for both alto and tenor as a palm-key-free alternative.",
        review: "unverified"
      },
      {
        id: "b6-tenor-full",
        label: "Palm D + ring + full right hand + side C (tenor)",
        keys: ["octave", "palmD", "lh3", "sideC", "rh1", "rh2", "rh3"],
        hint: "Palm D and left ring finger, all three right-hand fingers, plus the side C vent.",
        useWhen: "Published specifically as speaking more easily on tenor.",
        review: "unverified"
      }
    ]
  },
  {
    id: "c7",
    note: "C",
    octave: 7,
    midi: 96,
    level: "Altissimo",
    review: "unverified",
    keys: ["octave", "palmD", "palmEb", "sideC", "sideBb"],
    primaryLabel: "Palm D/E\u266D + side C/B\u266D",
    hint: "Palm D and E\u266D keys with both the side C and side B\u266D vents open.",
    alternates: [
      {
        id: "c7-full-palm",
        label: "Palm D/E\u266D + ring finger",
        keys: ["octave", "palmD", "palmEb", "lh3"],
        hint: "Palm D and E\u266D keys plus the left ring finger, no right hand.",
        useWhen: "Published as an alternative that avoids right-hand keys entirely.",
        review: "unverified"
      },
      {
        id: "c7-palm-gsharp",
        label: "Palm D/E\u266D + G\u266F",
        keys: ["octave", "palmD", "palmEb", "gsharp"],
        hint: "Palm D and E\u266D keys plus the left-pinky G\u266F key.",
        useWhen: "A published variant that swaps the right-hand side keys for the G\u266F pinky key.",
        review: "unverified"
      }
    ]
  }
];

// fingering-charts/flute.ts
var keys = [
  { id: "thumb", label: "Thumb B", hand: "thumb", x: 30, y: 8, shape: "lever" },
  { id: "thumbBb", label: "Thumb B\u266D", hand: "thumb", x: 18, y: 8, shape: "lever", r: 4 },
  { id: "lh1", label: "1", hand: "L", x: 50, y: 16 },
  { id: "lh2", label: "2", hand: "L", x: 50, y: 25 },
  { id: "lh3", label: "3", hand: "L", x: 50, y: 34 },
  { id: "trill1", label: "D trill", hand: "R", x: 63, y: 55.5, r: 3.4 },
  { id: "trill2", label: "D\u266F trill", hand: "R", x: 63, y: 64.5, r: 3.4 },
  { id: "gsharp", label: "G\u266F", hand: "L", x: 36, y: 41, shape: "lever", r: 4 },
  { id: "rh1", label: "4", hand: "R", x: 50, y: 51 },
  { id: "rh2", label: "5", hand: "R", x: 50, y: 60 },
  { id: "rh3", label: "6", hand: "R", x: 50, y: 69 },
  { id: "eb", label: "E\u266D", hand: "R", x: 64, y: 74, shape: "lever", r: 4 },
  { id: "csharp", label: "C\u266F", hand: "R", x: 64, y: 82, shape: "lever", r: 4 },
  { id: "lowC", label: "C", hand: "R", x: 64, y: 90, shape: "lever", r: 4 }
];
var fingerings = [
  { id: "c4", writtenMidi: 60, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "lowC"], hint: "Thumb and all six main fingers down, plus the low C foot key." },
  { id: "cs4", writtenMidi: 61, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "csharp"], hint: "Same as low C, but roll the right pinky up to the C\u266F key." },
  { id: "d4", writtenMidi: 62, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3"], hint: "Thumb and all six main fingers. No foot keys." },
  { id: "eb4", writtenMidi: 63, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "eb"], hint: "Six main fingers and thumb, plus the right-pinky E\u266D key." },
  { id: "e4", writtenMidi: 64, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "eb"], hint: "Thumb and five fingers; lift the right ring finger off hole 6. Add the right-pinky E\u266D key." },
  { id: "f4", writtenMidi: 65, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "eb"], hint: "Thumb, left hand down, right index only, plus the right-pinky E\u266D key." },
  { id: "fs4", writtenMidi: 66, keys: ["thumb", "lh1", "lh2", "lh3", "rh3", "eb"], hint: "Thumb and left hand down; the right hand plays hole 6 (ring finger), not the index. Add the E\u266D key." },
  { id: "g4", writtenMidi: 67, keys: ["thumb", "lh1", "lh2", "lh3", "eb"], hint: "Thumb and the three left-hand fingers. Right hand fully off except the E\u266D key." },
  { id: "gs4", writtenMidi: 68, keys: ["thumb", "lh1", "lh2", "lh3", "gsharp", "eb"], hint: "Finger G and add the left-pinky G\u266F key and the right-pinky E\u266D key." },
  { id: "a4", writtenMidi: 69, keys: ["thumb", "lh1", "lh2", "eb"], hint: "Thumb, left index and middle fingers, plus the right-pinky E\u266D key." },
  {
    id: "bb4",
    writtenMidi: 70,
    keys: ["thumb", "lh1", "rh1", "eb"],
    hint: '"1 and 1": thumb, left index and right index, plus the E\u266D key.',
    alternates: [{
      label: "Thumb B\u266D",
      keys: ["thumbBb", "lh1", "eb"],
      hint: "Left thumb rolls onto the small B\u266D lever; left index stays down, plus the E\u266D key.",
      useWhen: "Common in flat keys and fast passages so the thumb doesn't have to jump; check which your own flute's thumb key is set to."
    }]
  },
  { id: "b4", writtenMidi: 71, keys: ["thumb", "lh1", "eb"], hint: "Thumb and the left index finger, plus the E\u266D key." },
  { id: "c5", writtenMidi: 72, keys: ["lh1", "eb"], hint: "Left index finger and the E\u266D key. Thumb off." },
  { id: "cs5", writtenMidi: 73, keys: ["eb"], hint: "Fully open except the E\u266D key." },
  { id: "d5", writtenMidi: 74, keys: ["thumb", "lh2", "lh3", "rh1", "rh2", "rh3"], hint: "Thumb, left middle and ring fingers with the left index lifted, plus all three right-hand fingers." },
  { id: "eb5", writtenMidi: 75, keys: ["thumb", "lh2", "lh3", "rh1", "rh2", "rh3", "eb"], hint: "Same shape as D5, plus the right-pinky E\u266D key." },
  { id: "e5", writtenMidi: 76, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "eb"], hint: "The same fingering as middle E, overblown." },
  { id: "f5", writtenMidi: 77, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "eb"], hint: "The same fingering as middle F, overblown." },
  { id: "fs5", writtenMidi: 78, keys: ["thumb", "lh1", "lh2", "lh3", "rh3", "eb"], hint: "The same fingering as middle F\u266F, overblown." },
  { id: "g5", writtenMidi: 79, keys: ["thumb", "lh1", "lh2", "lh3", "eb"], hint: "The same fingering as middle G, overblown." },
  { id: "gs5", writtenMidi: 80, keys: ["thumb", "lh1", "lh2", "lh3", "gsharp", "eb"], hint: "The same fingering as middle G\u266F, overblown." },
  { id: "a5", writtenMidi: 81, keys: ["thumb", "lh1", "lh2", "eb"], hint: "The same fingering as middle A, overblown." },
  {
    id: "bb5",
    writtenMidi: 82,
    keys: ["thumb", "lh1", "rh1", "eb"],
    hint: 'Same "1 and 1" grip as B\u266D4, overblown.',
    alternates: [{
      label: "Thumb B\u266D",
      keys: ["thumbBb", "lh1", "eb"],
      hint: "Left thumb on the B\u266D lever, left index down, plus the E\u266D key.",
      useWhen: "Same trade-off as B\u266D4 -- smoother in flat keys and fast passages."
    }]
  },
  { id: "b5", writtenMidi: 83, keys: ["thumb", "lh1", "eb"], hint: "The same fingering as B4, overblown." },
  { id: "c6", writtenMidi: 84, keys: ["lh1", "eb"], hint: "The same fingering as C5, overblown." },
  { id: "cs6", writtenMidi: 85, keys: ["eb"], hint: "The same fully-open fingering as C\u266F5, overblown." },
  { id: "d6", writtenMidi: 86, keys: ["thumb", "lh2", "lh3", "eb"], hint: "Thumb, left middle and ring fingers (index lifted), plus the E\u266D key." },
  { id: "eb6", writtenMidi: 87, keys: ["thumb", "lh1", "lh2", "lh3", "gsharp", "rh1", "rh2", "rh3", "eb"], hint: "Thumb, all six main fingers and the G\u266F key, plus the E\u266D key." },
  { id: "e6", writtenMidi: 88, keys: ["thumb", "lh1", "lh2", "rh1", "rh2", "eb"], hint: "Thumb, left index and middle, right index and middle, plus the E\u266D key." },
  { id: "f6", writtenMidi: 89, keys: ["thumb", "lh1", "lh3", "rh1", "eb"], hint: "Thumb, left index and ring (middle lifted), right index only, plus the E\u266D key." },
  { id: "fs6", writtenMidi: 90, keys: ["thumb", "lh1", "lh3", "rh3", "eb"], hint: "Thumb, left index and ring, right ring finger only, plus the E\u266D key." },
  { id: "g6", writtenMidi: 91, keys: ["lh1", "lh2", "lh3", "eb"], hint: "Left hand down, thumb off, plus the E\u266D key." },
  { id: "gs6", writtenMidi: 92, keys: ["lh2", "lh3", "gsharp", "eb"], hint: "Left middle and ring (index lifted) with the G\u266F key, thumb off, plus the E\u266D key." },
  { id: "a6", writtenMidi: 93, keys: ["thumb", "lh2", "rh1", "eb"], hint: "Thumb, left middle finger only, right index only, plus the E\u266D key." },
  {
    id: "bb6",
    writtenMidi: 94,
    keys: ["thumb", "rh1", "trill1"],
    hint: "Thumb and the right index finger, plus the D trill key -- the E\u266D key drops out here."
  },
  {
    id: "b6",
    writtenMidi: 95,
    keys: ["thumb", "lh1", "lh3", "trill2"],
    hint: "Thumb, left index and ring (middle lifted), plus the D\u266F trill key -- no E\u266D key."
  },
  { id: "c7", writtenMidi: 96, keys: ["lh1", "lh2", "lh3", "gsharp", "rh1"], hint: "Left hand down with the G\u266F key, thumb off, right index only. No E\u266D key." }
];
var FLUTE_CHART = {
  instrumentId: "flute",
  keys,
  fingerings,
  review: "method-book consensus, not yet teacher-reviewed"
};

// fingering-charts/clarinet.ts
var keys2 = [
  { id: "thumb", label: "Thumb hole", hand: "thumb", x: 38, y: 6, r: 5 },
  { id: "register", label: "Register key", hand: "thumb", x: 58, y: 6, r: 4 },
  { id: "lhSideGsharp", label: "Side G\u266F", hand: "L", x: 70, y: 15, r: 3.6 },
  { id: "lhSideA", label: "Side A", hand: "L", x: 70, y: 21, r: 3.6 },
  { id: "lh1", label: "L1", hand: "L", x: 50, y: 19 },
  { id: "lh2", label: "L2", hand: "L", x: 50, y: 28 },
  { id: "lh3", label: "L3", hand: "L", x: 50, y: 37 },
  { id: "lhPinkyE", label: "E", hand: "L", x: 28, y: 43, shape: "lever", r: 3.6 },
  { id: "lhPinkyF", label: "F", hand: "L", x: 28, y: 49, shape: "lever", r: 3.6 },
  { id: "lhPinkyFs", label: "F\u266F", hand: "L", x: 28, y: 55, shape: "lever", r: 3.6 },
  { id: "lhPinkyCs", label: "C\u266F", hand: "L", x: 28, y: 61, shape: "lever", r: 3.6 },
  { id: "rh1", label: "R1", hand: "R", x: 50, y: 49 },
  { id: "rh2", label: "R2", hand: "R", x: 50, y: 58 },
  { id: "rh3", label: "R3", hand: "R", x: 50, y: 67 },
  { id: "rhSide1", label: "Side 1", hand: "R", x: 70, y: 42, r: 3.4 },
  { id: "rhSide2", label: "Side 2", hand: "R", x: 70, y: 48, r: 3.4 },
  { id: "rhSide3", label: "Side 3", hand: "R", x: 70, y: 54, r: 3.4 },
  { id: "rhSide4", label: "Side E\u266D/B\u266D", hand: "R", x: 70, y: 60, r: 3.6 },
  { id: "rhPinkyE", label: "E", hand: "R", x: 71, y: 73, shape: "lever", r: 3.6 },
  { id: "rhPinkyF", label: "F", hand: "R", x: 71, y: 79, shape: "lever", r: 3.6 },
  { id: "rhPinkyFs", label: "F\u266F", hand: "R", x: 71, y: 85, shape: "lever", r: 3.6 },
  { id: "rhPinkyGs", label: "G\u266F", hand: "R", x: 71, y: 91, shape: "lever", r: 3.6 }
];
var chalumeau = [
  { id: "e3", writtenMidi: 52, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyE"], hint: "Thumb and all six main rings, plus the right-pinky E key." },
  { id: "f3", writtenMidi: 53, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Same as low E, roll the right pinky to the F key." },
  { id: "fs3", writtenMidi: 54, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyFs"], hint: "Same six rings, right pinky on the F\u266F key." },
  { id: "g3", writtenMidi: 55, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3"], hint: "Thumb and all six main rings. No pinky key." },
  { id: "gs3", writtenMidi: 56, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyGs"], hint: "Same as G3, add the right-pinky G\u266F key." },
  { id: "a3", writtenMidi: 57, keys: ["thumb", "lh1", "lh2", "lh3", "rh1", "rh2"], hint: "Thumb and five fingers; lift the right ring finger." },
  { id: "bb3", writtenMidi: 58, keys: ["thumb", "lh1", "lh2", "lh3", "rh1"], hint: "Thumb, left hand down, right index only." },
  { id: "b3", writtenMidi: 59, keys: ["thumb", "lh1", "lh2", "lh3", "rh2"], hint: "Thumb and left hand down; right hand plays ring 2, not the index." },
  { id: "c4", writtenMidi: 60, keys: ["thumb", "lh1", "lh2", "lh3"], hint: "Thumb and the three left-hand rings only." },
  { id: "cs4", writtenMidi: 61, keys: ["thumb", "lh1", "lh2", "lh3", "lhPinkyCs"], hint: "Same as C4, add the left-pinky C\u266F key." },
  { id: "d4", writtenMidi: 62, keys: ["thumb", "lh1", "lh2"], hint: "Thumb, left index and middle; the ring finger lifts." },
  { id: "eb4", writtenMidi: 63, keys: ["thumb", "lh1", "lh2", "rhSide4"], hint: "Thumb and two left fingers, plus the lower right-hand side key." },
  { id: "e4", writtenMidi: 64, keys: ["thumb", "lh1"], hint: "Thumb and the left index finger only." },
  { id: "f4", writtenMidi: 65, keys: ["thumb"], hint: "Thumb hole only -- every finger lifts." },
  { id: "fs4", writtenMidi: 66, keys: ["lh1"], hint: "Left index finger only; thumb lifts off the thumb hole." },
  { id: "g4", writtenMidi: 67, keys: [], hint: "Fully open throat tone -- no keys, no thumb." },
  { id: "gs4", writtenMidi: 68, keys: ["lhSideGsharp"], hint: "The left-hand side G\u266F key alone, pressed with the base of the index finger." },
  { id: "a4", writtenMidi: 69, keys: ["lhSideA"], hint: "The left-hand top A key alone, rolling the index finger upward." },
  { id: "bb4", writtenMidi: 70, keys: ["register", "lhSideA"], hint: 'Register key plus the top A key -- the classic "throat B\u266D" fingering.' }
];
var clarion = [
  { id: "b4", writtenMidi: 71, keys: ["register", "thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyE"], hint: "Add the register key to the low-E fingering; the twelfth above chalumeau E." },
  { id: "c5", writtenMidi: 72, keys: ["register", "thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Register key plus the chalumeau-F fingering." },
  { id: "cs5", writtenMidi: 73, keys: ["register", "thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyFs"], hint: "Register key plus the chalumeau-F\u266F fingering." },
  { id: "d5", writtenMidi: 74, keys: ["register", "thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3"], hint: "Register key plus the chalumeau-G fingering." },
  { id: "eb5", writtenMidi: 75, keys: ["register", "thumb", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyGs"], hint: "Register key plus the chalumeau-G\u266F fingering." },
  { id: "e5", writtenMidi: 76, keys: ["register", "thumb", "lh1", "lh2", "lh3", "rh1", "rh2"], hint: "Register key plus the chalumeau-A fingering." },
  { id: "f5", writtenMidi: 77, keys: ["register", "thumb", "lh1", "lh2", "lh3", "rh1"], hint: "Register key plus the chalumeau-B\u266D fingering." },
  { id: "fs5", writtenMidi: 78, keys: ["register", "thumb", "lh1", "lh2", "lh3", "rh2"], hint: "Register key plus the chalumeau-B fingering." },
  { id: "g5", writtenMidi: 79, keys: ["register", "thumb", "lh1", "lh2", "lh3"], hint: "Register key plus the chalumeau-C fingering." },
  { id: "gs5", writtenMidi: 80, keys: ["register", "thumb", "lh1", "lh2", "lh3", "lhPinkyCs"], hint: "Register key plus the chalumeau-C\u266F fingering." },
  { id: "a5", writtenMidi: 81, keys: ["register", "thumb", "lh1", "lh2"], hint: "Register key plus the chalumeau-D fingering." },
  { id: "bb5", writtenMidi: 82, keys: ["register", "thumb", "lh1", "lh2", "rhSide4"], hint: "Register key plus the chalumeau-E\u266D fingering." },
  { id: "b5", writtenMidi: 83, keys: ["register", "thumb", "lh1"], hint: "Register key plus the chalumeau-E fingering." },
  { id: "c6", writtenMidi: 84, keys: ["register", "thumb"], hint: "Register key and the thumb hole only -- the twelfth above chalumeau F." }
];
var CLARINET_CHART = {
  instrumentId: "clarinet",
  keys: keys2,
  fingerings: [...chalumeau, ...clarion],
  review: "method-book consensus, not yet teacher-reviewed"
};

// fingering-charts/oboe.ts
var keys3 = [
  { id: "octave1", label: "Octave key I", hand: "thumb", x: 35, y: 6, r: 4.4 },
  { id: "octave2", label: "Octave key II", hand: "thumb", x: 55, y: 6, r: 4.4 },
  { id: "lh1", label: "1", hand: "L", x: 50, y: 17 },
  { id: "lh2", label: "2", hand: "L", x: 50, y: 26 },
  { id: "lh3", label: "3", hand: "L", x: 50, y: 35 },
  { id: "lhBb", label: "B\u266D (L pinky)", hand: "L", x: 30, y: 38, shape: "lever", r: 3.6 },
  { id: "lhB", label: "B (L pinky)", hand: "L", x: 30, y: 44, shape: "lever", r: 3.6 },
  { id: "lhEb", label: "E\u266D (L pinky)", hand: "L", x: 30, y: 50, shape: "lever", r: 3.6 },
  { id: "lhF", label: "F (L pinky)", hand: "L", x: 30, y: 56, shape: "lever", r: 3.6 },
  { id: "lhGsharp", label: "G\u266F (L pinky)", hand: "L", x: 30, y: 62, shape: "lever", r: 3.8 },
  { id: "rh1", label: "4", hand: "R", x: 50, y: 49 },
  { id: "rh2", label: "5", hand: "R", x: 50, y: 58 },
  { id: "rh3", label: "6", hand: "R", x: 50, y: 67 },
  { id: "fRes", label: "F key (RH ring)", hand: "R", x: 60, y: 63, r: 3.4 },
  { id: "rhC", label: "C", hand: "R", x: 68, y: 73, shape: "lever", r: 3.8 },
  { id: "rhCsharp", label: "C\u266F", hand: "R", x: 68, y: 79, shape: "lever", r: 3.8 },
  { id: "rhEb", label: "E\u266D", hand: "R", x: 68, y: 85, shape: "lever", r: 3.8 }
];
var fingerings2 = [
  { id: "bb3", writtenMidi: 58, keys: ["lh1", "lh2", "lh3", "lhBb", "rh1", "rh2", "rh3", "rhC"], hint: "All six main fingers, plus the left-hand B\u266D key and the right-pinky C key." },
  { id: "b3", writtenMidi: 59, keys: ["lh1", "lh2", "lh3", "lhB", "rh1", "rh2", "rh3", "rhC"], hint: "Same six fingers; swap the left-hand key to B, keep the pinky C key." },
  { id: "c4", writtenMidi: 60, keys: ["lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhC"], hint: "All six main fingers plus the right-pinky C key. No left-hand key." },
  { id: "cs4", writtenMidi: 61, keys: ["lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhCsharp"], hint: "Same six fingers; roll the right pinky to the C\u266F key." },
  { id: "d4", writtenMidi: 62, keys: ["lh1", "lh2", "lh3", "rh1", "rh2", "rh3"], hint: "All six main fingers. No pinky key." },
  { id: "eb4", writtenMidi: 63, keys: ["lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhEb"], hint: "Same six fingers, add the right-pinky E\u266D key." },
  { id: "e4", writtenMidi: 64, keys: ["lh1", "lh2", "lh3", "rh1", "rh2"], hint: "Five fingers; lift the right ring finger off hole 6." },
  { id: "f4", writtenMidi: 65, keys: ["lh1", "lh2", "lh3", "rh1", "rh2", "fRes"], hint: "Same five fingers as E4, plus the small F resonance key." },
  { id: "fs4", writtenMidi: 66, keys: ["lh1", "lh2", "lh3", "rh1"], hint: "Left hand down, right index only." },
  { id: "g4", writtenMidi: 67, keys: ["lh1", "lh2", "lh3"], hint: "The three left-hand fingers only." },
  { id: "gs4", writtenMidi: 68, keys: ["lh1", "lh2", "lh3", "lhGsharp"], hint: "Same as G4, add the left-hand G\u266F key." },
  { id: "a4", writtenMidi: 69, keys: ["lh1", "lh2"], hint: "Left index and middle fingers." },
  { id: "bb4", writtenMidi: 70, keys: ["lh1", "lh2", "rh1"], hint: "Left index and middle, plus the right index finger." },
  { id: "b4", writtenMidi: 71, keys: ["lh1"], hint: "Left index finger alone." },
  { id: "c5", writtenMidi: 72, keys: ["lh1", "rh1"], hint: "Left and right index fingers only." },
  { id: "cs5", writtenMidi: 73, halfKeys: ["lh1"], keys: ["lh2", "lh3", "rh1", "rh2", "rh3", "rhCsharp"], hint: "Half-hole the left index finger; the rest is the C\u266F4 fingering." },
  { id: "d5", writtenMidi: 74, halfKeys: ["lh1"], keys: ["lh2", "lh3", "rh1", "rh2", "rh3"], hint: "Half-hole the left index; the rest is the D4 fingering." },
  { id: "eb5", writtenMidi: 75, halfKeys: ["lh1"], keys: ["lh2", "lh3", "rh1", "rh2", "rh3", "rhEb"], hint: "Half-hole the left index; the rest is the E\u266D4 fingering." },
  { id: "e5", writtenMidi: 76, keys: ["octave1", "lh1", "lh2", "lh3", "rh1", "rh2"], hint: "Add the first octave key to the E4 fingering." },
  { id: "f5", writtenMidi: 77, keys: ["octave1", "lh1", "lh2", "lh3", "rh1", "rh2", "fRes"], hint: "Add the first octave key to the F4 fingering." },
  { id: "fs5", writtenMidi: 78, keys: ["octave1", "lh1", "lh2", "lh3", "rh1"], hint: "Add the first octave key to the F\u266F4 fingering." },
  { id: "g5", writtenMidi: 79, keys: ["octave1", "lh1", "lh2", "lh3"], hint: "Add the first octave key to the G4 fingering." },
  { id: "gs5", writtenMidi: 80, keys: ["octave1", "lh1", "lh2", "lh3", "lhGsharp"], hint: "Add the first octave key to the G\u266F4 fingering." },
  { id: "a5", writtenMidi: 81, keys: ["octave2", "lh1", "lh2"], hint: "The second octave key, left index and middle fingers." },
  { id: "bb5", writtenMidi: 82, keys: ["octave2", "lh1", "lh2", "rh1"], hint: "Second octave key, left index and middle, plus right index." },
  { id: "b5", writtenMidi: 83, keys: ["octave2", "lh1"], hint: "Second octave key and the left index finger alone." },
  { id: "c6", writtenMidi: 84, keys: ["octave2", "lh1", "rh1"], hint: "Second octave key, left and right index fingers." },
  { id: "cs6", writtenMidi: 85, keys: ["lh2", "lh3", "rh1", "rhC"], hint: "No octave key: left middle and ring fingers, right index, and the pinky C key." },
  { id: "d6", writtenMidi: 86, halfKeys: ["lh1"], keys: ["lh2", "lh3", "rhC"], hint: "Half-hole the left index, left middle and ring down, right hand open, pinky C key." },
  { id: "eb6", writtenMidi: 87, halfKeys: ["lh1"], keys: ["lh2", "lh3", "rh2", "rh3", "rhEb"], hint: "Half-hole the left index, left middle and ring down, right middle and ring, pinky E\u266D key." },
  { id: "e6", writtenMidi: 88, keys: ["octave1", "lh2", "lh3", "lhGsharp", "lhEb", "rh2", "rh3"], halfKeys: ["lh1"], hint: "First octave key, half-hole the left index, and the G\u266F and E\u266D pinky keys together." },
  { id: "f6", writtenMidi: 89, keys: ["octave1", "lh2", "lhGsharp", "lhEb", "rh2", "rh3"], halfKeys: ["lh1"], hint: "Same shape as E6, left ring finger lifts off." }
];
var OBOE_CHART = {
  instrumentId: "oboe",
  keys: keys3,
  fingerings: fingerings2,
  review: "method-book consensus, not yet teacher-reviewed"
};

// fingering-charts/bassoon.ts
var keys4 = [
  { id: "whisper", label: "Whisper key", hand: "thumb", x: 15, y: 8, shape: "lever", r: 4.2 },
  { id: "thumbBb", label: "Thumb B\u266D", hand: "thumb", x: 15, y: 16, shape: "lever", r: 4.2 },
  { id: "thumbB", label: "Thumb B", hand: "thumb", x: 15, y: 24, shape: "lever", r: 4.2 },
  { id: "thumbC", label: "Thumb C", hand: "thumb", x: 15, y: 32, shape: "lever", r: 4.2 },
  { id: "thumbCsharp", label: "Thumb C\u266F/D", hand: "thumb", x: 15, y: 40, shape: "lever", r: 4.2 },
  { id: "thumbD", label: "Thumb D", hand: "thumb", x: 15, y: 48, shape: "lever", r: 4.2 },
  { id: "lh1", label: "1", hand: "L", x: 46, y: 14 },
  { id: "lh2", label: "2", hand: "L", x: 46, y: 23 },
  { id: "lh3", label: "3", hand: "L", x: 46, y: 32 },
  { id: "lhPinkyEb", label: "E\u266D (L pinky)", hand: "L", x: 32, y: 38, shape: "lever", r: 3.6 },
  { id: "lhPinkyCs", label: "Low C\u266F (L pinky)", hand: "L", x: 32, y: 46, shape: "lever", r: 3.6 },
  { id: "rhThumbBb", label: "Thumb B\u266D", hand: "thumb", x: 85, y: 38, shape: "lever", r: 4.2 },
  { id: "rhThumbE", label: "Thumb E vent", hand: "thumb", x: 85, y: 46, shape: "lever", r: 4.2 },
  { id: "rhThumbFsharp", label: "Thumb F\u266F", hand: "thumb", x: 85, y: 54, shape: "lever", r: 4.2 },
  { id: "rhThumbGsharp", label: "Thumb G\u266F", hand: "thumb", x: 85, y: 62, shape: "lever", r: 4.2 },
  { id: "rh1", label: "4", hand: "R", x: 46, y: 43 },
  { id: "rh2", label: "5", hand: "R", x: 46, y: 52 },
  { id: "rh3", label: "6", hand: "R", x: 46, y: 61 },
  { id: "rhPinkyF", label: "F", hand: "R", x: 60, y: 68, shape: "lever", r: 3.6 },
  { id: "rhPinkyGsharp", label: "G\u266F", hand: "R", x: 60, y: 76, shape: "lever", r: 3.6 }
];
var fingerings3 = [
  { id: "bb1", writtenMidi: 34, keys: ["thumbBb", "lh1", "lh2", "lh3", "rhThumbE", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Thumb B\u266D key, all six main fingers, the right-thumb E vent, and the right-pinky F key." },
  { id: "b1", writtenMidi: 35, keys: ["thumbB", "lh1", "lh2", "lh3", "rhThumbE", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Same shape as B\u266D1; roll the left thumb to the B key." },
  { id: "c2", writtenMidi: 36, keys: ["thumbC", "lh1", "lh2", "lh3", "rhThumbE", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Same shape again; left thumb on the C key." },
  { id: "cs2", writtenMidi: 37, keys: ["thumbC", "thumbD", "lhPinkyCs", "lh1", "lh2", "lh3", "rhThumbE", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Left thumb holds both the C and D thumb keys; add the left-pinky low C\u266F key." },
  { id: "d2", writtenMidi: 38, keys: ["thumbD", "lh1", "lh2", "lh3", "rhThumbE", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Left thumb moves to the D key; six main fingers and the right-thumb vent stay." },
  { id: "eb2", writtenMidi: 39, keys: ["thumbD", "lhPinkyEb", "lh1", "lh2", "lh3", "rhThumbE", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Thumb stays on D; add the left-pinky E\u266D key." },
  { id: "e2", writtenMidi: 40, keys: ["whisper", "lh1", "lh2", "lh3", "rhThumbE", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Left thumb moves to the whisper key for the first time; everything else as before." },
  { id: "f2", writtenMidi: 41, keys: ["whisper", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Whisper key and six main fingers; the right-thumb vent drops out." },
  { id: "fs2", writtenMidi: 42, keys: ["whisper", "lh1", "lh2", "lh3", "rhThumbFsharp", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Same as F2, add the right-thumb F\u266F key." },
  { id: "g2", writtenMidi: 43, keys: ["whisper", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3"], hint: "Whisper key and all six main fingers. No pinky key." },
  { id: "gs2", writtenMidi: 44, keys: ["whisper", "lh1", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyGsharp"], hint: "Same as G2, add the right-pinky G\u266F key." },
  { id: "a2", writtenMidi: 45, keys: ["whisper", "lh1", "lh2", "lh3", "rh1", "rh2"], hint: "Whisper key and five fingers; the right ring finger lifts." },
  { id: "bb2", writtenMidi: 46, keys: ["whisper", "lh1", "lh2", "lh3", "rhThumbBb", "rh1", "rh2"], hint: "Same as A2, add the right-thumb B\u266D key." },
  { id: "b2", writtenMidi: 47, keys: ["whisper", "lh1", "lh2", "lh3", "rh1"], hint: "Whisper key, left hand down, right index only." },
  { id: "c3", writtenMidi: 48, keys: ["whisper", "lh1", "lh2", "lh3"], hint: "Whisper key and the three left-hand fingers only." },
  { id: "cs3", writtenMidi: 49, keys: ["whisper", "thumbCsharp", "thumbD", "lh1", "lh2", "lh3"], hint: "Whisper key, left thumb on both the C\u266F and D thumb keys, same three left fingers." },
  { id: "d3", writtenMidi: 50, keys: ["whisper", "lh1", "lh2"], hint: "Whisper key, left index and middle fingers." },
  { id: "eb3", writtenMidi: 51, keys: ["whisper", "lh1", "lh3"], hint: "Whisper key, left index and ring fingers -- the middle finger lifts." },
  { id: "e3", writtenMidi: 52, keys: ["whisper", "lh1"], hint: "Whisper key and the left index finger alone." },
  { id: "f3", writtenMidi: 53, keys: ["whisper"], hint: "Whisper key only -- every finger lifts." },
  { id: "fs3", writtenMidi: 54, halfKeys: ["lh1"], keys: ["whisper", "lh2", "lh3", "rhThumbFsharp", "rh1", "rh2", "rh3", "rhPinkyF"], hint: "Half-hole the left index; left middle and ring down, right-thumb F\u266F key, all three right fingers, right-pinky F key." },
  { id: "g3", writtenMidi: 55, halfKeys: ["lh1"], keys: ["whisper", "lh2", "lh3", "lhPinkyEb", "rh1", "rh2", "rh3"], hint: "Half-hole the left index; left middle and ring down with the left-pinky E\u266D key; all three right fingers." },
  { id: "gs3", writtenMidi: 56, halfKeys: ["lh1"], keys: ["whisper", "lh2", "lh3", "rh1", "rh2", "rh3", "rhPinkyGsharp"], hint: "Half-hole the left index; left middle and ring, all three right fingers, right-pinky G\u266F key." },
  { id: "a3", writtenMidi: 57, keys: ["lh1", "lh2", "lh3", "rh1", "rh2"], hint: "Whisper key lifts here: left hand down, right index and middle only." },
  { id: "bb3", writtenMidi: 58, keys: ["lh1", "lh2", "lh3", "rhThumbBb", "rh1", "rh2"], hint: "Same as A3, add the right-thumb B\u266D key." },
  { id: "b3", writtenMidi: 59, keys: ["lh1", "lh2", "lh3", "rh1"], hint: "Left hand down, right index only. No whisper key." },
  { id: "c4", writtenMidi: 60, keys: ["lh1", "lh2", "lh3"], hint: "The three left-hand fingers only." },
  { id: "cs4", writtenMidi: 61, keys: ["thumbCsharp", "thumbD", "lh1", "lh2", "lh3"], hint: "Left thumb on both the C\u266F and D thumb keys; same three left fingers." },
  { id: "d4", writtenMidi: 62, keys: ["lh1", "lh2"], hint: "Left index and middle fingers; the ring finger lifts." },
  { id: "eb4", writtenMidi: 63, keys: ["lh1", "lh2", "rh1", "rh2", "rh3"], hint: "Left index and middle, plus all three right-hand fingers." },
  { id: "e4", writtenMidi: 64, keys: ["lh1", "lh3", "lhPinkyEb", "rh1", "rh2", "rh3"], hint: "Left index and ring (middle lifts) with the left-pinky E\u266D key, plus all three right-hand fingers." },
  { id: "f4", writtenMidi: 65, keys: ["lh1", "lh3", "lhPinkyEb", "rh1", "rh2"], hint: "Same left hand as E4; right hand drops to index and middle only." },
  { id: "fs4", writtenMidi: 66, keys: ["lh2", "lh3", "lhPinkyEb", "rhThumbBb", "rh1", "rh2"], hint: "Left index lifts; left middle and ring stay down with the left-pinky E\u266D key, right-thumb B\u266D key, right index and middle." },
  { id: "g4", writtenMidi: 67, halfKeys: ["lh1"], keys: ["whisper", "lh2", "lh3", "lhPinkyEb", "rh1", "rhPinkyF"], hint: "Whisper key back on; half-hole the left index, left middle and ring with the left-pinky E\u266D key, right index, right-pinky F key." },
  { id: "gs4", writtenMidi: 68, halfKeys: ["lh1"], keys: ["whisper", "lh2", "lh3", "lhPinkyEb", "rh3"], hint: "Half-hole the left index (covering closer to three-quarters), left middle and ring with the left-pinky E\u266D key, right ring finger only." }
];
var BASSOON_CHART = {
  instrumentId: "bassoon",
  keys: keys4,
  fingerings: fingerings3,
  review: "method-book consensus, not yet teacher-reviewed"
};

// fingering-charts/saxophone.ts
var keys5 = [
  { id: "octave", label: "Octave", hand: "thumb", x: 26, y: 6, shape: "lever", r: 4.2 },
  { id: "lowA", label: "Low A (bari only)", hand: "thumb", x: 13, y: 8, shape: "lever", r: 3.6 },
  { id: "palmD", label: "D", hand: "L", x: 70, y: 12, shape: "lever", r: 3.6 },
  { id: "palmEb", label: "E\u266D", hand: "L", x: 74, y: 19, shape: "lever", r: 3.6 },
  { id: "palmF", label: "F", hand: "L", x: 78, y: 26, shape: "lever", r: 3.6 },
  { id: "frontF", label: "Front F", hand: "L", x: 36, y: 18, shape: "lever", r: 3.8 },
  { id: "lh1", label: "1 (B)", hand: "L", x: 50, y: 22 },
  { id: "bis", label: "Bis B\u266D", hand: "L", x: 61, y: 22, r: 3.2 },
  { id: "lh2", label: "2 (A)", hand: "L", x: 50, y: 31 },
  { id: "lh3", label: "3 (G)", hand: "L", x: 50, y: 40 },
  { id: "gsharp", label: "G\u266F", hand: "L", x: 31, y: 44, shape: "lever", r: 3.6 },
  { id: "lowCsharp", label: "Low C\u266F", hand: "L", x: 29, y: 50, shape: "lever", r: 3.6 },
  { id: "lowB", label: "Low B", hand: "L", x: 27, y: 56, shape: "lever", r: 3.6 },
  { id: "lowBb", label: "Low B\u266D", hand: "L", x: 25, y: 62, shape: "lever", r: 3.6 },
  { id: "rh1", label: "1 (F)", hand: "R", x: 50, y: 53 },
  { id: "rh2", label: "2 (E)", hand: "R", x: 50, y: 62 },
  { id: "rh3", label: "3 (D)", hand: "R", x: 50, y: 71 },
  { id: "sideE", label: "Side E", hand: "R", x: 68, y: 50, r: 3.2 },
  { id: "sideC", label: "Side C", hand: "R", x: 68, y: 56, r: 3.2 },
  { id: "sideBb", label: "Side B\u266D", hand: "R", x: 68, y: 62, r: 3.2 },
  { id: "altFsharp", label: "Alt. F\u266F", hand: "R", x: 68, y: 68, r: 3.2 },
  { id: "highFsharp", label: "High F\u266F", hand: "R", x: 68, y: 74, r: 3.2 },
  { id: "lowC", label: "Low C", hand: "R", x: 61, y: 80, shape: "lever", r: 3.6 },
  { id: "lowEb", label: "Low E\u266D", hand: "R", x: 61, y: 86, shape: "lever", r: 3.6 }
];
function toBadge(review) {
  return review === "unverified" ? "Unverified" : void 0;
}
function toAlternate(option) {
  return {
    label: option.label,
    keys: option.keys,
    hint: option.hint,
    useWhen: option.useWhen,
    badge: toBadge(option.review)
  };
}
function toFingering(note) {
  return {
    id: note.id,
    writtenMidi: note.midi,
    keys: note.keys,
    hint: note.hint,
    alternates: note.alternates?.map(toAlternate),
    badge: toBadge(note.review) ?? (note.level === "Altissimo" ? "Unverified" : void 0)
  };
}
var fingerings4 = SAXOPHONE_FINGERINGS.filter((note) => !note.instrument).map(toFingering);
var SAXOPHONE_CHART = {
  instrumentId: "alto-sax",
  keys: keys5,
  fingerings: fingerings4,
  review: "method-book consensus, not yet teacher-reviewed"
};
export {
  BASSOON_CHART,
  CLARINET_CHART,
  DAMPING_PRESETS,
  FLUTE_CHART,
  OBOE_CHART,
  PitchHistoryBuffer,
  SAXOPHONE_CHART,
  SAXOPHONE_FINGERINGS,
  SAX_KEYS,
  SENSITIVITY_PRESETS,
  StablePitchTracker,
  advanceHarmonicSmoothing,
  defaultAccentPattern,
  findHarmonicPeaks,
  frameRms,
  fullNoteLabel,
  hzToMidi,
  midiToHz,
  noteName,
  octaveOf,
  schedulePulse,
  spellingFor
};
