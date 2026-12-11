import { test } from "node:test";
import assert from "node:assert/strict";
import { worldAudio } from "./audio";

test("audio is gesture-created, zero survives configuration, hidden suspends, blocked audio is isolated", async () => {
  let created = 0,
    suspended = 0,
    closed = 0;
  const listeners = new Map<string, () => void>();
  const fakeDocument = {
    visibilityState: "visible",
    addEventListener: (name: string, fn: () => void) => listeners.set(name, fn),
    removeEventListener: (name: string) => listeners.delete(name),
  };
  const gains: number[] = [];
  class FakeAudioContext {
    state = "suspended";
    currentTime = 0;
    destination = {};
    constructor() {
      created++;
    }
    createGain() {
      return {
        gain: { value: 0, setTargetAtTime: (v: number) => gains.push(v) },
        connect: () => {},
        disconnect: () => {},
      };
    }
    createOscillator() {
      return {
        type: "sine",
        frequency: { value: 0 },
        connect: () => {},
        start: () => {},
        stop: () => {},
        disconnect: () => {},
      };
    }
    async resume() {
      this.state = "running";
    }
    async suspend() {
      suspended++;
      this.state = "suspended";
    }
    async close() {
      closed++;
    }
  }
  Object.defineProperty(globalThis, "document", { value: fakeDocument, configurable: true });
  Object.defineProperty(globalThis, "AudioContext", {
    value: FakeAudioContext,
    configurable: true,
  });
  try {
    assert.equal(created, 0);
    assert.equal(worldAudio.getSettings().master.volume, 0);
    assert.equal(await worldAudio.unlock(), true);
    assert.equal(await worldAudio.unlock(), true);
    assert.equal(created, 1);
    worldAudio.configure("master", { muted: false });
    assert.equal(gains.at(-1), 0);
    worldAudio.configure("effects", { volume: 0.5 });
    assert.equal(gains.at(-1), 0);
    fakeDocument.visibilityState = "hidden";
    listeners.get("visibilitychange")!();
    assert.equal(suspended, 1);
    assert.equal(await worldAudio.unlock(), false);
    await worldAudio.dispose();
    assert.equal(closed, 1);
    assert.equal(listeners.size, 0);
    fakeDocument.visibilityState = "visible";
    Object.defineProperty(globalThis, "AudioContext", {
      value: class {
        constructor() {
          throw new Error("blocked");
        }
      },
      configurable: true,
    });
    assert.equal(await worldAudio.unlock(), false);
  } finally {
    await worldAudio.dispose();
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "AudioContext");
  }
});
