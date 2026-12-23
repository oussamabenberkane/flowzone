"use client";

import { useEffect, useRef } from "react";
import { Boat } from "@/ui/river/boat";
import river from "@/ui/river/river.module.css";
import styles from "./quit.module.css";

const WIDTH = 1000;
const HEIGHT = 420;
const CREST = 500;
/** A wave climbs slowly and falls away faster. */
const RISE = 215;
const FALL = 145;
/** How far from each side the boat starts and lands, in pixels. */
const SHORE = 52;

/** One breath: four seconds in, six seconds out. */
export const BREATH_IN_MS = 4000;
export const BREATH_MS = 10_000;

const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** 0 with empty lungs, 1 with full ones. */
function breathAt(elapsed: number): number {
  const t = elapsed % BREATH_MS;
  return t < BREATH_IN_MS
    ? ease(t / BREATH_IN_MS)
    : 1 - ease((t - BREATH_IN_MS) / (BREATH_MS - BREATH_IN_MS));
}

/** The height of the water at `x`: one wave in the middle, with ripples drifting over it. */
function surface(x: number, breath: number, drift: number): number {
  const spread = x < CREST ? RISE : FALL;
  const wave = Math.exp(-((x - CREST) ** 2) / (2 * spread ** 2));
  const ripples = 5 * Math.sin(x / 34 - drift) + 3 * Math.sin(x / 19 + drift * 0.7);
  return 330 - breath * 12 - (185 + breath * 22) * wave + ripples;
}

function waterPath(breath: number, drift: number, drop: number): string {
  // Drawn past both sides, so the outline never shows as a line down the edge.
  let path = `M-20 ${HEIGHT + 20}`;
  for (let x = -20; x <= WIDTH + 20; x += 10)
    path += `L${x} ${(surface(x, breath, drift) + drop).toFixed(1)}`;
  return `${path}L${WIDTH + 20} ${HEIGHT + 20}Z`;
}

/**
 * The urge as one wave: it rises, it peaks, it passes, and the boat rides over it while the timer
 * runs. The water swells with each breath. Drawn straight to the DOM, so nothing re-renders.
 */
export function UrgeWave({ startedAt, totalMs }: { startedAt: number; totalMs: number }) {
  const back = useRef<SVGPathElement>(null);
  const front = useRef<SVGPathElement>(null);
  const boat = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const still =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.motion === "less";
    let frame = 0;

    function draw() {
      const elapsed = Date.now() - startedAt;
      const breath = still ? 0 : breathAt(elapsed);
      const progress = Math.min(1, elapsed / totalMs);
      const drift = still ? 0 : elapsed / 1400;
      back.current?.setAttribute("d", waterPath(breath, drift, 0));
      front.current?.setAttribute("d", waterPath(breath * 0.6, 2 - drift, 46));
      const float = boat.current;
      const stage = float?.parentElement;
      if (float && stage) {
        const scaleX = stage.clientWidth / WIDTH;
        const scaleY = stage.clientHeight / HEIGHT;
        const left = SHORE + progress * (stage.clientWidth - SHORE * 2);
        const x = left / scaleX;
        const reach = 24 / scaleX;
        const level = (at: number) => surface(at, breath, drift) * scaleY;
        const slope = (level(x + reach) - level(x - reach)) / 48;
        // A boat leans with the water but never tips over on a steep, narrow screen.
        const lean = Math.max(-24, Math.min(24, (Math.atan(slope) * 180) / Math.PI));
        float.style.transform = `translate(${left}px, ${level(x)}px) rotate(${lean}deg)`;
      }
    }

    draw();
    if (still) {
      const timer = window.setInterval(draw, 5000);
      return () => window.clearInterval(timer);
    }
    const loop = () => {
      draw();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [startedAt, totalMs]);

  return (
    <div className={`${river.palette} ${styles.wave}`} aria-hidden="true">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" focusable="false">
        <path ref={back} fill="var(--world-water)" stroke="var(--world-foam)" />
        <path ref={front} fill="var(--world-deep)" />
      </svg>
      <div ref={boat} className={styles.boat}>
        <Boat />
      </div>
    </div>
  );
}
