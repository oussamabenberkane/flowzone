"use client";

/**
 * Today's river, where the whole day is run. Each task is a numbered leaf with its title beside
 * it, and the paper boat waits at the next open one. Tapping a leaf opens a small card right
 * there with everything that can be done to it. An empty river fills with one tap, and the sun
 * switches the moonlight on.
 */
import Link from "next/link";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { XP } from "@/shared/progress";
import { TODAY_PLAN_MAX_ITEMS } from "@/shared/tuning";
import type { TaskView } from "@/shared/views";
import { readPrefs, subscribePrefs } from "@/ui/a11y/prefs";
import { listTasks } from "@/ui/api/resources";
import { Bloom } from "@/ui/art/bloom";
import { useQuery } from "@/ui/data/query";
import { IconCheck, IconClose, IconFocus, IconMore, IconPlus, IconSwap, IconUp } from "@/ui/icons";
import { Button } from "@/ui/primitives";
import { useProgress } from "@/ui/progress/use-progress";
import { Boat } from "@/ui/river/boat";
import { berths, boatBerth, COURSES, labelSpots, pointAt, SUN_X } from "@/ui/river/course";
import { findBoxes } from "@/ui/river/finds";
import { LeafShape } from "@/ui/river/leaf-shape";
import { RiverArt } from "@/ui/river/river-art";
import { useMedia } from "@/ui/river/use-media";
import { useTaskCard } from "@/ui/tasks/task-card";
import { setNightChoice, showWaterScene } from "@/ui/water/water-state";
import styles from "./today-river.module.css";

/** How far above the horizon the sun is drawn (river-art.tsx). */
const SUN_RISE = 104;

function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}
const documentVisible = () => document.visibilityState === "visible";
const waterMoves = () => readPrefs().water === "moving";

/** Whether the drawn current may move. Reduced motion is handled in the styles. */
export function useMovingWater(): boolean {
  const moving = useSyncExternalStore(subscribePrefs, waterMoves, () => true);
  const active = useSyncExternalStore(subscribeVisibility, documentVisible, () => false);
  return moving && active;
}

