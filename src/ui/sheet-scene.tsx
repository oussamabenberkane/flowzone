import { useId, type ReactNode } from "react";
import { Boat } from "./river/boat";
import river from "./river/river.module.css";

/** The strip of river across the top of every card. The card itself is the water below it. */
export function SheetScene({ figure }: { figure?: ReactNode }) {
  const id = useId();
  return (
    <div className={`fz-sheet-scene ${river.palette}`} aria-hidden="true">
      <svg viewBox="0 0 560 120" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="var(--world-sky)" />
            <stop offset="1" stopColor="var(--world-dusk)" />
          </linearGradient>
        </defs>
        <path d="M0 0h560v120H0Z" fill={`url(#${id})`} />
        <circle cx="410" cy="50" r="38" fill="var(--world-moon)" opacity=".2" />
        <circle cx="410" cy="50" r="20" fill="var(--world-moon)" />
        <path
          d="M0 84 60 54l46 22 74-42 66 40 52-20 74 34 60-26 52 22 76-34v70H0Z"
          fill="var(--world-far)"
        />
        <path d="M0 92c80-22 150-8 240-4s190-22 320-4v36H0Z" fill="var(--world-ridge)" />
        <path
          d="M0 100c35-8 70-8 105 0s70 8 105 0 70-8 105 0 70 8 105 0 70-8 140 0v20H0Z"
          fill="var(--world-water)"
        />
        <path
          d="M0 109c30 7 60 7 90 0s60-7 90 0 60 7 90 0 60-7 90 0 60 7 90 0 60-7 110 0v12H0Z"
          fill="var(--surface)"
        />
      </svg>
      <span className={figure ? "fz-sheet-figure" : "fz-sheet-boat"}>{figure ?? <Boat />}</span>
    </div>
  );
}
