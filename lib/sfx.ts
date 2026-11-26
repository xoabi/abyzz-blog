// The sample generator adapts ZzFXMicro v1.4.0 by Frank Force (MIT).
// Upstream and the sound designer: https://github.com/KilledByAPixel/ZzFX
// See ZzFX-LICENSE.txt for the full notice.

const STORAGE_KEY = "abyzz:sound";
const SAMPLE_RATE = 44100;
const MASTER_VOLUME = 0.18;
const TICK_INTERVAL = 80;
const CYCLE = Math.PI * 2;

// The positions match the ZzFX designer. These presets use its oscillator,
// envelope, pitch, and modulation controls.
type Tone = readonly [
  volume: number,
  randomness: number,
  frequency: number,
  attack: number,
  sustain: number,
  release: number,
  shape?: number,
  shapeCurve?: number,
  slide?: number,
  deltaSlide?: number,
  pitchJump?: number,
  pitchJumpTime?: number,
  repeatTime?: number,
  noise?: number,
  modulation?: number,
  bitCrush?: number,
  delay?: number,
  sustainVolume?: number,
  decay?: number,
  tremolo?: number,
];

const SOUNDS = {
  // An almost inaudible 26 ms relay tap, with a short burst of grain.
  tick: [0.12, 0.09, 960, 0.001, 0.001, 0.024, 1, 0.85, -8, 0, 0, 0, 0, 0.45],
  // A dry, low mechanical click with no sustained pitch.
  press: [0.2, 0.08, 215, 0.001, 0.004, 0.035, 4, 1.4, -4],
  // Start with a triangle click, then jump to a quiet rising blip.
  confirm: [0.22, 0.025, 500, 0.001, 0.022, 0.055, 1, 1.2, 2, 0, 220, 0.018],
  // A short buzz when a digit locks. Keep shorter than the digit stagger.
  nixie: [0.1, 0.03, 260, 0.001, 0.008, 0.016, 1, 1.4, -2, 0, 0, 0, 0, 0.23],
  // Two soft pitches, with the second note raised by 190 Hz.
  dmail: [0.31, 0, 620, 0.004, 0.08, 0.086, 0, 1, 0, 0, 190, 0.065],
  // A narrow, short warble with a bent triangle carrier.
  warble: [
    0.22, 0.02, 300, 0.004, 0.055, 0.072, 1, 1.5, 3, -2, 0, 0, 0, 0.03, 11,
  ],
  // Two low pulses, shaped by the repeat and tremolo.
  error: [
    0.22, 0, 240, 0.003, 0.113, 0.048, 1, 1, -1, 0, -55, 0.044, 0.075, 0, 0, 0,
    0, 0.65, 0.014, 0.5,
  ],
  // One soft bell-like sine with a fast decay into a longer tail.
  chime: [
    0.24, 0, 830, 0.003, 0, 0.32, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.15, 0.055,
  ],
} satisfies Record<string, Tone>;

type SoundName = keyof typeof SOUNDS;

function waveform(shape: number, phase: number, curve: number): number {
  const cycles = phase / CYCLE;
  switch (shape) {
    case 1:
      return 1 - 4 * Math.abs(Math.round(cycles) - cycles);
    case 2:
      return 1 - ((((2 * cycles) % 2) + 2) % 2);
    case 3:
      return Math.max(-1, Math.min(1, Math.tan(phase)));
    case 4:
      return Math.sin(phase ** 3);
    case 5:
      return cycles % 1 < curve / 2 ? 1 : -1;
    default:
      return Math.sin(phase);
  }
}

function zzfxSamples([
  volume,
  randomness,
  frequency,
  attack,
  sustain,
  release,
  shape = 0,
  curve = 1,
  slide = 0,
  deltaSlide = 0,
  pitchJump = 0,
  pitchJumpTime = 0,
  repeatTime = 0,
  noise = 0,
  modulation = 0,
  bitCrush = 0,
  delay = 0,
  sustainVolume = 1,
  decay = 0,
  tremolo = 0,
]: Tone): Float32Array<ArrayBuffer> {
  const radiansPerHz = CYCLE / SAMPLE_RATE;
  const baseSlide = (500 * slide * radiansPerHz) / SAMPLE_RATE;
  const slideAcceleration =
    (500 * deltaSlide * radiansPerHz) / SAMPLE_RATE ** 2;
  let baseFrequency =
    frequency * (1 + randomness * (Math.random() * 2 - 1)) * radiansPerHz;
  let angularFrequency = baseFrequency;
  let slideSpeed = baseSlide;
  let phase = 0;
  let sample = 0;
  let jumped = false;
  let repeatStart = 0;

  const attackSamples = attack * SAMPLE_RATE || 9;
  const decayEnd = attackSamples + decay * SAMPLE_RATE;
  const sustainEnd = decayEnd + sustain * SAMPLE_RATE;
  const releaseEnd = sustainEnd + release * SAMPLE_RATE;
  const delaySamples = Math.floor(delay * SAMPLE_RATE);
  const repeatSamples = Math.floor(repeatTime * SAMPLE_RATE);
  const crushSamples = Math.max(1, Math.floor(bitCrush * 100));
  const samples = new Float32Array(Math.floor(releaseEnd) + delaySamples);

  for (let index = 0; index < samples.length; index++) {
    if (index % crushSamples === 0) {
      const wave = waveform(shape, phase, curve);
      const curved =
        shape === 5 ? wave : Math.sign(wave) * Math.abs(wave) ** curve;

      let envelope = 0;
      if (index < attackSamples) {
        envelope = index / attackSamples;
      } else if (index < decayEnd) {
        const decayProgress =
          (index - attackSamples) / (decayEnd - attackSamples);
        envelope = 1 - decayProgress * (1 - sustainVolume);
      } else if (index < sustainEnd) {
        envelope = sustainVolume;
      } else if (index < releaseEnd) {
        envelope =
          (sustainVolume * (releaseEnd - index)) / (releaseEnd - sustainEnd);
      }

      if (repeatSamples) {
        envelope *=
          1 - tremolo + tremolo * Math.sin((CYCLE * index) / repeatSamples);
      }
      sample = curved * envelope * volume;
      if (delaySamples) {
        const tail = Math.min(1, (samples.length - index) / delaySamples);
        sample = (sample + tail * (samples[index - delaySamples] ?? 0)) / 2;
      }
    }

    samples[index] = sample;
    slideSpeed += slideAcceleration;
    angularFrequency += slideSpeed;
    const modulationFactor = Math.cos(modulation * radiansPerHz * index);
    const phaseNoise = noise * (((index * index * CYCLE) % 2) - 1);
    phase += angularFrequency * modulationFactor * (1 + phaseNoise);

    if (
      !jumped &&
      pitchJump &&
      index - repeatStart >= pitchJumpTime * SAMPLE_RATE
    ) {
      angularFrequency += pitchJump * radiansPerHz;
      baseFrequency += pitchJump * radiansPerHz;
      jumped = true;
    }
    if (repeatSamples && index - repeatStart >= repeatSamples) {
      angularFrequency = baseFrequency;
      slideSpeed = baseSlide;
      repeatStart = index;
      jumped = false;
    }
  }

  return samples;
}

