/**
 * Drawings of everything that can settle along the river. Each stands on (0, 0) and rises into
 * negative y, so the scene places it by its feet. Colours come from the scene's own palette, and
 * warm light (`--world-glow`) appears only here: what you have gathered is what lights the river.
 */
import type { ReactNode } from "react";
import type { RiverFindId } from "@/shared/river-finds";
import type { CourseName } from "./course";

interface Placement {
  x: number;
  y: number;
  scale: number;
  flip?: boolean;
}

interface FindDrawing {
  art: ReactNode;
  /** The part of the drawing to show in the collection. */
  tile: string;
  places: Record<CourseName, Placement[]>;
  /** Drawn behind the hills instead of standing on the bank. */
  sky?: boolean;
}

const at = (x: number, y: number, scale: number, flip = false): Placement => ({
  x,
  y,
  scale,
  flip,
});

/** A curtain of light: one slow wave along the foot, a looser one along the top. */
const curtain = (lift: number, height: number, phase: number) => {
  const xs = Array.from({ length: 35 }, (_, index) => -170 + index * 10);
  const foot = (x: number) => Math.sin(x / 42 + phase) * 13 - x * 0.07 - lift;
  // Tapers to nothing at both ends, so it never ends in a hard edge.
  const top = (x: number) =>
    foot(x) -
    (height + Math.sin(x / 21 + phase * 2) * 12) * Math.cos((x / 170) * (Math.PI / 2)) ** 1.5;
  const points = [...xs.map((x) => [x, foot(x)]), ...xs.toReversed().map((x) => [x, top(x)])];
  return `M${points.map(([x, y]) => `${x} ${y.toFixed(1)}`).join("L")}Z`;
};

