export type SfxName = "move" | "rotate" | "lock" | "pop" | "levelup" | "gameover";

const BGM_STEP_MS = 220;
const MASTER_LEVEL = 0.7;

type WindowWithWebkit = Window & { webkitAudioContext?: typeof AudioContext };

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const w = window as WindowWithWebkit;
  return window.AudioContext ?? w.webkitAudioContext ?? null;
}

const BASS_PATTERN: (number | null)[] = [
  65.41, null, 65.41, null, 98.0, null, 65.41, null,
  87.31, null, 87.31, null, 130.81, null, 98.0, null,
];

const MELODY_PATTERN: (number | null)[] = [
  523.25, null, 659.25, null, 783.99, null, 659.25, null,
  698.46, null, 880.0, null, 1046.5, null, 880.0, null,
];

export class AudioController {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;
  private bgmHandle: ReturnType<typeof setInterval> | null = null;
  private bgmStep = 0;
  private bgmRequested = false;
  private listeners = new Set<(muted: boolean) => void>();

  ensure = async (): Promise<void> => {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        try {
          await this.ctx.resume();
        } catch {
          /* ignore */
        }
      }
      return;
    }
    const Ctor = getAudioContextCtor();
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : MASTER_LEVEL;
      this.master.connect(this.ctx.destination);
      if (this.bgmRequested && !this.bgmHandle) this.startBgmInternal();
    } catch {
      this.ctx = null;
    }
  };

  isMuted = (): boolean => this.muted;

  subscribe = (fn: (muted: boolean) => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  toggleMuted = (): boolean => {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : MASTER_LEVEL;
    for (const fn of this.listeners) fn(this.muted);
    return this.muted;
  };

  playSfx = (name: SfxName, intensity = 1): void => {
    if (!this.ctx || !this.master || this.muted) return;
    switch (name) {
      case "move":
        this.tone({ freq: 320, type: "square", duration: 0.04, level: 0.06 });
        break;
      case "rotate":
        this.tone({ freq: 520, type: "triangle", duration: 0.05, level: 0.08 });
        this.tone({ freq: 780, type: "triangle", duration: 0.06, level: 0.06, delay: 0.03 });
        break;
      case "lock":
        this.tone({ freq: 130, type: "sine", duration: 0.12, level: 0.18 });
        this.tone({ freq: 90, type: "triangle", duration: 0.18, level: 0.1, delay: 0.01 });
        break;
      case "pop": {
        const base = Math.min(1760, 660 * Math.pow(1.12, Math.max(0, intensity - 1)));
        this.tone({ freq: base, type: "triangle", duration: 0.18, level: 0.14 });
        this.tone({ freq: base * 1.5, type: "sine", duration: 0.14, level: 0.08, delay: 0.02 });
        this.tone({ freq: base * 2, type: "sine", duration: 0.1, level: 0.05, delay: 0.04 });
        break;
      }
      case "levelup": {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) =>
          this.tone({ freq: f, type: "triangle", duration: 0.18, level: 0.12, delay: i * 0.06 }),
        );
        break;
      }
      case "gameover": {
        const notes = [659.25, 523.25, 415.3, 329.63];
        notes.forEach((f, i) =>
          this.tone({
            freq: f,
            type: "sawtooth",
            duration: 0.32,
            level: 0.13,
            delay: i * 0.18,
          }),
        );
        break;
      }
    }
  };

  startBgm = (): void => {
    this.bgmRequested = true;
    if (!this.ctx) return;
    if (this.bgmHandle) return;
    this.startBgmInternal();
  };

  stopBgm = (): void => {
    this.bgmRequested = false;
    if (this.bgmHandle) {
      clearInterval(this.bgmHandle);
      this.bgmHandle = null;
    }
  };

  dispose = (): void => {
    this.stopBgm();
    this.listeners.clear();
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {
        /* ignore */
      }
      this.ctx = null;
      this.master = null;
    }
  };

  private startBgmInternal() {
    this.bgmStep = 0;
    this.bgmHandle = setInterval(() => this.tickBgm(), BGM_STEP_MS);
  }

  private tickBgm() {
    if (!this.ctx || !this.master || this.muted) return;
    const idx = this.bgmStep % BASS_PATTERN.length;
    const bass = BASS_PATTERN[idx];
    const mel = MELODY_PATTERN[idx];
    if (bass !== null) {
      this.tone({
        freq: bass,
        type: "triangle",
        duration: BGM_STEP_MS / 1000,
        level: 0.06,
        attack: 0.01,
        release: BGM_STEP_MS / 1000,
      });
    }
    if (mel !== null) {
      this.tone({
        freq: mel,
        type: "sine",
        duration: BGM_STEP_MS / 1000,
        level: 0.04,
        attack: 0.005,
        release: BGM_STEP_MS / 1000 - 0.02,
      });
    }
    this.bgmStep++;
  }

  private tone(opts: {
    freq: number;
    type: OscillatorType;
    duration: number;
    attack?: number;
    release?: number;
    level?: number;
    delay?: number;
  }) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + (opts.delay ?? 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = opts.type;
    osc.frequency.value = opts.freq;
    const peak = opts.level ?? 0.12;
    const attack = opts.attack ?? 0.005;
    const release = opts.release ?? opts.duration;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + release);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + attack + release + 0.05);
  }
}
