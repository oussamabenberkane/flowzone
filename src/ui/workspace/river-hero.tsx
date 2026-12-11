"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/ui/primitives";
import { readPrefs, subscribePrefs } from "@/ui/a11y/prefs";
import type { WorldSurfaceProps } from "./contracts";
import styles from "./river-hero.module.css";

const LANDINGS = [
  [59, 27],
  [48, 43],
  [35, 59],
  [38, 74],
  [55, 87],
  [64, 73],
  [52, 62],
  [58, 52],
  [67, 42],
  [71, 29],
];

function subscribeMotion(listener: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", listener);
  const unsubscribe = subscribePrefs(listener);
  return () => {
    media.removeEventListener("change", listener);
    unsubscribe();
  };
}
function reducedMotion() {
  return (
    readPrefs().motion === "less" || window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}
function documentVisible() {
  return document.visibilityState === "visible";
}

/** Immediate SVG/DOM river enhancement. 03 may reuse this as the lazy 3D renderer fallback.
 * Task identity/order stays in the query cache. Leaf selection is disposable presentation.
 */
export function RiverHero({
  snapshot,
  onIntent,
  fallback,
  detail = "A little room to move.",
}: WorldSurfaceProps & { detail?: string }) {
  const id = useId();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [visible, setVisible] = useState(true);
  const [moving, setMoving] = useState(false);
  const [night, setNight] = useState(snapshot.light === "night");
  const reduced = useSyncExternalStore(subscribeMotion, reducedMotion, () => true);
  const documentActive = useSyncExternalStore(subscribeVisibility, documentVisible, () => false);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(scene);
    return () => observer.disconnect();
  }, [visible]);
  const selected =
    snapshot.tasks.find((task) => task.id === selectedId) ??
    snapshot.tasks.find((task) => task.id === snapshot.selectedTaskId) ??
    snapshot.tasks.find((task) => task.status !== "completed") ??
    snapshot.tasks[0];
  const complete = snapshot.tasks.filter((task) => task.status === "completed").length;

  return (
    <section className={styles.hero} aria-labelledby={`${id}-title`}>
      <header className={styles.heading}>
        <div>
          <h1 id={`${id}-title`}>Today</h1>
          <p>{detail}</p>
        </div>
        <Button
          small
          variant="line"
          onClick={() => setVisible(!visible)}
          aria-expanded={visible}
          aria-controls={`${id}-scene`}
        >
          {visible ? "Hide river" : "Show river"}
        </Button>
      </header>
      <div className={styles.bank} data-night={night}>
        {visible ? (
          <div
            className={styles.scene}
            id={`${id}-scene`}
            ref={sceneRef}
            data-moving={moving && !reduced && documentActive && onScreen}
          >
            <svg
              className={styles.landscape}
              viewBox="0 0 1000 500"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <rect width="1000" height="500" fill="var(--world-sky)" />
              <circle cx="826" cy="80" r="29" fill="var(--world-moon)" />
              <path
                d="M0 132 110 79l84 47 99-79 110 79 85-53 104 66 128-53 140 56 140-52v410H0Z"
                fill="var(--world-far)"
              />
              <path
                d="M0 181c130-100 234 38 376-10S591 84 734 157s180-10 266-32v375H0Z"
                fill="var(--world-land)"
              />
              <path
                d="M580-20c-5 100 139 95 34 171S223 231 267 331s312 81 330 189"
                stroke="var(--world-bank-shadow)"
                strokeWidth="228"
                fill="none"
              />
              <path
                d="M580-20c-5 100 139 95 34 171S223 231 267 331s312 81 330 189"
                stroke="var(--world-bank)"
                strokeWidth="211"
                fill="none"
              />
              <path
                d="M580-20c-5 100 139 95 34 171S223 231 267 331s312 81 330 189"
                stroke="var(--world-water)"
                strokeWidth="176"
                fill="none"
              />
              <path
                d="M604 0c0 89 115 93 15 167S256 248 290 322s296 86 321 178"
                stroke="var(--world-shallows)"
                strokeWidth="29"
                opacity=".4"
                fill="none"
              />
              <g
                className={styles.current}
                fill="none"
                stroke="var(--world-foam)"
                strokeWidth="2"
                strokeLinecap="round"
                opacity=".45"
              >
                <path d="M579 71c17 9 32 11 47 9m-68 107-55 20m-140 43-27 12m-46 70 21 14m129 63 42 11m72 35 19 16" />
                <path d="m586 39 14 6m-158 184-31 9m-141 59 2 12m84 68 30 10m145 64 23 14" />
              </g>
              <path
                d="M0 350c89-47 143 32 210 28l44 122H0Zm721-65c111-67 176 42 279 11v204H704c81-117-69-156 17-215Z"
                fill="var(--world-near)"
              />
              <g fill="var(--world-stone)">
                <ellipse cx="436" cy="124" rx="20" ry="11" transform="rotate(-12 436 124)" />
                <ellipse cx="458" cy="137" rx="10" ry="7" />
                <ellipse cx="192" cy="277" rx="26" ry="13" transform="rotate(20 192 277)" />
                <ellipse cx="210" cy="305" rx="13" ry="8" />
                <ellipse cx="737" cy="405" rx="28" ry="15" transform="rotate(-15 737 405)" />
                <ellipse cx="763" cy="426" rx="16" ry="10" />
                <ellipse cx="705" cy="178" rx="18" ry="9" />
                <ellipse cx="719" cy="192" rx="9" ry="6" />
              </g>
              <g
                className={styles.reeds}
                fill="none"
                stroke="var(--world-reed)"
                strokeWidth="4"
                strokeLinecap="round"
              >
                <path d="m139 322-13-53m13 53 4-65m-4 65 18-42m601-71-9-50m9 50 8-67m-8 67 22-43m-91 304-9-53m9 53 10-65m-10 65 24-35M377 137l-4-41m4 41 12-53M83 437l-13-60m13 60 5-80m-5 80 21-45" />
              </g>
              <g fill="var(--world-tree)">
                <path d="m70 149 37-80 38 80-21-5 28 48H63l25-48Zm760 104 37-83 38 83-19-4 25 47h-89l25-47ZM889 345l30-68 31 68-17-4 25 43h-75l21-43Z" />
              </g>
              <path d="M0 484c80-39 110-23 164 16H0Z" fill="var(--world-far)" />
            </svg>
            <div className={styles.leaves} role="group" aria-label="Leaves in today's plan order">
              {snapshot.tasks.slice(0, 10).map((task, index) => (
                <button
                  type="button"
                  key={task.id}
                  className={styles.leaf}
                  data-completed={task.status === "completed"}
                  aria-pressed={selected?.id === task.id}
                  aria-label={`${index + 1}. ${task.title}. ${task.status === "completed" ? "Completed" : "Select to inspect"}`}
                  style={{ left: `${LANDINGS[index][0]}%`, top: `${LANDINGS[index][1]}%` }}
                  onClick={() => setSelectedId(task.id)}
                >
                  <svg viewBox="0 0 64 48" aria-hidden="true">
                    {task.status === "completed" ? (
                      <ellipse cx="32" cy="26" rx="23" ry="15" />
                    ) : (
                      <>
                        <path d="M8 34C8 11 28 6 56 8c-1 22-22 39-48 26Z" />
                        <path
                          d="m12 32 37-19"
                          fill="none"
                          stroke="var(--world-leaf-vein)"
                          strokeWidth="2"
                        />
                      </>
                    )}
                  </svg>
                  <span>{index + 1}</span>
                </button>
              ))}
            </div>
            <div className={styles.sceneControls}>
              <Button small variant="line" aria-pressed={night} onClick={() => setNight(!night)}>
                Moonlight
              </Button>
              <Button
                small
                variant="line"
                aria-pressed={moving && !reduced}
                onClick={() => setMoving(!moving)}
                disabled={reduced}
                title={reduced ? "Movement is off because reduced motion is enabled." : undefined}
              >
                Water movement
              </Button>
            </div>
            <p className={styles.caption}>Your chosen order, from leaf to leaf.</p>
          </div>
        ) : null}
        <div className={styles.next} aria-live="polite" aria-atomic="true">
          {selected ? (
            <>
              <p className={styles.step}>
                {selected.status === "completed" ? "A step you’ve taken" : "One manageable step"}
              </p>
              <h2>{selected.title}</h2>
              <p className={styles.meta}>
                {complete} of {snapshot.tasks.length} chosen tasks complete
              </p>
              <div className={styles.actions}>
                {selected.status !== "completed" ? (
                  <Button onClick={() => onIntent({ type: "focusTask", taskId: selected.id })}>
                    Focus on this
                  </Button>
                ) : null}
                <Button
                  variant="line"
                  onClick={() => onIntent({ type: "inspectTask", taskId: selected.id })}
                >
                  Open task
                </Button>
              </div>
              <p className={styles.hint}>
                {visible ? "Choose a leaf to look at another task. " : "The river is hidden. "}
                Complete and reorder tasks in the list below.
              </p>
            </>
          ) : (
            <>
              <h2>Room for a fresh start.</h2>
              {fallback}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
