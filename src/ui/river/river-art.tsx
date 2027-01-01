/** The landscape. Decoration only: every task and action is an ordinary control outside it. */
import type { RiverFindId } from "@/shared/river-finds";
import {
  band,
  COURSES,
  currentLine,
  shoreAt,
  SUN_X,
  WATERLINE,
  type Course,
  type CourseName,
} from "./course";
import { FIND_DRAWINGS, FindPlaced } from "./finds";
import styles from "./river.module.css";

/** The near water, from one scene width to the left to one to the right, down past the glass. */
function nearWater(course: Course, lift = 0): string {
  const { width, height } = course;
  const shore = Array.from({ length: 91 }, (_, index) => {
    const x = -width + (index * width) / 30;
    return `${x.toFixed(0)} ${(shoreAt(course, x) - lift).toFixed(1)}`;
  });
  return `M${shore.join("L")}V${height + WATERLINE}H${-width}Z`;
}

const PATHS = Object.fromEntries(
  (Object.keys(COURSES) as CourseName[]).map((name) => {
    const course = COURSES[name];
    return [
      name,
      {
        shadow: band(course, 1, 46),
        bank: band(course, 1, 32),
        water: band(course),
        beach: nearWater(course, 17),
        near: nearWater(course),
        shallows: band(course, 0.62),
        lines: [0.32, -0.04, -0.34].map((side) => currentLine(course, side)),
      },
    ];
  }),
) as Record<
  CourseName,
  Record<"shadow" | "bank" | "water" | "shallows" | "beach" | "near", string> & { lines: string[] }
>;

/** x, y, scale. Trees are drawn far to near so closer ones overlap. */
const TREES: Record<CourseName, Array<[number, number, number]>> = {
  wide: [
    [1130, 226, 0.5],
    [1168, 236, 0.62],
    [980, 216, 0.42],
    [198, 250, 0.6],
    [60, 262, 0.72],
    [240, 268, 0.55],
    [104, 288, 0.9],
    [20, 322, 1.05],
    [1176, 330, 1],
    [1104, 300, 0.7],
    [44, 420, 1.4],
    [104, 448, 1.1],
  ],
  tall: [
    [476, 234, 0.4],
    [566, 244, 0.55],
    [30, 253, 0.55],
    [64, 286, 0.6],
    [20, 329, 0.8],
    [580, 390, 0.8],
    [24, 443, 1],
    [586, 495, 1],
    [452, 606, 1.05],
    [574, 653, 1.3],
  ],
};
/** Past the frame, where the page is wider than the scene. */
const EDGE_TREES: Record<CourseName, Array<[number, number, number]>> = {
  wide: [
    [-60, 236, 0.5],
    [-196, 240, 0.55],
    [-250, 262, 0.75],
    [-120, 296, 0.9],
    [-300, 350, 1.2],
    [-215, 392, 1.25],
    [-74, 470, 1.35],
    [1262, 244, 0.6],
    [1400, 236, 0.5],
    [1338, 292, 0.85],
    [1244, 372, 1.15],
    [1420, 380, 1.2],
  ],
  tall: [
    [-46, 300, 0.7],
    [-90, 380, 0.9],
    [650, 300, 0.65],
    [668, 420, 0.9],
  ],
};
const STARS: Array<[number, number]> = [
  [0.06, 0.2],
  [0.14, 0.5],
  [0.22, 0.14],
  [0.33, 0.36],
  [0.46, 0.16],
  [0.57, 0.42],
  [0.66, 0.12],
  [0.88, 0.2],
  [0.95, 0.48],
];
const STONES: Record<CourseName, Array<[number, number, number]>> = {
  wide: [
    [612, 412, 1],
    [640, 420, 0.6],
    [1060, 430, 1.1],
    [246, 372, 0.8],
    [880, 262, 0.6],
    [300, 470, 1],
  ],
  tall: [
    [330, 416, 0.8],
    [300, 423, 0.5],
    [440, 564, 1],
    [66, 390, 0.7],
    [400, 286, 0.5],
  ],
};

function Tree({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-4 3v-16h8V3Z" fill="var(--world-wood)" />
      <path d="M-30-8 0-52 30-8ZM-24-32 0-74 24-32ZM-17-56 0-92 17-56Z" fill="var(--world-tree)" />
      <path d="M0-92 17-56H6l18 24H8L30-8H0Z" fill="var(--world-tree-shade)" />
    </g>
  );
}

/**
 * On its own this draws the whole picture inside its frame. On Today it opens the page instead:
 * `far` is the land, drawn past every edge of the frame and behind the WebGL water, and `near` is
 * whatever stands in front of that water.
 */
