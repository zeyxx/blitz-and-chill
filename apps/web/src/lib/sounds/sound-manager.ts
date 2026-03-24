"use client";

import { usePreferencesStore } from "@/stores/preferences-store";

export type SoundEffect =
  | "move"
  | "capture"
  | "check"
  | "castle"
  | "illegal"
  | "gameEnd";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  // Resume if suspended (autoplay policy)
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function getGain(): number {
  const { soundEnabled, soundVolume } = usePreferencesStore.getState();
  if (!soundEnabled) return 0;
  return soundVolume / 100;
}

/**
 * Synthesize a sound using Web Audio API.
 * All sounds are minimal, felt-like — unique Blitz & Chill identity.
 */
function synthesize(effect: SoundEffect): void {
  const volume = getGain();
  if (volume === 0) return;

  const ctx = getAudioContext();
  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.connect(ctx.destination);

  switch (effect) {
    case "move": {
      // Soft felt slide — short noise burst with envelope
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
      gain.gain.setValueAtTime(0.3 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.1);
      break;
    }

    case "capture": {
      // Muted tap — two layered oscillators
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(300, now);
      osc1.frequency.exponentialRampToValueAtTime(100, now + 0.1);
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(150, now);
      gain.gain.setValueAtTime(0.4 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc1.connect(gain);
      osc2.connect(gain);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.15);
      osc2.stop(now + 0.15);
      break;
    }

    case "check": {
      // Alert ping — rising two-note
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.08);
      gain.gain.setValueAtTime(0.3 * volume, now);
      gain.gain.setValueAtTime(0.25 * volume, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.2);
      break;
    }

    case "castle": {
      // Double slide — two sequential tones
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(200, now);
      osc1.frequency.exponentialRampToValueAtTime(160, now + 0.07);
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(240, now + 0.08);
      osc2.frequency.exponentialRampToValueAtTime(180, now + 0.15);
      gain.gain.setValueAtTime(0.3 * volume, now);
      gain.gain.setValueAtTime(0.25 * volume, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc1.connect(gain);
      osc2.connect(gain);
      osc1.start(now);
      osc1.stop(now + 0.08);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.18);
      break;
    }

    case "illegal": {
      // Low buzz — brief dissonance
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(80, now);
      gain.gain.setValueAtTime(0.15 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.12);
      break;
    }

    case "gameEnd": {
      // Single piano-like note — clean sine with decay
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now); // C5
      gain.gain.setValueAtTime(0.35 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.6);
      break;
    }
  }
}

/** Haptic feedback patterns per effect (ms). Null = no vibration. */
const HAPTIC_PATTERNS: Record<SoundEffect, number[] | null> = {
  move: [10],
  capture: [15, 30, 15],
  check: [20, 40, 20],
  castle: [10, 20, 10],
  illegal: [30, 20, 30],
  gameEnd: [20, 40, 20, 40, 20],
};

function triggerHaptic(effect: SoundEffect): void {
  const pattern = HAPTIC_PATTERNS[effect];
  if (pattern && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
}

export function playSound(effect: SoundEffect): void {
  if (typeof window === "undefined") return;
  try {
    synthesize(effect);
    triggerHaptic(effect);
  } catch {
    // Audio/Vibration API may not be available — fail silently
  }
}
