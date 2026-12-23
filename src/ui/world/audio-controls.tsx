"use client";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { worldAudio, type AudioBus } from "./audio";
import styles from "./audio.module.css";
const initial = worldAudio.getSettings();
export function WorldAudioControls() {
  const id = useId();
  const settings = useSyncExternalStore(
    worldAudio.subscribe,
    worldAudio.getSettings,
    () => initial,
  );
  const [problem, setProblem] = useState(false);
  useEffect(
    () => () => {
      void worldAudio.dispose();
    },
    [],
  );
  return (
    <details className={styles.controls}>
      <summary>Sound controls (off until you enable them)</summary>
      <p>
        Optional quiet tone. Returning to this tab keeps sound paused until you enable it again.
      </p>
      <button
        type="button"
        onClick={async () => {
          const ready = await worldAudio.unlock();
          setProblem(!ready);
          // Enabling never changes volume, including a chosen zero.
          if (ready) worldAudio.configure("master", { muted: false });
        }}
      >
        Enable / resume sound
      </button>
      {(["master", "ambience", "effects", "companion"] as AudioBus[]).map((bus) => (
        <fieldset key={bus}>
          <legend>{bus === "master" ? "All sound" : bus[0].toUpperCase() + bus.slice(1)}</legend>
          <label>
            <input
              type="checkbox"
              checked={settings[bus].muted}
              onChange={(e) => worldAudio.configure(bus, { muted: e.target.checked })}
            />{" "}
            Mute
          </label>
          <label htmlFor={`${id}-${bus}`}>Volume {Math.round(settings[bus].volume * 100)}%</label>
          <input
            id={`${id}-${bus}`}
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={settings[bus].volume}
            onChange={(e) => worldAudio.configure(bus, { volume: Number(e.target.value) })}
          />
        </fieldset>
      ))}
      {problem ? (
        <p role="status">Sound is unavailable. Your timer and task controls still work.</p>
      ) : null}
    </details>
  );
}