export function RiverArt({
  course,
  finds,
  idPrefix,
  layer,
}: {
  course: CourseName;
  finds: readonly RiverFindId[];
  idPrefix: string;
  layer?: "far" | "near";
}) {
  const { width, height, horizon } = COURSES[course];
  const paths = PATHS[course];
  const moonX = SUN_X[course];
  const far = layer !== "near";
  const near = layer !== "far";
  const open = layer !== undefined;
  const skyFinds = finds.filter((id) => FIND_DRAWINGS[id].sky);
  // Whatever stands lower on the bank is nearer, so it is drawn later.
  const bankFinds = finds
    .filter((id) => !FIND_DRAWINGS[id].sky)
    .toSorted(
      (a, b) => FIND_DRAWINGS[a].places[course][0].y - FIND_DRAWINGS[b].places[course][0].y,
    );
  return (
    <svg
      className={styles.art}
      data-layer={layer}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      {far ? (
        <>
          <defs>
            <linearGradient
              id={`${idPrefix}-water`}
              x1="0"
              y1={horizon}
              x2="0"
              y2={height}
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="var(--world-shallows)" />
              <stop offset=".28" stopColor="var(--world-water)" />
              <stop offset="1" stopColor="var(--world-deep)" />
            </linearGradient>
            <radialGradient id={`${idPrefix}-halo`}>
              <stop offset=".25" stopColor="var(--world-moon)" stopOpacity=".34" />
              <stop offset="1" stopColor="var(--world-moon)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${idPrefix}-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--world-sky)" />
              <stop offset="1" stopColor="var(--world-dusk)" />
            </linearGradient>
          </defs>
          {open ? (
            <rect x={-width} y="-600" width={width * 3} height="601" fill="var(--world-sky)" />
          ) : null}
          <rect
            x={open ? -width : 0}
            width={open ? width * 3 : width}
            height={horizon + 40}
            fill={`url(#${idPrefix}-sky)`}
          />
          <g className={styles.stars} fill="var(--world-foam)">
            {STARS.map(([x, y], index) => (
              <circle key={x} cx={x * width} cy={y * horizon} r={index % 3 ? 1.3 : 2} />
            ))}
          </g>
          {skyFinds.map((id) => (
            <FindPlaced key={id} id={id} course={course} />
          ))}
          {/* A short phone lowers the sun, clear of the words above (today-river.module.css). */}
          <g style={{ transform: "translateY(calc(var(--sun-sink, 0) * 1px))" }}>
            <circle cx={moonX} cy={horizon - 104} r="110" fill={`url(#${idPrefix}-halo)`} />
            <circle cx={moonX} cy={horizon - 104} r="33" fill="var(--world-moon)" />
          </g>
          <g id={`${idPrefix}-land`}>
            <g transform={`translate(0 ${horizon - 172}) scale(${width / 1200} 1)`}>
              <path
                d="M0 142 92 104l70 30 118-66 96 58 90-34 132 62 104-40 96 44 112-28 120 40 170-58v120H0Z"
                fill="var(--world-far)"
              />
              <path
                d="M0 168c120-34 210-26 330-8s230-18 380 0 250 10 490-14v80H0Z"
                fill="var(--world-ridge)"
              />
            </g>
            <path
              d={`M0 ${horizon + 6}Q${width * 0.3} ${horizon - 12} ${width * 0.62} ${horizon + 2}T${width} ${horizon - 2}V${height + (open ? WATERLINE : 0)}H0Z`}
              fill="var(--world-land)"
            />
            <path
              d={`M0 ${horizon + 118}q${width * 0.16}-44 ${width * 0.24} 20t-${width * 0.04} 130q-${width * 0.1} 70-${width * 0.2} 60ZM${width} ${horizon + 70}q-${width * 0.12} 20-${width * 0.13} 110t${width * 0.13} 160Z`}
              fill="var(--world-near)"
            />
          </g>
          {/* The same hills turned around carry the land on past both edges without a seam. */}
          {open
            ? [0.5, width * 2 - 0.5].map((edge) => (
                <use
                  key={edge}
                  href={`#${idPrefix}-land`}
                  transform={`translate(${edge} 0) scale(-1 1)`}
                />
              ))
            : null}
          <path d={paths.shadow} fill="var(--world-bank-shadow)" transform="translate(0 7)" />
          <path d={paths.bank} fill="var(--world-bank)" />
          {open ? (
            <>
              <path d={paths.beach} fill="var(--world-bank)" />
              <path d={paths.near} fill="var(--world-deep)" />
            </>
          ) : null}
          <path d={paths.water} fill={`url(#${idPrefix}-water)`} />
          <path
            className={styles.painted}
            d={paths.shallows}
            fill="var(--world-shallows)"
            opacity=".16"
          />
          <g
            className={`${styles.current} ${styles.painted}`}
            fill="none"
            stroke="var(--world-foam)"
            strokeLinecap="round"
          >
            {paths.lines.map((d, index) => (
              <path
                key={d.slice(0, 16)}
                d={d}
                strokeWidth={index === 1 ? 2.5 : 2}
                strokeDasharray={["34 86", "22 98", "46 134"][index]}
                opacity={[0.5, 0.36, 0.42][index]}
              />
            ))}
          </g>
          <g stroke="var(--world-moon)" strokeLinecap="round" opacity=".7">
            <path d={`M${moonX - 9} ${horizon + 5}h16m-26 9h22`} strokeWidth="2.5" />
          </g>
        </>
      ) : null}
      {near ? (
        <>
          {STONES[course].map(([x, y, scale]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${scale})`}>
              <ellipse cy="4" rx="21" ry="9" fill="var(--world-bank-shadow)" />
              <ellipse rx="20" ry="10" fill="var(--world-stone)" />
            </g>
          ))}
          {(open ? [...EDGE_TREES[course], ...TREES[course]] : TREES[course]).map(
            ([x, y, scale]) => (
              <Tree key={`${x}-${y}`} x={x} y={y} scale={scale} />
            ),
          )}
          {bankFinds.map((id) => (
            <FindPlaced key={id} id={id} course={course} />
          ))}
        </>
      ) : null}
    </svg>
  );
}
