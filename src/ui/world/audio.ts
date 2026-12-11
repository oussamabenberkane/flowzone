"use client";
export type AudioBus = "master" | "ambience" | "effects" | "companion";
export type BusSetting = { muted: boolean; volume: number };
/** One gesture-unlocked device context. No asset download, narration or voice synthesis. */
class WorldAudio {
  private context: AudioContext | null = null;
  private buses: Partial<Record<AudioBus, GainNode>> = {};
  private source: OscillatorNode | null = null;
  private settings: Record<AudioBus, BusSetting> = {
    master: { muted: true, volume: 0 },
    ambience: { muted: false, volume: 0.12 },
    effects: { muted: true, volume: 0 },
    companion: { muted: true, volume: 0 },
  };
  private listeners = new Set<() => void>();
  private hidden = () => {
    if (document.visibilityState !== "visible") void this.context?.suspend().catch(() => {});
  };
  getSettings = () => this.settings;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  configure(bus: AudioBus, patch: Partial<BusSetting>) {
    const old = this.settings[bus];
    this.settings = {
      ...this.settings,
      [bus]: { ...old, ...patch, volume: Math.max(0, Math.min(1, patch.volume ?? old.volume)) },
    };
    const next = this.settings[bus];
    if (this.context && this.buses[bus])
      this.buses[bus]!.gain.setTargetAtTime(
        next.muted ? 0 : next.volume,
        this.context.currentTime,
        0.05,
      );
    for (const fn of this.listeners) fn();
  }
  /** Call directly from a click; returning to the tab never resumes sound automatically. */
  async unlock() {
    try {
      if (document.visibilityState !== "visible") return false;
      if (!this.context) {
        this.context = new AudioContext();
        for (const bus of ["master", "ambience", "effects", "companion"] as const) {
          this.buses[bus] = this.context.createGain();
          const setting = this.settings[bus];
          this.buses[bus]!.gain.value = setting.muted ? 0 : setting.volume;
        }
        this.buses.master!.connect(this.context.destination);
        for (const bus of ["ambience", "effects", "companion"] as const)
          this.buses[bus]!.connect(this.buses.master!);
        this.source = this.context.createOscillator();
        this.source.type = "sine";
        this.source.frequency.value = 146.83;
        this.source.connect(this.buses.ambience!);
        this.source.start();
        document.addEventListener("visibilitychange", this.hidden);
      }
      await this.context.resume();
      return this.context.state === "running";
    } catch {
      await this.dispose();
      return false;
    }
  }
  async suspend() {
    try {
      await this.context?.suspend();
    } catch {}
  }
  async dispose() {
    document.removeEventListener("visibilitychange", this.hidden);
    this.source?.stop();
    this.source?.disconnect();
    this.source = null;
    for (const node of Object.values(this.buses)) node.disconnect();
    this.buses = {};
    const old = this.context;
    this.context = null;
    try {
      await old?.close();
    } catch {}
  }
}
export const worldAudio = new WorldAudio();
