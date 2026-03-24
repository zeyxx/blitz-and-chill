import { describe, it, expect, vi, beforeEach } from "vitest";
import { usePreferencesStore } from "../stores/preferences-store";

// Mock AudioContext as a class
const mockGainNode = {
  gain: {
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  },
  connect: vi.fn(),
};

const createMockOsc = () => ({
  type: "sine" as OscillatorType,
  frequency: {
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  },
  connect: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
});

class MockAudioContext {
  currentTime = 0;
  state: AudioContextState = "running";
  destination = {};
  resume = vi.fn();
  createOscillator = vi.fn(createMockOsc);
  createGain = vi.fn(() => mockGainNode);
}

const mockCtx = new MockAudioContext();
vi.stubGlobal("AudioContext", function () { return mockCtx; });

// Import after mocking
import { playSound } from "../lib/sounds/sound-manager";

describe("sound-manager", () => {
  beforeEach(() => {
    usePreferencesStore.getState().reset();
    vi.clearAllMocks();
    mockCtx.state = "running";
  });

  it("plays move sound when enabled", () => {
    playSound("move");
    expect(mockCtx.createOscillator).toHaveBeenCalled();
    expect(mockCtx.createGain).toHaveBeenCalled();
  });

  it("does not play when sound is disabled", () => {
    usePreferencesStore.getState().setSoundEnabled(false);
    playSound("move");
    expect(mockCtx.createOscillator).not.toHaveBeenCalled();
  });

  it("does not play when volume is 0", () => {
    usePreferencesStore.getState().setSoundVolume(0);
    playSound("move");
    expect(mockCtx.createOscillator).not.toHaveBeenCalled();
  });

  it("plays all 6 sound effects without error", () => {
    const effects = ["move", "capture", "check", "castle", "illegal", "gameEnd"] as const;
    for (const effect of effects) {
      vi.clearAllMocks();
      playSound(effect);
      expect(mockCtx.createGain).toHaveBeenCalled();
    }
  });

  it("resumes audio context when suspended", () => {
    mockCtx.state = "suspended";
    playSound("move");
    expect(mockCtx.resume).toHaveBeenCalled();
  });

  it("respects volume setting", () => {
    usePreferencesStore.getState().setSoundVolume(50);
    playSound("move");
    // move sound: gain.setValueAtTime(0.3 * volume, now), volume = 50/100 = 0.5
    expect(mockGainNode.gain.setValueAtTime).toHaveBeenCalledWith(
      expect.closeTo(0.15, 2),
      expect.any(Number),
    );
  });
});