const subscribers = new Set<() => void>();
const activeSources = new Set<AudioBufferSourceNode>();
const buffers = new Map<SoundName, AudioBuffer>();
const activationEvents = [
  "keydown",
  "pointerdown",
  "pointerup",
  "click",
] as const;
let enabled: boolean | undefined;
let trustedGesture = false;
let audioContext: AudioContext | undefined;
let master: GainNode | undefined;
let resumePending: Promise<void> | undefined;
let generation = 0;
let lastTick = -Infinity;

function isEnabled(): boolean {
  if (typeof window === "undefined") return false;
  if (enabled === undefined) {
    try {
      enabled = window.localStorage.getItem(STORAGE_KEY) === "on";
    } catch {
      enabled = false;
    }
  }
  return enabled;
}

function canPlay(): boolean {
  return typeof document !== "undefined" && !document.hidden && isEnabled();
}

function muteIfNeeded(): void {
  const muted = !canPlay();
  if (master) master.gain.value = muted ? 0 : MASTER_VOLUME;
  if (!muted) return;
  generation++;
  for (const source of activeSources) {
    source.onended = null;
    source.stop();
    source.disconnect();
  }
  activeSources.clear();
}

function updateEnabled(next: boolean): void {
  if (isEnabled() === next) return;
  enabled = next;
  muteIfNeeded();
  for (const subscriber of subscribers) subscriber();
}

function setEnabled(next: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
  } catch {
    // Keep the preference in this tab if storage is unavailable.
  }
  updateEnabled(next);
}

function updateFromStorage(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  try {
    if (event.storageArea !== window.localStorage) return;
    updateEnabled(event.newValue === "on");
  } catch {
    // Storage access can be restricted.
  }
}

function hasGesture(): boolean {
  return trustedGesture && (navigator.userActivation?.hasBeenActive ?? true);
}

function unlockFromGesture(event: Event): void {
  if (!event.isTrusted) return;
  trustedGesture = true;
  if (canPlay() && hasGesture()) unlock();
}

function subscribe(subscriber: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  subscribers.add(subscriber);
  if (subscribers.size === 1) {
    window.addEventListener("storage", updateFromStorage);
    for (const event of activationEvents)
      document.addEventListener(event, unlockFromGesture, true);
  }
  return () => {
    subscribers.delete(subscriber);
    if (subscribers.size > 0) return;
    window.removeEventListener("storage", updateFromStorage);
    for (const event of activationEvents)
      document.removeEventListener(event, unlockFromGesture, true);
  };
}

function unlock(): AudioContext | undefined {
  try {
    if (!audioContext) {
      const AudioContextClass =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const gain = context.createGain();
      gain.gain.value = MASTER_VOLUME;
      gain.connect(context.destination);
      audioContext = context;
      master = gain;
      document.addEventListener("visibilitychange", muteIfNeeded);
    }

    if (audioContext.state !== "running" && !resumePending) {
      // Call resume inside the event handler so Safari can recognize activation.
      resumePending = audioContext
        .resume()
        .catch(() => {})
        .finally(() => {
          resumePending = undefined;
        });
    }
    return audioContext;
  } catch {
    return;
  }
}

function play(name: SoundName): void {
  if (!canPlay() || !hasGesture()) return;
  const context = unlock();
  if (!context || !master) return;
  const startedInGeneration = generation;

  function start(context: AudioContext, destination: GainNode): void {
    if (
      !canPlay() ||
      startedInGeneration !== generation ||
      context.state !== "running"
    )
      return;
    if (name === "tick") {
      const now = performance.now();
      if (now - lastTick < TICK_INTERVAL) return;
      lastTick = now;
    }
    let buffer = buffers.get(name);
    if (!buffer) {
      const samples = zzfxSamples(SOUNDS[name]);
      buffer = context.createBuffer(1, samples.length, SAMPLE_RATE);
      buffer.copyToChannel(samples, 0);
      buffers.set(name, buffer);
    }

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(destination);
    source.onended = () => {
      activeSources.delete(source);
      source.disconnect();
    };
    source.start();
    activeSources.add(source);
  }

  const destination = master;
  if (context.state === "running") {
    start(context, destination);
  } else {
    void resumePending?.then(() => start(context, destination));
  }
}

export const sfx = { play, setEnabled, isEnabled, subscribe };
