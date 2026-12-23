"use client";

/**
 * Today's river: the plan as a journey upstream. Each task is a numbered leaf, the paper boat
 * waits at the next open one, and everything found so far lives along the banks. The leaf only
 * selects; the actions sit below in ordinary text and buttons, and the full list follows.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { XP } from "@/shared/progress";
import { readPrefs, subscribePrefs, writePrefs } from "@/ui/a11y/prefs";
import { Button } from "@/ui/primitives";
import { LevelMeter } from "@/ui/progress/level-meter";
import { useProgress } from "@/ui/progress/use-progress";
import { Boat } from "@/ui/river/boat";
import { berths, boatBerth, COURSES, pointAt, WATERLINE } from "@/ui/river/course";
import { RiverArt } from "@/ui/river/river-art";
import { useMedia } from "@/ui/river/use-media";
import river from "@/ui/river/river.module.css";
import { setNightChoice, showWaterScene } from "@/ui/water/water-state";
import type { WorldSurfaceProps } from "./contracts";
import styles from "./river-hero.module.css";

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
const waterMoves = () => readPrefs().water === "moving";
function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}
const documentVisible = () => document.visibilityState === "visible";

export function RiverHero({
  snapshot,
  onIntent,
  fallback,
  detail = "A little room to move.",
  readOnly = false,
}: WorldSurfaceProps & { detail?: string; readOnly?: boolean }) {
  const id = useId();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [visible, setVisible] = useState(true);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const night = snapshot.light === "night";
  const moving = useSyncExternalStore(subscribePrefs, waterMoves, () => true);
  const reduced = useSyncExternalStore(subscribeMotion, reducedMotion, () => true);
  const documentActive = useSyncExternalStore(subscribeVisibility, documentVisible, () => false);
  const narrow = useMedia("(max-width: 639px)");
  const sceneRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const { enabled, progress, finds } = useProgress();
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(scene);
    return () => observer.disconnect();
  }, [visible]);

  const name = narrow ? "tall" : "wide";
  // The page's own water takes over from here: it fills this river and rises to its near edge.
  useEffect(() => {
    if (!visible || !sceneRef.current) return;
    return showWaterScene({ element: sceneRef.current, course: name });
  }, [visible, name, night, snapshot.environment]);
  const course = COURSES[name];
  const tasks = snapshot.tasks.slice(0, 10);
  const places = berths(tasks.length).map((t) => pointAt(course, t));
  const boat = pointAt(course, boatBerth(tasks.map((task) => task.status === "completed")));
  const position = (place: { x: number; y: number }) => ({
    left: `${(place.x / course.width) * 100}%`,
    top: `${(place.y / course.height) * 100}%`,
  });

  const nextOpen = tasks.find((task) => task.status !== "completed");
  const selected =
    tasks.find((task) => task.id === selectedId) ??
    tasks.find((task) => task.id === snapshot.selectedTaskId) ??
    nextOpen;
  const complete = tasks.length - tasks.filter((task) => task.status !== "completed").length;
  const reward = enabled && progress && progress.todayXp < XP.dailyMax;

  return (
    <section className={styles.hero} aria-labelledby={`${id}-title`}>
      <header className={styles.heading}>
        <div>
          <h1 id={`${id}-title`}>Today</h1>
          <p>{detail}</p>
        </div>
        <LevelMeter className={styles.meter} />
      </header>
      <div
        className={`${styles.board} ${river.palette}`}
        data-night={night}
        data-environment={snapshot.environment}
        data-moving={moving && !reduced && documentActive && onScreen}
      >
        {visible ? (
          <div
            className={styles.scene}
            id={`${id}-scene`}
            ref={sceneRef}
            style={{
              ["--scene-ratio" as string]: course.width / course.height,
              ["--shore" as string]: WATERLINE / course.width,
            }}
          >
            <RiverArt course={name} finds={finds} idPrefix={id} layer="far" />
            <RiverArt course={name} finds={finds} idPrefix={id} layer="near" />
            <div className={styles.leaves} role="group" aria-label="Today's tasks along the river">
              {tasks.map((task, index) => {
                const place = places[index];
                const done = task.status === "completed";
                return (
                  <button
                    type="button"
                    key={task.id}
                    className={styles.leaf}
                    data-completed={done}
                    aria-pressed={selected?.id === task.id}
                    aria-label={`${index + 1}. ${task.title}. ${done ? "Completed" : "Select"}`}
                    style={{
                      ...position(place),
                      // Leaves shrink with distance; the button around them does not.
                      ["--leaf-scale" as string]: Math.min(1.15, 0.62 + place.w / 330).toFixed(2),
                    }}
                    onClick={() => setSelectedId(task.id)}
                  >
                    <svg viewBox="0 0 64 48" aria-hidden="true">
                      {done ? (
                        <>
                          <ellipse
                            cx="32"
                            cy="29"
                            rx="24"
                            ry="13"
                            fill="var(--world-bank-shadow)"
                          />
                          <ellipse cx="32" cy="25" rx="24" ry="13" fill="var(--world-stone)" />
                          <path
                            d="m22 25 7 6 13-12"
                            fill="none"
                            stroke="var(--world-night)"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </>
                      ) : (
                        <>
                          <path
                            d="M8 38C8 15 28 10 56 12c-1 22-22 39-48 26Z"
                            fill="var(--world-deep)"
                            opacity=".55"
                          />
                          <path
                            d="M8 34C8 11 28 6 56 8c-1 22-22 39-48 26Z"
                            fill="var(--world-leaf)"
                          />
                          <path
                            d="m12 32 37-19"
                            fill="none"
                            stroke="var(--world-leaf-vein)"
                            strokeWidth="2"
                          />
                        </>
                      )}
                    </svg>
                    {done ? null : <span>{index + 1}</span>}
                  </button>
                );
              })}
            </div>
            {tasks.length > 0 ? (
              <div
                className={styles.boat}
                style={{
                  ...position(boat),
                  ["--boat-scale" as string]: Math.min(1.1, 0.5 + boat.w / 300).toFixed(2),
                }}
              >
                <Boat />
              </div>
            ) : null}
          </div>
        ) : null}
        <div className={styles.options}>
          <Button
            small
            variant="line"
            aria-expanded={optionsOpen}
            aria-controls={`${id}-options`}
            onClick={() => setOptionsOpen(!optionsOpen)}
          >
            River options
          </Button>
          {optionsOpen ? (
            <div id={`${id}-options`} className={styles.optionList}>
              <label className="fz-toggle">
                Show the river
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(event) => setVisible(event.target.checked)}
                />
              </label>
              <label className="fz-toggle">
                Moonlight
                <input
                  type="checkbox"
                  checked={night}
                  onChange={(event) => setNightChoice(event.target.checked)}
                />
              </label>
              <label className="fz-toggle">
                Moving water
                <input
                  type="checkbox"
                  checked={moving && !reduced}
                  disabled={reduced}
                  onChange={(event) =>
                    writePrefs({
                      ...readPrefs(),
                      water: event.target.checked ? "moving" : "still",
                    })
                  }
                />
              </label>
              {reduced ? <p>Movement is off because reduced motion is on.</p> : null}
            </div>
          ) : null}
        </div>
        <div className={styles.dock}>
          {selected ? (
            <>
              <div className={styles.dockText} aria-live="polite" aria-atomic="true">
                <h2>{selected.title}</h2>
                <p>
                  {selected.status === "completed"
                    ? "Complete."
                    : selected.id === nextOpen?.id
                      ? "Next on your river."
                      : `Number ${tasks.indexOf(selected) + 1} on your river.`}{" "}
                  {complete} of {tasks.length} done today.
                </p>
              </div>
              <div className={styles.actions}>
                {selected.status !== "completed" && !readOnly ? (
                  <>
                    <Button onClick={() => onIntent({ type: "focusTask", taskId: selected.id })}>
                      Focus on this
                    </Button>
                    <Button
                      variant="line"
                      onClick={() => {
                        setSelectedId(null);
                        onIntent({ type: "completeTask", taskId: selected.id });
                      }}
                    >
                      Mark done
                      {reward ? <span className={styles.reward}>+{XP.task} XP</span> : null}
                    </Button>
                  </>
                ) : null}
                <Button
                  variant="quiet"
                  onClick={() => onIntent({ type: "inspectTask", taskId: selected.id })}
                >
                  Open task
                </Button>
              </div>
            </>
          ) : tasks.length > 0 ? (
            <div className={styles.dockText}>
              <h2>You reached the source.</h2>
              <p>Everything you chose for today is done. Stop here, or add another below.</p>
            </div>
          ) : (
            <div className={styles.dockText}>
              <h2>An open river.</h2>
              {fallback}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
