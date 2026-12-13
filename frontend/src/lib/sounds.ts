/**
 * Interface sounds, synthesised with the Web Audio API (no audio files).
 * Engine and the sounds used here are from Bencho by Lorenzo Cabra
 * (https://bencho.dev, MIT; see THIRD_PARTY_NOTICES.md).
 *
 * Browsers only allow audio after a user gesture, so these are only
 * played in response to clicks (booking, top-ups, door scans).
 */
import { useSyncExternalStore } from 'react';

type Note = {
  hz: number;
  to?: number;
  glide?: number;
  ms: number;
  gain?: number;
  wave?: OscillatorType;
  cut?: number;
  at?: number;
  atk?: number;
  noise?: 'bandpass' | 'lowpass';
  q?: number;
};

const SOUNDS = {
  /** Tick · selection: chips, tabs, small toggles. */
  tick: [
    { hz: 196, to: 130, ms: 150, gain: 0.07, wave: 'sine', cut: 900 },
  ],
  /** Paid · feedback: money moved (booking, top-up). */
  paid: [
    { hz: 587, ms: 170, gain: 0.05, wave: 'sine', cut: 2600, atk: 5 },
    { hz: 880, ms: 460, gain: 0.046, wave: 'sine', cut: 2800, atk: 6, at: 95 },
    { hz: 1760, ms: 300, gain: 0.009, wave: 'sine', atk: 8, at: 100 },
  ],
  /** Landed · feedback: a ticket admitted at the door. */
  landed: [
    { hz: 330, to: 620, ms: 120, gain: 0.018, wave: 'triangle', cut: 1400, atk: 30 },
    { hz: 784, ms: 120, gain: 0.04, wave: 'sine', cut: 2600, atk: 4, at: 70 },
    { hz: 1047, ms: 130, gain: 0.04, wave: 'sine', cut: 2800, atk: 4, at: 140 },
    { hz: 1319, ms: 520, gain: 0.044, wave: 'sine', cut: 3000, atk: 5, at: 210 },
    { hz: 2638, ms: 320, gain: 0.007, wave: 'sine', atk: 8, at: 215 },
  ],
  /** Buzz · feedback: refused or failed. */
  buzz: [
    { hz: 344, to: 239, ms: 24, gain: 0.048, wave: 'triangle', cut: 1100, atk: 7 },
  ],
  /** Beacon · notification: seats are being held for you. */
  beacon: [
    { hz: 2500, ms: 5, gain: 0.029, noise: 'lowpass', q: -3, atk: 1 },
    { hz: 880, ms: 602, gain: 0.026, atk: 3 },
    { hz: 2428.8, ms: 283, gain: 0.0077, atk: 3 },
    { hz: 4752, ms: 172, gain: 0.0026, atk: 3 },
    { hz: 882, ms: 573, gain: 0.014, atk: 3 },
    { hz: 1318.51, ms: 562, gain: 0.02, atk: 3 },
    { hz: 3639.1, ms: 264, gain: 0.0059, atk: 3 },
  ],
} satisfies Record<string, Note[]>;

export type SoundName = keyof typeof SOUNDS;

const STORAGE_KEY = 'stubs.sounds';
let enabled = readEnabled();
const listeners = new Set<() => void>();

function readEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundsEnabled(on: boolean): void {
  enabled = on;
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    /* preference just won't persist */
  }
  listeners.forEach((l) => l());
}

/** Whether interface sounds are on (persisted per browser). */
export function useSoundsEnabled(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => enabled,
  );
}

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function schedule(c: AudioContext, notes: readonly Note[], when: number): void {
  for (const n of notes) {
    const t0 = when + (n.at ?? 0) / 1000;
    const t1 = t0 + n.ms / 1000;
    const tg = n.glide ? t0 + n.glide / 1000 : t1;
    let src: AudioScheduledSourceNode;
    let head: AudioNode;
    if (n.noise) {
      if (!noise) {
        noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const s = c.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      const f = c.createBiquadFilter();
      f.type = n.noise;
      f.frequency.setValueAtTime(n.hz, t0);
      if (n.q !== undefined) f.Q.value = n.q;
      s.connect(f);
      src = s;
      head = f;
    } else {
      const o = c.createOscillator();
      o.type = n.wave ?? 'sine';
      o.frequency.setValueAtTime(n.hz, t0);
      if (n.to) o.frequency.exponentialRampToValueAtTime(n.to, tg);
      src = o;
      head = o;
    }
    // Nothing starts at full gain: that would click.
    const g = c.createGain();
    const atk = Math.min((n.atk ?? 4) / 1000, (n.ms / 1000) * 0.6);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(n.gain ?? 0.05, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t1);
    let tail: AudioNode = head;
    if (n.cut) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = n.cut;
      head.connect(f);
      tail = f;
    }
    tail.connect(g).connect(c.destination);
    src.start(t0);
    src.stop(t1 + 0.02);
  }
}

/** Plays a sound if sounds are enabled and the browser supports Web Audio. */
export function play(name: SoundName): void {
  if (!enabled || typeof window === 'undefined' || typeof window.AudioContext !== 'function') return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    schedule(ctx, SOUNDS[name], ctx.currentTime + 0.005);
  } catch {
    /* audio is a nicety; never let it break an action */
  }
}
