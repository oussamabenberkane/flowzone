/** Pictures for the details of a task: its day, how much energy and time it takes, how often. */
import type { EnergyLevel, TaskPriority } from "@/shared/views";
import { Canvas } from "./pictures";

const PAPER = "#fffaf0";
const INK = "#3b2a52";

/** A calendar page. With a date it shows the day of the month. */
export function DayPicture({ date }: { date?: string | null }) {
  return (
    <Canvas bare>
      <rect x="6" y="9" width="36" height="34" rx="6" fill={PAPER} />
      <path d="M6 15a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v5H6Z" fill="var(--world-ember)" />
      <path d="M16 5v8M32 5v8" stroke="var(--world-wood)" strokeWidth="3.4" strokeLinecap="round" />
      {date ? (
        <text
          x="24"
          y="38"
          textAnchor="middle"
          fontSize="17"
          fontWeight="700"
          fontFamily="var(--font-body)"
          fill={INK}
        >
          {Number(date.slice(8, 10))}
        </text>
      ) : (
        <path d="M24 25v12M18 31h12" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      )}
    </Canvas>
  );
}

const DROPS: Record<EnergyLevel | "none", number> = { none: 0, low: 1, medium: 2, high: 3 };

/** One, two or three drops: how much a task asks of you. */
export function EnergyPicture({ level }: { level: EnergyLevel | "none" }) {
  return (
    <Canvas bare>
      <path d="M28 3 11 25h10l-4 15 19-23H25Z" fill="var(--world-glow)" />
      {[14, 24, 34].map((x, index) => (
        <circle
          key={x}
          cx={x}
          cy="43"
          r="3.2"
          fill={index < DROPS[level] ? "var(--world-accent)" : "none"}
          stroke="var(--world-accent)"
          strokeWidth="1.6"
        />
      ))}
    </Canvas>
  );
}

/** A clock whose slice is the share of an hour the task takes. */
export function TimePicture({ minutes }: { minutes: number | null }) {
  const share = Math.min(0.999, (minutes ?? 0) / 60);
  const angle = share * 2 * Math.PI;
  const end = `${24 + 14 * Math.sin(angle)} ${25 - 14 * Math.cos(angle)}`;
  return (
    <Canvas bare>
      <circle cx="24" cy="25" r="19" fill={PAPER} />
      {minutes ? (
        <path d={`M24 25V11A14 14 0 ${share > 0.5 ? 1 : 0} 1 ${end}Z`} fill="var(--world-accent)" />
      ) : null}
      <circle cx="24" cy="25" r="19" fill="none" stroke="var(--world-plank)" strokeWidth="4" />
      <path
        d="M24 14v11l7 4"
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Canvas>
  );
}

export function RepeatPicture({ on }: { on: boolean }) {
  return (
    <Canvas bare>
      <g
        fill="none"
        stroke={on ? "var(--world-accent)" : "var(--world-stone)"}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 22c2-9 9-13 16-13 6 0 10 2 14 7M39 26c-2 9-9 13-16 13-6 0-10-2-14-7" />
        <path d="M40 7v10H30M8 41V31h10" />
      </g>
    </Canvas>
  );
}

const FLAG: Record<TaskPriority, string> = {
  low: "var(--world-stone)",
  normal: "var(--world-moss)",
  high: "var(--world-ember)",
};

/** The flag flies higher the more a task matters. */
export function PriorityPicture({ priority }: { priority: TaskPriority }) {
  const y = { low: 22, normal: 13, high: 5 }[priority];
  return (
    <Canvas bare>
      <ellipse cx="17" cy="43" rx="11" ry="3.4" fill="var(--world-stone)" />
      <path d="M15 43V5" stroke="var(--world-plank)" strokeWidth="3.6" strokeLinecap="round" />
      <path d={`M17 ${y}c9-4 13 4 24 0l-4 8 4 8c-11 4-15-4-24 0Z`} fill={FLAG[priority]} />
    </Canvas>
  );
}
