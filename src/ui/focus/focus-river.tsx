"use client";

/**
 * Focus on the water: one boat, one stretch of river. The boat travels upstream as the timer
 * runs and rests wherever the timer rests. Decoration only; the clock beside it is the real one.
 */
import { useId } from "react";
import type { WorkspacePreferences } from "@/ui/workspace/contracts";
import { useProgress } from "@/ui/progress/use-progress";
import { Boat } from "@/ui/river/boat";
import { COURSES, JOURNEY, pointAt } from "@/ui/river/course";
import { RiverArt } from "@/ui/river/river-art";
import { useMedia } from "@/ui/river/use-media";
import river from "@/ui/river/river.module.css";
import styles from "./focus.module.css";

/** A phone held upright gets the tall river too, without the sky and the near water. */
const TALL_CROP = { top: 120, height: 540 };

export function FocusRiver({
  travelled,
  light,
  environment,
}: {
  /** 0 at the start of the session, 1 when the timer or the task is finished. */
  travelled: number;
  light: "day" | "night";
  environment: WorkspacePreferences["environment"];
}) {
  const id = useId();
  const beside = useMedia("(min-width: 960px)");
  const upright = useMedia("(max-width: 639px) and (min-height: 760px)");
  const { finds } = useProgress();
  const name = beside || upright ? "tall" : "wide";
  const course = COURSES[name];
  const view = upright ? TALL_CROP : { top: 0, height: course.height };
  const share = Math.min(1, Math.max(0, travelled));
  const boat = pointAt(course, JOURNEY.start + (JOURNEY.source - JOURNEY.start) * share);
  return (
    <div
      className={`${styles.river} ${river.palette}`}
      data-night={light === "night"}
      data-environment={environment}
      style={{ aspectRatio: `${course.width} / ${view.height}` }}
      aria-hidden="true"
    >
      <div
        className={styles.drawing}
        style={{
          aspectRatio: `${course.width} / ${course.height}`,
          top: `${(-view.top / view.height) * 100}%`,
        }}
      >
        <RiverArt course={name} finds={finds} idPrefix={id} />
        <div
          className={styles.boat}
          style={{
            left: `${(boat.x / course.width) * 100}%`,
            top: `${(boat.y / course.height) * 100}%`,
            ["--boat-scale" as string]: Math.min(1.1, 0.5 + boat.w / 300).toFixed(2),
          }}
        >
          <Boat />
        </div>
      </div>
    </div>
  );
}