export const FIND_DRAWINGS: Record<RiverFindId, FindDrawing> = {
  "water-lilies": {
    tile: "-40 -34 80 56",
    places: {
      wide: [at(655, 520, 1.1), at(420, 318, 0.55, true)],
      tall: [at(120, 595, 0.9), at(430, 460, 0.7, true)],
    },
    art: (
      <>
        <path d="M-34 4a20 8 0 1 0 38-3L-13 3Z" fill="var(--world-moss)" />
        <path d="M2 12a15 6 0 1 0 28-4L17 11Z" fill="var(--world-leaf-vein)" />
        <path
          d="M-14-1c-9-2-13-8-13-13 6 1 9 3 11 6-1-7 1-12 4-15 4 4 5 9 4 15 3-4 6-6 11-6 0 6-4 11-12 13Z"
          fill="var(--world-petal)"
        />
        <path d="M-15-2c-3-4-2-8 1-11 3 3 3 8 1 11Z" fill="var(--world-glow)" />
      </>
    ),
  },
  "river-stones": {
    tile: "-52 -26 104 48",
    places: { wide: [at(604, 323, 0.95)], tall: [at(282, 340, 0.72)] },
    art: (
      <>
        <g fill="var(--world-bank-shadow)">
          <ellipse cx="-30" cy="13" rx="17" ry="6" />
          <ellipse cx="0" cy="3" rx="16" ry="5.5" />
          <ellipse cx="29" cy="-9" rx="14" ry="5" />
        </g>
        <g fill="var(--world-stone)">
          <ellipse cx="-30" cy="9" rx="17" ry="6.5" />
          <ellipse cx="0" cy="-1" rx="16" ry="6" />
          <ellipse cx="29" cy="-13" rx="14" ry="5" />
        </g>
        <path
          d="M-41 7q9-5 20-1M-10-3q9-4 18 0m13-11q8-3 15 0"
          stroke="var(--world-foam)"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </>
    ),
  },
  dragonfly: {
    tile: "-32 -30 64 48",
    places: { wide: [at(1046, 318, 1)], tall: [at(540, 349, 0.9)] },
    art: (
      <>
        <g fill="var(--world-foam)" opacity=".75">
          <path d="M2-6C-8-28-24-28-24-20S-10-6 2-6ZM4-6C4-30 20-34 23-26S14-8 4-6Z" />
          <path d="M1-4c-16-2-26 6-22 11S-6 4 1-4ZM5-4c14-4 24 4 20 9S10 4 5-4Z" opacity=".8" />
        </g>
        <path d="M-20 12 6-7" stroke="var(--world-accent)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="8" cy="-9" r="4.5" fill="var(--world-accent)" />
      </>
    ),
  },
  kingfisher: {
    tile: "-34 -74 68 78",
    places: { wide: [at(196, 492, 1)], tall: [at(520, 613, 0.95, true)] },
    art: (
      <>
        <path
          d="M0 2v-34m-18-1 36-3"
          stroke="var(--world-wood)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="m-14-34-9 13 4 1 11-12Z" fill="var(--world-accent)" />
        <path
          d="M-16-36c-2-14 6-24 17-24 9 0 13 5 12 12-1 9-9 15-19 14Z"
          fill="var(--world-accent)"
        />
        <path d="M-6-34c10 0 17-5 18-12-5-1-10 0-13 3-3 2-5 5-5 9Z" fill="var(--world-ember)" />
        <path d="m11-56 21 3-20 4Z" fill="var(--world-wood)" />
        <circle cx="6" cy="-53" r="1.9" fill="var(--world-night)" />
        <path d="M-2-50q4 4 9 2" stroke="var(--world-petal)" strokeWidth="2.5" fill="none" />
      </>
    ),
  },
  "bank-reeds": {
    tile: "-32 -76 64 80",
    places: {
      wide: [at(1000, 540, 1.15), at(62, 545, 1, true), at(420, 392, 0.55)],
      tall: [at(40, 670, 1), at(556, 517, 0.75, true)],
    },
    art: (
      <>
        <path
          d="M-14 2q2-30-4-58M0 2q0-34 3-66M13 2q1-22 9-44M-6 2q-10-18-20-26M5 2q12-12 16-18"
          stroke="var(--world-reed)"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M-18-56v-14M3-62v-10M22-42v-13"
          stroke="var(--world-ember)"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </>
    ),
  },
  footbridge: {
    tile: "-122 -64 244 76",
    places: { wide: [at(964, 402, 0.98)], tall: [at(488, 427, 0.74)] },
    art: (
      <>
        <path d="M-108 8Q0-46 108 8v9Q0-30-108 17Z" fill="var(--world-wood)" />
        <path d="M-108 6Q0-48 108 6v5Q0-42-108 11Z" fill="var(--world-plank)" />
        <path
          d="M-104 6v-34m35 18v-34m35 23v-34M0-21v-34m34 35v-34m35 45v-34m35 52v-34"
          stroke="var(--world-wood)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M-104-28Q0-82 104-28"
          stroke="var(--world-plank)"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </>
    ),
  },
  heron: {
    tile: "-38 -92 76 96",
    places: { wide: [at(352, 448, 0.95)], tall: [at(70, 512, 0.9)] },
    art: (
      <>
        <path
          d="M-3 2v-34m9 34-1-34"
          stroke="var(--world-ember)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M9-45C20-58 2-66 9-79"
          stroke="var(--world-petal)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M-27-25c3-20 19-29 37-23 5 10-2 19-15 20Z" fill="var(--world-heron)" />
        <path d="M-27-25c10-11 20-12 30-10-4 7-14 11-30 10Z" fill="var(--world-stone)" />
        <path d="m11-84 23 7-24 3c-5-1-6-9 1-10Z" fill="var(--world-ember)" />
        <circle cx="10" cy="-79" r="6" fill="var(--world-petal)" />
        <path d="M11-84q-12-3-18 4" stroke="var(--world-night)" strokeWidth="2.5" fill="none" />
        <circle cx="12" cy="-80" r="1.5" fill="var(--world-night)" />
      </>
    ),
  },
  otter: {
    tile: "-46 -32 92 46",
    places: { wide: [at(742, 432, 0.82)], tall: [at(372, 375, 0.62)] },
    art: (
      <>
        <ellipse cx="0" cy="5" rx="44" ry="8" fill="var(--world-shallows)" opacity=".6" />
        <path
          d="M-42-2c10-13 30-15 52-11 12 2 20 8 18 14-14 7-52 8-70-3Z"
          fill="var(--world-ember)"
        />
        <path d="M-30-3c12-8 28-9 42-6-4 8-28 11-42 6Z" fill="var(--world-plank)" />
        <circle cx="24" cy="-12" r="12" fill="var(--world-ember)" />
        <circle cx="17" cy="-22" r="3.5" fill="var(--world-ember)" />
        <circle cx="33" cy="-20" r="3.5" fill="var(--world-ember)" />
        <ellipse cx="28" cy="-9" rx="7" ry="5" fill="var(--world-petal)" />
        <path
          d="M20-14h.1m9-1h.1"
          stroke="var(--world-night)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <ellipse cx="30" cy="-11" rx="2.5" ry="1.8" fill="var(--world-night)" />
        <path
          d="M-2-14q8-9 14-3"
          stroke="var(--world-ember)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
      </>
    ),
  },
  "lantern-glow": {
    tile: "-30 -76 60 80",
    places: {
      wide: [at(560, 408, 0.78), at(720, 402, 0.78, true), at(236, 330, 0.6)],
      tall: [at(240, 434, 0.74), at(60, 382, 0.6, true), at(570, 582, 0.95, true)],
    },
    art: (
      <>
        <circle cx="13" cy="-42" r="30" fill="var(--world-glow)" opacity=".16" />
        <circle cx="13" cy="-42" r="17" fill="var(--world-glow)" opacity=".22" />
        <path
          d="M-8 2v-66q12-8 21 2v6"
          stroke="var(--world-wood)"
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M5-53h16l3 20H2Z" fill="var(--world-glow)" />
        <path
          d="M3-55h20M1-32h24"
          stroke="var(--world-wood)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  willow: {
    tile: "-84 -166 168 172",
    places: { wide: [at(1118, 512, 1.12)], tall: [at(556, 312, 0.62)] },
    art: (
      <>
        <path d="M-10 4c6-40-6-66-2-104h22c-4 40 4 66 12 104Z" fill="var(--world-wood)" />
        <path
          d="M-78-52c-6-60 28-108 78-110 50 0 84 44 78 116-8-12-10-20-14-34-2 24-4 36-12 48-6-20-8-30-8-46-6 26-10 42-20 56-6-20-6-36-4-56-8 24-14 38-24 48-4-18-4-30-2-48-8 22-14 32-24 42-4-14-4-28-2-44-10 18-14 26-24 34-8-6-8-16-6-30-6 10-10 16-16 24Z"
          fill="var(--world-moss)"
        />
        <path
          d="M-46-86c4-28 22-46 46-50m18 6c18 8 30 26 32 48M-16-98c2-12 8-20 16-24"
          stroke="var(--world-reed)"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </>
    ),
  },
  fireflies: {
    tile: "-56 -62 112 74",
    places: {
      wide: [at(150, 420, 1.2), at(640, 270, 0.8), at(1090, 340, 1)],
      tall: [at(520, 547, 0.9), at(90, 443, 0.9), at(330, 295, 0.7)],
    },
    art: (
      <g data-twinkle="">
        {[
          [-40, -12, 3.4],
          [-18, -44, 2.8],
          [6, -20, 3.8],
          [28, -50, 2.6],
          [44, -8, 3.2],
        ].map(([x, y, r]) => (
          <g key={x} fill="var(--world-glow)">
            <circle cx={x} cy={y} r={r * 3} opacity=".18" />
            <circle cx={x} cy={y} r={r} />
          </g>
        ))}
      </g>
    ),
  },
  cabin: {
    tile: "-52 -84 104 90",
    places: { wide: [at(1062, 246, 0.82)], tall: [at(520, 253, 0.72)] },
    art: (
      <>
        <path d="M22-54v-24h11v32Z" fill="var(--world-stone)" />
        <path
          d="M28-84c-8-8 6-12-2-22"
          stroke="var(--world-foam)"
          strokeWidth="5"
          strokeLinecap="round"
          opacity=".35"
          fill="none"
        />
        <path d="M-38 3v-42L0-68l38 29V3Z" fill="var(--world-wood)" />
        <path d="m-50-32 50-42 50 42-7 7L0-61l-43 36Z" fill="var(--world-plank)" />
        <circle cx="-14" cy="-24" r="26" fill="var(--world-glow)" opacity=".18" />
        <path d="M-26-34h23v20h-23Z" fill="var(--world-glow)" />
        <path d="M-14.500-34v20M-26-24h23" stroke="var(--world-wood)" strokeWidth="2.5" />
        <path d="M10-30h17V3H10Z" fill="var(--world-night)" />
      </>
    ),
  },
  deer: {
    tile: "-48 -92 96 98",
    places: { wide: [at(142, 346, 0.82)], tall: [at(74, 230, 0.5)] },
    art: (
      <>
        <path
          d="M-24 2v-32m9 32-2-30M15 2v-32M24 2l-2-34"
          stroke="var(--world-ember)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M-31-45c18-9 36-6 48-6l8-24 13 3-7 38c-10 8-44 12-62 3Z"
          fill="var(--world-ember)"
        />
        <path d="M24-79c8-5 18-1 25 7-6 5-15 6-23 3Z" fill="var(--world-ember)" />
        <path d="m-31-45-8 8 9 3Z" fill="var(--world-petal)" />
        <path
          d="M27-79c-8-6-8-13-6-18m0 9-8-5m18 14c2-8 8-11 13-13m-7 6 1-9"
          stroke="var(--world-plank)"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="36" cy="-75" r="1.8" fill="var(--world-night)" />
      </>
    ),
  },
  "northern-lights": {
    tile: "-176 -104 352 132",
    sky: true,
    places: { wide: [at(440, 122, 1.35)], tall: [at(210, 132, 0.95)] },
    art: (
      <>
        <defs>
          <linearGradient id="fz-aurora-green" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#6fd6a4" stopOpacity="0" />
            <stop offset=".8" stopColor="#6fd6a4" stopOpacity=".5" />
            <stop offset="1" stopColor="#c9f5dd" stopOpacity=".12" />
          </linearGradient>
          <linearGradient id="fz-aurora-rose" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#d79ac4" stopOpacity="0" />
            <stop offset=".85" stopColor="#d79ac4" stopOpacity=".36" />
            <stop offset="1" stopColor="#d79ac4" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={curtain(26, 58, 1.4)} fill="url(#fz-aurora-rose)" />
        <path d={curtain(0, 62, 0)} fill="url(#fz-aurora-green)" />
      </>
    ),
  },
  swan: {
    tile: "-46 -62 92 74",
    places: { wide: [at(560, 470, 0.9)], tall: [at(250, 545, 0.85)] },
    art: (
      <>
        <ellipse cx="0" cy="4" rx="42" ry="7" fill="var(--world-shallows)" opacity=".6" />
        <path
          d="M-38-16C-30 2-10 6 8 5c18-1 26-12 22-24-3-9-12-14-6-24"
          stroke="var(--world-petal)"
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M-42-20c4 18 18 26 40 26 20 0 32-8 31-20-10-8-22-12-36-10-14 1-26 2-35 4Z"
          fill="var(--world-petal)"
        />
        <path d="M-34-20c10-12 32-16 48-6-6 12-30 18-48 6Z" fill="var(--world-heron)" />
        <path d="M22-48c4-8 14-8 17-1l9 5-12 2c-7 2-13-1-14-6Z" fill="var(--world-petal)" />
        <path d="m37-49 13 6-13 3Z" fill="var(--world-ember)" />
        <circle cx="33" cy="-47" r="1.8" fill="var(--world-night)" />
      </>
    ),
  },
  "blossom-tree": {
    tile: "-66 -128 132 134",
    places: { wide: [at(262, 372, 0.78)], tall: [at(150, 372, 0.66)] },
    art: (
      <>
        <path
          d="M-7 3c4-24 3-40-3-58l-20-22 8-4 18 18 4-34h9l-1 36 20-20 7 5L14-52c-4 20-3 36 2 55Z"
          fill="var(--world-wood)"
        />
        <g fill="var(--world-petal)">
          <circle cx="-34" cy="-78" r="24" />
          <circle cx="-8" cy="-100" r="27" />
          <circle cx="26" cy="-94" r="25" />
          <circle cx="42" cy="-70" r="19" />
        </g>
        <g fill="var(--world-shallows)">
          <circle cx="-42" cy="-72" r="5" />
          <circle cx="-22" cy="-96" r="5" />
          <circle cx="2" cy="-84" r="5" />
          <circle cx="16" cy="-108" r="5" />
          <circle cx="38" cy="-82" r="5" />
          <circle cx="-24" cy="-68" r="4" />
        </g>
        <path
          d="M-46-24h.1M34-30h.1M-28-8h.1M44-6h.1"
          stroke="var(--world-petal)"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </>
    ),
  },
  balloon: {
    tile: "-46 -112 92 116",
    sky: true,
    places: { wide: [at(905, 170, 0.8)], tall: [at(455, 175, 0.66)] },
    art: (
      <>
        <path
          d="M0-108c26 0 42 18 42 40 0 20-18 34-30 48h-24c-12-14-30-28-30-48 0-22 16-40 42-40Z"
          fill="var(--world-ember)"
        />
        <path
          d="M0-108c12 0 18 18 18 40 0 20-6 34-10 48H-8c-4-14-10-28-10-48 0-22 6-40 18-40Z"
          fill="var(--world-petal)"
        />
        <path
          d="M0-108c4 0 6 18 6 40S3-34 2-20h-4C-3-34-6-46-6-68s2-40 6-40Z"
          fill="var(--world-ember)"
        />
        <path d="M-10-20-7-8M10-20 7-8" stroke="var(--world-wood)" strokeWidth="2" />
        <path d="M-9-10H9L7 2H-7Z" fill="var(--world-plank)" />
      </>
    ),
  },
};

export function FindPlaced({ id, course }: { id: RiverFindId; course: CourseName }) {
  const drawing = FIND_DRAWINGS[id];
  return drawing.places[course].map(({ x, y, scale, flip }) => (
    <g
      key={`${x}-${y}`}
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}
    >
      {drawing.art}
    </g>
  ));
}

export function FindTile({ id }: { id: RiverFindId }) {
  return (
    <svg viewBox={FIND_DRAWINGS[id].tile} aria-hidden="true" focusable="false">
      {FIND_DRAWINGS[id].art}
    </svg>
  );
}

/** The room each find takes up on screen, so that words can keep off it. */
export function findBoxes(finds: readonly RiverFindId[], course: CourseName, scale: number) {
  return finds
    .filter((id) => !FIND_DRAWINGS[id].sky)
    .flatMap((id) => FIND_DRAWINGS[id].places[course])
    .map((place) => {
      const reach = 34 * place.scale * scale;
      const x = place.x * scale;
      const y = place.y * scale;
      return { left: x - reach, right: x + reach, top: y - reach * 1.5, bottom: y + reach * 0.4 };
    });
}
