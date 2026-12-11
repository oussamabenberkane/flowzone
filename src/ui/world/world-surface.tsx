"use client";
import {
  Component,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { WorldSurfaceProps } from "@/ui/workspace/contracts";
import { readPrefs, subscribePrefs } from "@/ui/a11y/prefs";
import { downgrade, effectiveQuality } from "./world-policy";
import styles from "./world.module.css";

function subscribe(listener: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", listener);
  const off = subscribePrefs(listener);
  return () => {
    media.removeEventListener("change", listener);
    off();
  };
}
function reduced() {
  return readPrefs().motion === "less" || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

class RendererBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Dependency-free SVG/DOM renderer. No engine/3D performance claim; see HANDOFF-03 blocker.
 * Composition replaces, never overlays, the existing hero. Core task controls live outside.
 */
export function WorldSurface(props: WorldSurfaceProps) {
  return (
    <RendererBoundary fallback={props.fallback}>
      <RiverDiorama key={props.snapshot.quality} {...props} />
    </RendererBoundary>
  );
}

function RiverDiorama({ snapshot, onIntent }: WorldSurfaceProps) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [adaptive, setAdaptive] = useState(snapshot.quality);
  const reducedMotion = useSyncExternalStore(subscribe, reduced, () => true);
  const quality = effectiveQuality(adaptive, reducedMotion, snapshot.motion === "still");
  useEffect(() => {
    if (!active || quality === "still" || quality === "low" || snapshot.motion === "still") return;
    let frame = 0,
      previous = 0,
      slow = 0;
    const measure = (now: number) => {
      if (previous) slow = now - previous > 33 ? slow + 1 : Math.max(0, slow - 2);
      previous = now;
      if (slow >= 90) {
        setAdaptive(downgrade(quality, slow));
        return;
      }
      frame = requestAnimationFrame(measure);
    };
    frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [active, quality, snapshot.motion]);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let onScreen = false;
    const sync = () => setActive(onScreen && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return (
    <div
      ref={root}
      className={styles.world}
      data-environment={snapshot.environment}
      data-light={snapshot.light}
      data-moving={
        active && quality !== "still" && quality !== "low" && snapshot.motion !== "still"
      }
    >
      <svg
        className={styles.art}
        viewBox="0 0 1000 500"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect width="1000" height="500" fill="var(--sky)" />
        <circle cx="850" cy="80" r="27" fill="var(--glow)" />
        <path
          d="M50 175 410 45Q460 25 515 48L950 215Q985 235 950 270L591 467Q553 486 506 468L60 272Q15 250 50 225Z"
          fill="var(--earth)"
          transform="translate(0 28)"
        />
        <path
          d="M50 175 410 45Q460 25 515 48L950 215Q985 235 950 270L591 467Q553 486 506 468L60 272Q15 250 50 225Z"
          fill="var(--bank)"
        />
        <path
          d="M490 48C730 144 267 124 366 237S778 310 591 467L480 455C649 331 285 353 250 247S575 125 392 53Z"
          fill="var(--water)"
        />
        <path
          className={styles.current}
          d="M491 89c92 40-168 57-176 121m67 63c76 43 239 56 206 112"
          fill="none"
          stroke="var(--foam)"
          strokeWidth="4"
          strokeDasharray="22 39"
          opacity=".5"
        />
        {[
          [175, 199],
          [211, 217],
          [743, 250],
          [722, 274],
          [417, 389],
          [434, 407],
        ].map(([x, y], i) => (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx={i % 2 ? 13 : 21}
            ry={i % 2 ? 8 : 12}
            fill="var(--stone)"
          />
        ))}
        {[
          [184, 160],
          [791, 268],
          [688, 346],
          [360, 110],
          [310, 334],
        ].map(([x, y], i) => (
          <path
            key={i}
            d={`M${x} ${y}l-9-29m9 29 3-39m-3 39 15-25`}
            fill="none"
            stroke="var(--reed)"
            strokeWidth="4"
            strokeLinecap="round"
          />
        ))}
        {[
          [135, 174],
          [746, 205],
          [809, 225],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M0 15V-54" stroke="var(--earth)" strokeWidth="9" />
            <path d="M-29-10 0-90 30-10 16-14 38 17H-36l21-31Z" fill="var(--tree)" />
          </g>
        ))}
      </svg>
      <ol className={styles.leaves} aria-label="Tasks in chosen plan order">
        {snapshot.tasks.slice(0, 10).map((task, index) => (
          <li
            key={task.id}
            style={{
              left: `${index % 2 ? 62 : 40}%`,
              top: `${15 + Math.floor(index / 2) * 15.5}%`,
            }}
          >
            <button
              type="button"
              aria-pressed={snapshot.selectedTaskId === task.id}
              aria-label={`${index + 1}. ${task.title}. ${task.status === "completed" ? "Completed. " : ""}Open task details`}
              onClick={() => onIntent({ type: "inspectTask", taskId: task.id })}
              data-completed={task.status === "completed"}
            >
              <svg viewBox="0 0 60 44" aria-hidden="true">
                {task.status === "completed" ? (
                  <ellipse cx="30" cy="24" rx="22" ry="13" />
                ) : (
                  <path d="M5 31C8 5 37 6 55 7 53 35 24 42 5 31Z" />
                )}
              </svg>
              <span>{index + 1}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className={styles.caption}>A place for one manageable step.</p>
    </div>
  );
}