export function TodayRiver({
  tasks: planned,
  night,
  environment,
  readOnly,
  busy,
  bloomingId,
  onFill,
  onPick,
  onToggle,
  onFirst,
  onSwap,
  onTakeOff,
  children,
}: {
  tasks: TaskView[];
  night: boolean;
  environment: string;
  readOnly: boolean;
  busy: boolean;
  /** The task that was finished a moment ago. */
  bloomingId: string | null;
  /** Puts a few good tasks on the empty river. */
  onFill: () => void;
  onPick: () => void;
  onToggle: (task: TaskView) => void;
  onFirst: (task: TaskView) => void;
  onSwap: (task: TaskView) => void;
  onTakeOff: (task: TaskView) => void;
  /** The bar of buttons below the river. */
  children?: ReactNode;
}) {
  const id = useId();
  const sceneRef = useRef<HTMLDivElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [size, setSize] = useState({ width: 0, letter: 9, top: -Infinity, spill: 0 });
  const { enabled, progress, finds } = useProgress();
  const name = useMedia("(max-width: 639px)") ? "tall" : "wide";
  const course = COURSES[name];

  // The page's own water takes over from here: it fills this river and rises to its near edge.
  useEffect(() => {
    if (!sceneRef.current) return;
    return showWaterScene({ element: sceneRef.current, course: name });
  }, [name, night, environment]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const observer = new ResizeObserver(() => {
      const { fontSize, marginTop } = getComputedStyle(scene);
      const width = scene.clientWidth;
      const tall = name === "tall";
      setSize({
        width,
        // Titles are placed by their width, which follows the person's text size.
        letter: parseFloat(fontSize) * (tall ? 0.46 : 0.53),
        // On a phone the hint ends where the sky begins, and a short one has land beside the river.
        top: tall ? -parseFloat(marginTop) : -Infinity,
        spill: tall ? Math.max(0, (document.documentElement.clientWidth - width) / 2 - 4) : 0,
      });
    });
    observer.observe(scene);
    // The river can move up or down without changing its own size.
    if (scene.parentElement) observer.observe(scene.parentElement);
    return () => observer.disconnect();
  }, [name]);

  const showTask = useTaskCard();
  const tasks = planned.slice(0, TODAY_PLAN_MAX_ITEMS);
  const empty = tasks.length === 0;
  // Without a single open task there is nothing to fill the river with.
  const anyOpen = useQuery(empty && !readOnly ? "tasks:any-open" : null, () =>
    listTasks({ status: "open", limit: 1 }),
  ).data?.tasks.length;
  const places = berths(Math.max(1, tasks.length)).map((t) => pointAt(course, t));
  const boat = pointAt(
    course,
    // On a phone the two buttons of an empty river stand where the boat would wait.
    empty
      ? name === "tall"
        ? 0.34
        : 0.12
      : boatBerth(tasks.map((task) => task.status === "completed")),
  );
  const position = (place: { x: number; y: number }) => ({
    left: `${(place.x / course.width) * 100}%`,
    top: `${(place.y / course.height) * 100}%`,
  });
  const next = tasks.findIndex((task) => task.status !== "completed");
  // A few names can be long; many have to share the river.
  const roomy = tasks.length <= 5;
  const titleWidth =
    name === "tall"
      ? size.width * (roomy ? 0.55 : 0.38)
      : Math.min(roomy ? 340 : 240, size.width * (roomy ? 0.3 : 0.2));

  const words = tasks.map((task) => task.title).join("\n");
  const spots = useMemo(() => {
    if (size.width === 0) return [];
    const scale = size.width / course.width;
    const all = [...places, boat].map((place) => ({ x: place.x * scale, y: place.y * scale }));
    const widths = words
      .split("\n")
      .map((title) => Math.min(titleWidth, title.length * size.letter + 24));
    const order = widths.map((_, index) => index);
    if (next > 0) order.unshift(...order.splice(next, 1));
    return labelSpots(
      all,
      all.map((_, index) => widths[index] ?? 0),
      {
        width: size.width,
        height: course.height * scale,
        leaf: name === "tall" ? 42 : 58,
        line: size.letter * 3.6,
        top: size.top,
        spill: size.spill,
      },
      order,
      [
        ...findBoxes(finds, name, scale),
        // The sail, which stands taller than the place the boat floats on.
        {
          left: boat.x * scale - 28,
          right: boat.x * scale + 28,
          top: boat.y * scale - 40,
          bottom: boat.y * scale + 10,
        },
      ],
    );
    // The places follow from the course and the number of tasks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, size, course, tasks.length, next, titleWidth, name, boat.x, finds]);

  const open = tasks.find((task) => task.id === openId);
  const reward = enabled && progress && progress.todayXp < XP.dailyMax;

  return (
    <div
      className={styles.scene}
      ref={sceneRef}
      data-testid="today-plan"
      style={{
        ["--scene-ratio" as string]: course.width / course.height,
        ["--title-width" as string]: `${titleWidth}px`,
      }}
    >
      <RiverArt course={name} finds={finds} idPrefix={id} layer="far" />
      <RiverArt course={name} finds={finds} idPrefix={id} layer="near" />
      <button
        type="button"
        className={styles.sun}
        style={position({ x: SUN_X[name], y: course.horizon - SUN_RISE })}
        aria-label="Moonlight"
        aria-pressed={night}
        data-tip={night ? "Bring back the sun" : "Bring out the moon"}
        onClick={() => setNightChoice(!night)}
      />
      <ol className={styles.leaves} aria-label="Today's tasks, in order">
        {tasks.map((task, index) => {
          const done = task.status === "completed";
          const spot = spots[index];
          const wanted = task.title.length * size.letter + 24;
          return (
            <li key={task.id}>
              <button
                type="button"
                className={styles.leaf}
                id={`${id}-${task.id}`}
                data-testid="plan-task"
                data-completed={done}
                data-next={index === next ? "" : undefined}
                aria-expanded={openId === task.id}
                aria-label={`${index + 1}. ${task.title}${done ? ", done" : ""}`}
                data-tip={
                  openId === task.id || (spot && wanted <= spot.width) ? undefined : task.title
                }
                style={{
                  ...position(places[index]),
                  // Leaves shrink with distance; the button around them does not.
                  ["--leaf-scale" as string]: Math.min(1.15, 0.62 + places[index].w / 330).toFixed(
                    2,
                  ),
                }}
                onClick={() => setOpenId(openId === task.id ? null : task.id)}
              >
                {bloomingId === task.id ? <Bloom /> : <LeafShape done={done} />}
                {done || bloomingId === task.id ? null : (
                  <span className={styles.place}>{index + 1}</span>
                )}
                {spot ? (
                  <span
                    className={styles.title}
                    data-side={spot.side}
                    style={{
                      ["--title-width" as string]: `${Math.floor(spot.width)}px`,
                      ["--title-shift" as string]: `${Math.round(spot.shift)}px`,
                    }}
                  >
                    {task.title}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ol>
      {empty && !readOnly ? (
        <div className={styles.first} style={position(places[0])}>
          <Button onClick={onFill} disabled={busy} data-testid="river-fill">
            {anyOpen === 0 ? <IconPlus width={22} height={22} /> : <LeafShape />}
            {anyOpen === 0 ? "Add your first task" : busy ? "Filling…" : "Fill my river"}
          </Button>
          {anyOpen === 0 ? null : (
            <Button variant="line" small onClick={onPick} data-testid="plan-open">
              Pick them myself
            </Button>
          )}
        </div>
      ) : null}
      <div
        className={styles.boat}
        style={{
          ...position(boat),
          ["--boat-scale" as string]: Math.min(1.1, 0.5 + boat.w / 300).toFixed(2),
        }}
      >
        <Boat />
      </div>
      {open ? (
        <LeafCard
          key={open.id}
          task={open}
          leafId={`${id}-${open.id}`}
          place={places[tasks.indexOf(open)]}
          course={course}
          onClose={() => setOpenId(null)}
        >
          {readOnly ? null : (
            <div className={styles.main}>
              {open.status === "completed" ? (
                <Button
                  variant="line"
                  onClick={() => {
                    setOpenId(null);
                    onToggle(open);
                  }}
                >
                  Not done yet
                </Button>
              ) : (
                <>
                  <Link href={`/focus/${open.id}`} className="fz-button">
                    <IconFocus width={20} height={20} />
                    Start
                  </Link>
                  <Button
                    variant="soft"
                    data-testid="leaf-done"
                    onClick={() => {
                      setOpenId(null);
                      onToggle(open);
                    }}
                  >
                    <IconCheck width={20} height={20} />
                    Done
                    {reward ? <span className={styles.reward}>+{XP.task} XP</span> : null}
                  </Button>
                </>
              )}
            </div>
          )}
          <div className={styles.more}>
            {readOnly ? null : (
              <>
                {open.status === "completed" || open.id === tasks[next]?.id ? null : (
                  <LeafAction
                    label="Do first"
                    disabled={busy}
                    onClick={() => {
                      setOpenId(null);
                      onFirst(open);
                    }}
                  >
                    <IconUp />
                  </LeafAction>
                )}
                {open.status === "completed" ? null : (
                  <LeafAction
                    label="Swap"
                    disabled={busy}
                    onClick={() => {
                      setOpenId(null);
                      onSwap(open);
                    }}
                  >
                    <IconSwap />
                  </LeafAction>
                )}
              </>
            )}
            <LeafAction
              label="Details"
              onClick={() => {
                setOpenId(null);
                showTask(open.id);
              }}
            >
              <IconMore />
            </LeafAction>
            {readOnly ? null : (
              <LeafAction
                label="Take off"
                disabled={busy}
                onClick={() => {
                  setOpenId(null);
                  onTakeOff(open);
                }}
              >
                <IconClose />
              </LeafAction>
            )}
          </div>
        </LeafCard>
      ) : null}
      <div className={styles.bank}>{children}</div>
    </div>
  );
}

/** One of the smaller things to do with a leaf: a picture with its name underneath. */
function LeafAction({
  label,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" {...props}>
      {children}
      {label}
    </button>
  );
}

/** Opens beside its leaf. Escape, a tap elsewhere or the leaf itself closes it. */
function LeafCard({
  task,
  leafId,
  place,
  course,
  onClose,
  children,
}: {
  task: TaskView;
  leafId: string;
  place: { x: number; y: number };
  course: { width: number; height: number };
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const card = ref.current;
    const leaf = document.getElementById(leafId);
    card?.focus({ preventScroll: true });
    function onPointer(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;
      if (!card?.contains(event.target) && !leaf?.contains(event.target)) close.current();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      close.current();
      leaf?.focus();
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [leafId]);

  const across = `${(place.x / course.width) * 100}%`;
  const down = (place.y / course.height) * 100;
  return (
    <div
      ref={ref}
      className={styles.card}
      role="dialog"
      aria-label={task.title}
      tabIndex={-1}
      data-testid="leaf-card"
      style={{
        left: `max(0.5rem, min(${across} - 9.5rem, 100% - 19.5rem))`,
        ...(down > 50
          ? { bottom: `calc(${100 - down}% + 2rem)` }
          : { top: `calc(${down}% + 2rem)` }),
      }}
    >
      <h2>{task.title}</h2>
      {children}
    </div>
  );
}
