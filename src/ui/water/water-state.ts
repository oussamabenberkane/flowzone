/**
 * What the rest of the app may tell the water. Tiny on purpose: the renderer loads later and may
 * never load at all, so nothing here depends on it and nobody waits for it.
 */
import { useSyncExternalStore } from "react";
import type { CourseName } from "@/ui/river/course";

/** The river scene on Today: where the waterline crosses the page, and which river to fill. */
export interface WaterScene {
  /** The box that shows the course, one scene width wide. */
  element: HTMLElement;
  course: CourseName;
}

let scene: WaterScene | null = null;
let nightChoice: boolean | null = null;
const listeners = new Set<() => void>();
const announce = () => listeners.forEach((listener) => listener());

export function subscribeWater(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const readWaterScene = () => scene;

/** Returns the undo, so an effect can register a scene and let go of only its own. */
export function showWaterScene(next: WaterScene): () => void {
  scene = next;
  announce();
  return () => {
    if (scene !== next) return;
    scene = null;
    announce();
  };
}

/** Moonlight flipped by hand. Lasts for this visit; null follows the account setting. */
export function setNightChoice(night: boolean): void {
  nightChoice = night;
  announce();
}
const readNightChoice = () => nightChoice;
export function useNightChoice(): boolean | null {
  return useSyncExternalStore(subscribeWater, readNightChoice, () => null);
}

export const SPLASH_EVENT = "flowzone:splash";

/** A task was finished: one wide ring spreads from wherever the person acted. */
export function splash(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SPLASH_EVENT));
}
