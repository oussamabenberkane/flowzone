"use client";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { worldAudio, type AudioBus } from "./audio";
import { ToggleField } from "@/ui/primitives";
import styles from "./audio.module.css";
const initial = worldAudio.getSettings();
const NAMES: Record<AudioBus, string> = {
  master: "Volume",
  ambience: "Water",
  effects: "Effects",
  companion: "Companion",
};

export function WorldAudioControls() {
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
    <div className="fz-stack">
      <ToggleField
        label="Quiet river sound"
        hint="Off until you turn it on, and again each time you come back to this tab."
        checked={!settings.master.muted}
        onChange={async (on) => {
          if (!on) return worldAudio.configure("master", { muted: true });
          const ready = await worldAudio.unlock();
          setProblem(!ready);
          // Turning it on never changes the volume, including a chosen zero.
          if (ready) worldAudio.configure("master", { muted: false });
        }}
      />
      {settings.master.muted ? null : (
        <>
          <Volume bus="master" />
          <details className="fz-fold">
            <summary>Each sound</summary>
            <Volume bus="ambience" />
            <Volume bus="effects" />
            <Volume bus="companion" />
          </details>
        </>
      )}
      {problem ? <p role="status">Sound is unavailable in this browser.</p> : null}
    </div>
  );
}

function Volume({ bus }: { bus: AudioBus }) {
  const id = useId();
  const setting = useSyncExternalStore(worldAudio.subscribe, worldAudio.getSettings, () => initial)[
    bus
  ];
  return (
    <div className={styles.bus}>
      <label htmlFor={id}>{NAMES[bus]}</label>
      <input
        id={id}
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={setting.volume}
        onChange={(event) => worldAudio.configure(bus, { volume: Number(event.target.value) })}
      />
      {bus === "master" ? null : (
        <label className="fz-check">
          <input
            type="checkbox"
            checked={!setting.muted}
            onChange={(event) => worldAudio.configure(bus, { muted: !event.target.checked })}
          />
          On
        </label>
      )}
    </div>
  );
}
