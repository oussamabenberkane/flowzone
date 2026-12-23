"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { pulseFocusSession, startFocusSession } from "@/ui/api/workspace";
import { invalidate } from "@/ui/data/query";
import { useWorkspacePresence } from "@/ui/world/use-workspace-presence";
import { FocusRecorder } from "./focus-recorder";
import { SessionClock, type ClockState } from "./session-clock";

export function useFocusSession(taskId: string, minutes: number, collection: boolean) {
  useWorkspacePresence("focus");
  const [clock] = useState(() => new SessionClock(minutes * 60_000));
  const [view, setView] = useState<{ state: ClockState; elapsed: number }>({
    state: "off",
    elapsed: 0,
  });
  const [recordingError, setRecordingError] = useState(false);
  const recorder = useRef<FocusRecorder | null>(null);
  const optedIn = useRef(collection);
  const publish = () => setView({ state: clock.state, elapsed: clock.elapsed });

  const send = useEffectEvent((action: "pulse" | "pause" | "end") => {
    if (optedIn.current)
      void recorder.current?.send(action, clock.elapsed, document.visibilityState === "visible");
  });
  useEffect(() => {
    optedIn.current = collection;
    // A mid-session opt-in starts only on the next explicit Start/Resume.
    if (!collection && recorder.current) {
      void recorder.current.send("pause", clock.elapsed, false);
      recorder.current = null;
    }
  }, [collection, clock]);

  useEffect(() => {
    const touch = () => {
      const wasRunning = clock.state === "running";
      clock.touch(performance.now());
      if (wasRunning && clock.state !== "running") send(clock.state === "ended" ? "end" : "pause");
      setView({ state: clock.state, elapsed: clock.elapsed });
    };
    const hidden = () => {
      if (document.visibilityState === "visible") return;
      clock.pause(performance.now());
      setView({ state: clock.state, elapsed: clock.elapsed });
      send("pause");
    };
    const leave = () => {
      clock.pause(performance.now());
      send("pause");
    };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", leave);
    // Only an ephemeral timestamp; no keys, targets, contents or interaction events are stored/sent.
    document.addEventListener("pointerdown", touch, { passive: true });
    document.addEventListener("focusin", touch);
    let lastPulse = performance.now();
    const timer = window.setInterval(() => {
      const wasRunning = clock.state === "running";
      const now = performance.now();
      clock.tick(now);
      if (wasRunning) {
        setView({ state: clock.state, elapsed: clock.elapsed });
        if (clock.state !== "running") send(clock.state === "ended" ? "end" : "pause");
        else if (now - lastPulse >= 15_000) {
          lastPulse = now;
          send("pulse");
        }
      } else lastPulse = now;
    }, 250);
    return () => {
      leave();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("pointerdown", touch);
      document.removeEventListener("focusin", touch);
    };
  }, [clock]);

  function resume() {
    if (document.visibilityState !== "visible") return;
    clock.resume(performance.now());
    if (collection && !recorder.current) {
      recorder.current = new FocusRecorder(
        crypto.randomUUID(),
        taskId,
        { start: startFocusSession, pulse: pulseFocusSession },
        () => setRecordingError(true),
        () => void invalidate("workspace-insights:"),
      );
    }
    if (collection) void recorder.current?.send("resume", clock.elapsed, true);
    publish();
  }
  function pause() {
    clock.pause(performance.now());
    if (collection) void recorder.current?.send("pause", clock.elapsed, true);
    publish();
  }
  function end() {
    clock.end(performance.now());
    if (collection)
      void recorder.current?.send("end", clock.elapsed, document.visibilityState === "visible");
    publish();
  }
  function reset() {
    recorder.current = null;
    clock.reset();
    setRecordingError(false);
    publish();
  }
  return { ...view, duration: clock.duration, resume, pause, end, reset, recordingError };
}
