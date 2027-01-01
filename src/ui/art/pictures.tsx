/**
 * The small pictures of the river world: things that float by on a lily pad. All decoration, always
 * beside words. They take their colours from the river's palette, so they follow dusk, daylight and
 * night by themselves.
 */
import type { ReactNode } from "react";
import type { Mood } from "@/shared/mood";
import type { Helped, QuitType } from "@/shared/quit-options";
import river from "@/ui/river/river.module.css";
import { pictureKind, type PictureKind } from "./picture-kind";

const SAIL = "var(--boat-sail, #f6f1e4)";
const SAIL_SHADE = "var(--boat-sail-shade, #dcd6c4)";
const PAPER = "#fffaf0";
const PAPER_SHADE = "#e2d8c6";
const INK = "#3b2a52";
const RED = "var(--world-ember)";
const GOLD = "var(--world-glow)";
const BLUE = "var(--world-accent)";
const WOOD = "var(--world-wood)";
const PLANK = "var(--world-plank)";
const STONE = "var(--world-stone)";
const LEAF = "var(--world-leaf)";
const VEIN = "var(--world-leaf-vein)";
const PETAL = "var(--world-petal)";

function Canvas({ children, bare = false }: { children: ReactNode; bare?: boolean }) {
  return (
    <svg
      className={river.palette}
      viewBox="0 0 48 48"
      width="48"
      height="48"
      aria-hidden="true"
      focusable="false"
    >
      {bare ? null : (
        <>
          <ellipse cx="24" cy="41" rx="21" ry="6" fill="var(--world-deep)" opacity=".45" />
          <path
            d="M24 39 43 35c2 1 2 3 1 4-3 3-11 5-20 5S4 42 4 39s9-5 20-5c5 0 10 .6 13 1.6Z"
            fill="var(--world-moss)"
          />
        </>
      )}
      {children}
    </svg>
  );
}

const PICTURES: Record<PictureKind, ReactNode> = {
  phone: (
    <>
      <rect x="15" y="6" width="18" height="32" rx="4" fill={INK} />
      <rect x="17.5" y="10" width="13" height="21" rx="1.5" fill={BLUE} />
      <path
        d="M21 20c0-3 6-3 6 0M19 17c1-5 9-5 10 0"
        stroke={PAPER}
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="24" cy="34.5" r="1.5" fill={PAPER} />
    </>
  ),
  mail: (
    <>
      <rect x="8" y="14" width="32" height="22" rx="3" fill={PAPER} />
      <path d="M8 33 20 24h8l12 9v1a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3Z" fill={PAPER_SHADE} />
      <path
        d="m9 16 15 12 15-12"
        fill="none"
        stroke={RED}
        strokeWidth="2.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  ),
  basket: (
    <>
      <path d="M14 22C14 4 34 4 34 22" fill="none" stroke={WOOD} strokeWidth="3" />
      <circle cx="19" cy="20" r="5.5" fill={RED} />
      <circle cx="28" cy="19" r="5" fill={GOLD} />
      <path d="M31 21c0-6 4-9 7-9 0 5-2 9-7 9Z" fill={LEAF} />
      <path d="M9 21h30l-4 17H13Z" fill={PLANK} />
      <path
        d="M11 27h26M12.400 32.500h23.200M19 22l1 16M29 22l-1 16"
        stroke={WOOD}
        strokeWidth="1.600"
        opacity=".6"
      />
    </>
  ),
  coin: (
    <>
      {[34, 28.5, 23].map((y) => (
        <g key={y}>
          <path d={`M10 ${y}v4c0 6 28 6 28 0v-4Z`} fill="#b97c1e" />
          <ellipse cx="24" cy={y} rx="14" ry="4.800" fill={GOLD} />
        </g>
      ))}
      <circle cx="31" cy="11" r="7" fill={GOLD} />
      <circle cx="31" cy="11" r="4" fill="none" stroke="#b97c1e" strokeWidth="1.800" />
    </>
  ),
  book: (
    <>
      <path d="M5 15c7-4 14-3 19 1 5-4 12-5 19-1v22c-7-3-14-2-19 2-5-4-12-5-19-2Z" fill={RED} />
      <path
        d="M8 13c6-3 12-2 16 2v20c-4-4-10-5-16-3ZM40 13c-6-3-12-2-16 2v20c4-4 10-5 16-3Z"
        fill={PAPER}
      />
      <path
        d="M12 18c3-1 6-.5 8 1M12 23c3-1 6-.5 8 1M36 18c-3-1-6-.5-8 1M36 23c-3-1-6-.5-8 1"
        stroke={STONE}
        strokeWidth="1.800"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  pen: (
    <>
      <path d="M9 12h22l5 5v20H9Z" fill={PAPER} />
      <path d="M31 12v5h5Z" fill={PAPER_SHADE} />
      <path d="M13 20h12M13 25h15M13 30h8" stroke={STONE} strokeWidth="2" strokeLinecap="round" />
      <path d="m24 33 2-6L39 9c2-2 6 1 5 4L30 30Z" fill={GOLD} />
      <path d="m24 33 2-6 4 3Z" fill={INK} />
    </>
  ),
  laptop: (
    <>
      <rect x="10" y="11" width="28" height="20" rx="2.500" fill={INK} />
      <rect x="12.500" y="13.500" width="23" height="15" rx="1" fill={BLUE} />
      <path
        d="m18 18-3 3 3 3M26 24h6M24 17l-3 8"
        stroke={PAPER}
        strokeWidth="1.900"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M5 31h38l-2 5a3 3 0 0 1-3 2H10a3 3 0 0 1-3-2Z" fill={SAIL_SHADE} />
    </>
  ),
  people: (
    <>
      <path d="M22 38c0-9 3-13 10-13s10 4 10 13Z" fill={RED} />
      <circle cx="32" cy="17" r="7" fill="#e9b88f" />
      <path d="M25 16c0-9 14-9 14 0-4 0-5-3-7-3s-4 3-7 3Z" fill={WOOD} />
      <path d="M6 38c0-9 3-13 10-13s10 4 10 13Z" fill={BLUE} />
      <circle cx="16" cy="18" r="7" fill="#a96f4c" />
      <path d="M9 18c-1-11 15-11 14 0-2-1-3-5-7-5s-5 4-7 5Z" fill={INK} />
    </>
  ),
  heart: (
    <>
      <path d="M24 39C2 25 9 9 17 9c4 0 6 2 7 5 1-3 3-5 7-5 8 0 15 16-7 30Z" fill={RED} />
      <path d="M24 17v12M18 23h12" stroke={PAPER} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  weights: (
    <>
      <path d="M12 25h24" stroke={WOOD} strokeWidth="4" />
      <rect x="7" y="14" width="7" height="22" rx="3" fill={BLUE} />
      <rect x="34" y="14" width="7" height="22" rx="3" fill={BLUE} />
      <rect x="3" y="18" width="5" height="14" rx="2.500" fill={STONE} />
      <rect x="40" y="18" width="5" height="14" rx="2.500" fill={STONE} />
    </>
  ),
  shoe: (
    <>
      <path d="M7 16c3 3 8 2 10-2l12 12c4 2 12 1 13 8v2H7Z" fill={RED} />
      <path d="M6 34h37v2a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill={PAPER} />
      <path
        d="m20 22 4-3M24 26l4-3M28 29l3-3"
        stroke={PAPER}
        strokeWidth="2.200"
        strokeLinecap="round"
      />
    </>
  ),
  broom: (
    <>
      <path d="M36 5 24 23" stroke={WOOD} strokeWidth="3.400" strokeLinecap="round" />
      <path d="M18 19 30 27c0 6-4 11-9 13L7 32c6-2 10-7 11-13Z" fill="var(--world-reed)" />
      <path d="m18 19 12 8-1.500 3.500-12.500-8Z" fill={RED} />
      <path d="m13 31 6-6M17 34l6-7M21 37l5-7" stroke={WOOD} strokeWidth="1.400" opacity=".5" />
      <path
        d="m38 20 1.500 3.500L43 25l-3.500 1.500L38 30l-1.500-3.500L33 25l3.500-1.500Z"
        fill={GOLD}
      />
    </>
  ),
  shirt: (
    <>
      <path d="m16 9-11 7 4 8 5-2v16h20V22l5 2 4-8-11-7c-3 5-13 5-16 0Z" fill={BLUE} />
      <path d="M16 9c3 5 13 5 16 0l-3-1c-2 3-8 3-10 0Z" fill={PAPER} />
      <path d="M14 29h20" stroke={PAPER} strokeWidth="2.600" />
    </>
  ),
  tools: (
    <>
      <path d="m13 38 15-19" stroke={PLANK} strokeWidth="5" strokeLinecap="round" />
      <path d="M21 9c6-3 13-1 18 5l-4 1 1 5-7 5-9-11Z" fill={STONE} />
      <path d="M21 9c6-3 13-1 18 5l-4 1c-4-4-8-6-14-6Z" fill={SAIL} />
    </>
  ),
  plant: (
    <>
      <path d="M24 28C22 14 12 10 7 11c0 9 6 16 17 17Z" fill={LEAF} />
      <path d="M24 28c0-14 9-20 16-20 1 11-5 19-16 20Z" fill={LEAF} />
      <path
        d="M24 28c-1-7-6-12-12-14M24 28c1-8 6-13 12-16"
        stroke={VEIN}
        strokeWidth="1.600"
        fill="none"
      />
      <path d="M14 26h20l-3 13H17Z" fill={PLANK} />
      <path d="M12 24h24v5H12Z" fill={RED} />
    </>
  ),
  bowl: (
    <>
      <path
        d="M17 15c-3-4 3-5 0-9M25 15c-3-4 3-5 0-9M33 15c-3-4 3-5 0-9"
        stroke="var(--world-foam)"
        strokeWidth="2.400"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="24" cy="21" rx="18" ry="5" fill={GOLD} />
      <circle cx="18" cy="20" r="2.600" fill={RED} />
      <circle cx="28" cy="21" r="2.600" fill={LEAF} />
      <path d="M6 21c0 11 8 17 18 17s18-6 18-17c-4 4-32 4-36 0Z" fill={BLUE} />
    </>
  ),
  cup: (
    <>
      <path
        d="M19 13c-3-4 3-5 0-9M27 13c-3-4 3-5 0-9"
        stroke="var(--world-foam)"
        strokeWidth="2.400"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M34 21c9-2 9 11-1 11" fill="none" stroke={PAPER} strokeWidth="3.400" />
      <path d="M10 18h26v10c0 7-4 10-9 10h-8c-5 0-9-3-9-10Z" fill={PAPER} />
      <ellipse cx="23" cy="18" rx="13" ry="3.600" fill={WOOD} />
    </>
  ),
  drop: (
    <>
      <path d="M24 5c8 11 13 17 13 23a13 12 0 0 1-26 0c0-6 5-12 13-23Z" fill={BLUE} />
      <path
        d="M17 27c0 5 3 7 6 8"
        stroke={PAPER}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  gift: (
    <>
      <path
        d="M24 16C14 16 12 5 18 5c4 0 6 6 6 11 0-5 2-11 6-11 6 0 4 11-6 11Z"
        fill="none"
        stroke={GOLD}
        strokeWidth="3"
      />
      <rect x="10" y="22" width="28" height="16" rx="2" fill={RED} />
      <rect x="8" y="16" width="32" height="8" rx="2" fill={RED} />
      <path d="M8 24h32" stroke={INK} strokeWidth="1.500" opacity=".25" />
      <rect x="21" y="16" width="6" height="22" fill={GOLD} />
    </>
  ),
  bag: (
    <>
      <path
        d="M17 15V9h14v6"
        fill="none"
        stroke={WOOD}
        strokeWidth="3.200"
        strokeLinejoin="round"
      />
      <rect x="7" y="14" width="34" height="24" rx="4" fill={PLANK} />
      <path d="M14 14v24M34 14v24" stroke={WOOD} strokeWidth="3" />
      <circle cx="24" cy="26" r="5" fill={GOLD} />
    </>
  ),
  car: (
    <>
      <path d="M12 21c2-8 4-10 12-10s11 3 14 10Z" fill={SAIL} />
      <path d="M15 20c1-4 2-6 8-6v6ZM26 14c5 0 7 2 9 6h-9Z" fill={BLUE} />
      <path d="M5 23c0-2 2-3 4-3h30c3 0 4 2 4 4v9H5Z" fill={RED} />
      <circle cx="14" cy="34" r="5" fill={INK} />
      <circle cx="34" cy="34" r="5" fill={INK} />
      <circle cx="14" cy="34" r="2" fill={STONE} />
      <circle cx="34" cy="34" r="2" fill={STONE} />
    </>
  ),
  paw: (
    <>
      <path d="M24 22c6 0 11 6 11 11 0 6-7 5-11 5s-11 1-11-5c0-5 5-11 11-11Z" fill={PLANK} />
      <ellipse cx="11" cy="22" rx="4" ry="5" fill={PLANK} />
      <ellipse cx="37" cy="22" rx="4" ry="5" fill={PLANK} />
      <ellipse cx="18.500" cy="14" rx="4" ry="5.500" fill={PLANK} />
      <ellipse cx="29.500" cy="14" rx="4" ry="5.500" fill={PLANK} />
    </>
  ),
  moon: (
    <>
      <path d="M32 36A16 16 0 1 1 28 6c-9 7-7 24 4 30Z" fill="var(--world-moon)" />
      <path
        d="m35 9 1.500 3.500L40 14l-3.500 1.500L35 19l-1.500-3.500L30 14l3.500-1.500Z"
        fill={GOLD}
      />
      <circle cx="38" cy="26" r="1.800" fill={GOLD} />
    </>
  ),
  calendar: (
    <>
      <rect x="8" y="11" width="32" height="27" rx="4" fill={PAPER} />
      <path d="M8 15a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v5H8Z" fill={RED} />
      <path d="M16 7v7M32 7v7" stroke={WOOD} strokeWidth="3" strokeLinecap="round" />
      <path
        d="m17 29 5 4 9-8"
        stroke={BLUE}
        strokeWidth="3.600"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  leaf: (
    <>
      <path d="M8 34C7 16 20 7 42 7c1 20-11 32-34 27Z" fill={LEAF} />
      <path
        d="M11 32 34 14M20 25l-1-8M26 20l-1-7M21 25l9 1M27 20l8 1"
        stroke={VEIN}
        strokeWidth="1.800"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
};

export function Picture({ kind }: { kind: PictureKind }) {
  return <Canvas>{PICTURES[kind]}</Canvas>;
}

/** The picture for a task, guessed from its words. */
export function TaskPicture({ title }: { title: string }) {
  return <Picture kind={pictureKind(title)} />;
}

/* ----- Weather, for how a day felt ----- */

const CLOUD = "M14 33a8 8 0 0 1-1-16 12 12 0 0 1 22-2 9 9 0 0 1 1 18Z";
const WEATHER: Record<Mood, ReactNode> = {
  sun: (
    <>
      <path
        d="M24 3v6M24 39v6M3 24h6M39 24h6M9 9l4.500 4.500M34.500 34.500 39 39M39 9l-4.500 4.500M13.500 34.500 9 39"
        stroke={GOLD}
        strokeWidth="3.600"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24" r="10.500" fill={GOLD} />
    </>
  ),
  cloud: (
    <>
      <circle cx="33" cy="15" r="8.500" fill={GOLD} />
      <path d={CLOUD} fill={PAPER} transform="translate(-1 5)" />
      <path d="M8 33c5 3 24 3 30 0a9 9 0 0 1-4 5H13c-2 0-4-2-5-5Z" fill={PAPER_SHADE} />
    </>
  ),
  rain: (
    <>
      <path d={CLOUD} fill={STONE} transform="translate(0 -5)" />
      <path
        d="m15 34-2 7M24 34l-2 9M33 34l-2 7"
        stroke={BLUE}
        strokeWidth="3.600"
        strokeLinecap="round"
      />
    </>
  ),
  storm: (
    <>
      <path d={CLOUD} fill="#75658c" transform="translate(0 -5)" />
      <path d="M26 24 17 36h6l-3 9 11-13h-6l4-8Z" fill={GOLD} />
    </>
  ),
};

export function Weather({ mood }: { mood: Mood }) {
  return <Canvas bare>{WEATHER[mood]}</Canvas>;
}

/* ----- Habits someone wants to change ----- */

const HABITS: Record<QuitType, ReactNode> = {
  smoking: (
    <>
      <path
        d="M33 22c-5-5 5-7 0-15M39 22c-4-5 4-6 1-12"
        stroke="var(--world-foam)"
        strokeWidth="2.600"
        fill="none"
        strokeLinecap="round"
      />
      <rect x="6" y="27" width="11" height="8" rx="1.500" fill={GOLD} />
      <rect x="16" y="27" width="20" height="8" fill={PAPER} />
      <path d="M36 27h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4Z" fill={RED} />
    </>
  ),
  alcohol: (
    <>
      <path d="M13 7h22c1 12-3 18-11 18S12 19 13 7Z" fill={PAPER} opacity=".85" />
      <path d="M13.500 13h21c-.5 8-4 12-10.500 12S14 21 13.500 13Z" fill={RED} />
      <path d="M24 25v11M16 38h16" stroke={PAPER} strokeWidth="3.400" strokeLinecap="round" />
    </>
  ),
  cannabis: (
    <>
      <path
        d="M24 36c-2-8-3-20 0-31 3 11 2 23 0 31ZM23 34C15 30 10 22 9 13c8 4 13 12 14 21ZM25 34c8-4 13-12 14-21-8 4-13 12-14 21ZM22 36c-7 1-13-1-17-7 7-1 13 2 17 7ZM26 36c7 1 13-1 17-7-7-1-13 2-17 7Z"
        fill={LEAF}
      />
      <path d="M24 35v6" stroke={VEIN} strokeWidth="2.400" strokeLinecap="round" />
    </>
  ),
  phone: PICTURES.phone,
  gaming: (
    <>
      <path d="M13 15h22c7 0 10 20 5 22-4 1-6-6-9-6H17c-3 0-5 7-9 6-5-2-2-22 5-22Z" fill={BLUE} />
      <path d="M16 19v8M12 23h8" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
      <circle cx="31" cy="25.500" r="2.300" fill={GOLD} />
      <circle cx="35" cy="20.500" r="2.300" fill={RED} />
    </>
  ),
  gambling: (
    <>
      <rect x="6" y="17" width="20" height="20" rx="4" fill={PAPER} transform="rotate(-8 16 27)" />
      <rect x="24" y="12" width="18" height="18" rx="4" fill={RED} transform="rotate(14 33 21)" />
      <g fill={INK}>
        <circle cx="11.500" cy="23" r="2" />
        <circle cx="16" cy="27" r="2" />
        <circle cx="20.500" cy="31" r="2" />
      </g>
      <g fill={PAPER}>
        <circle cx="30" cy="17.500" r="1.900" />
        <circle cx="36" cy="24.500" r="1.900" />
      </g>
    </>
  ),
  pornography: (
    <>
      <rect x="6" y="10" width="36" height="24" rx="3" fill={INK} />
      <path d="M12 22c6-8 18-8 24 0-6 8-18 8-24 0Z" fill={PAPER} />
      <circle cx="24" cy="22" r="4" fill={INK} />
      <path d="M12 32 36 12" stroke={RED} strokeWidth="3.600" strokeLinecap="round" />
      <path d="M17 38h14" stroke={STONE} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  sugar: (
    <>
      <path d="M12 24h24l-4 15H16Z" fill={BLUE} />
      <path d="m19 25 1 13M29 25l-1 13M24 25v13" stroke={PAPER} strokeWidth="1.600" opacity=".7" />
      <path d="M10 25c-2-6 3-9 6-9 1-6 15-6 16 0 4 0 8 3 6 9Z" fill={PETAL} />
      <circle cx="24" cy="9" r="3.800" fill={RED} />
      <path
        d="m16 20 2 1M30 19l-2 2M23 16l2 1"
        stroke={GOLD}
        strokeWidth="2.200"
        strokeLinecap="round"
      />
    </>
  ),
  caffeine: PICTURES.cup,
  custom: (
    <>
      <path
        d="M21 5h6v9c6 2 8 6 8 11v10a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V25c0-5 2-9 8-11Z"
        fill={BLUE}
        opacity=".75"
      />
      <rect x="20" y="3" width="8" height="5" rx="1.500" fill={PLANK} />
      <path d="M18 23h12v11H18Z" fill={PAPER} transform="rotate(-8 24 28)" />
      <path
        d="m21 27 6-1M21.500 30.500l6-1"
        stroke={RED}
        strokeWidth="1.700"
        strokeLinecap="round"
      />
    </>
  ),
};

export function HabitPicture({ type }: { type: QuitType }) {
  return <Canvas>{HABITS[type]}</Canvas>;
}

/* ----- What helped with an urge ----- */

const HOURGLASS = (
  <>
    <path
      d="M14 8h20c0 10-7 12-7 15s7 5 7 15H14c0-10 7-12 7-15s-7-5-7-15Z"
      fill={PAPER}
      opacity=".85"
    />
    <path d="M17 13h14c-2 5-6 7-7 9-1-2-5-4-7-9ZM16 37c1-6 5-7 8-7s7 1 8 7Z" fill={GOLD} />
    <path d="M12 7h24M12 39h24" stroke={WOOD} strokeWidth="4" strokeLinecap="round" />
  </>
);
const WIND = (
  <path
    d="M6 18h22c7 0 7-10 1-10-4 0-5 4-3 6M5 26h32c7 0 6 9 0 9-4 0-5-3-3-5M9 33h14"
    fill="none"
    stroke={BLUE}
    strokeWidth="3.800"
    strokeLinecap="round"
  />
);
const HAND = (
  <>
    <circle cx="20" cy="24" r="13" fill={RED} />
    <path
      d="M9 19c8 0 15 4 20 13M12 14c8 1 15 6 19 14M8 26c6 0 11 3 15 10"
      stroke={PETAL}
      strokeWidth="2"
      fill="none"
    />
    <path
      d="M31 31c5 6 10 4 12-1"
      stroke={RED}
      strokeWidth="2.600"
      fill="none"
      strokeLinecap="round"
    />
    <path d="M40 7 26 27" stroke={PLANK} strokeWidth="3" strokeLinecap="round" />
  </>
);
const HELPED_ART: Partial<Record<Helped, ReactNode>> = {
  waiting: HOURGLASS,
  breathing: WIND,
  moving: PICTURES.shoe,
  water: PICTURES.drop,
  hands: HAND,
  person: PICTURES.people,
};

export function HelpedPicture({ helped }: { helped: Helped }) {
  return <Canvas>{HELPED_ART[helped] ?? PICTURES.leaf}</Canvas>;
}

/* ----- Projects are islands ----- */

const ISLAND_TREES = [
  [60, 34, 0.9],
  [34, 38, 0.75],
  [72, 42, 0.65],
  [46, 32, 1.1],
  [24, 44, 0.55],
] as const;

/** An island gets greener as its tasks are finished. `grown` runs from 0 to 1. */
export function Island({ grown, plain = false }: { grown: number; plain?: boolean }) {
  const share = Math.min(1, Math.max(0, grown));
  const trees = Math.round(share * ISLAND_TREES.length);
  return (
    <svg className={river.palette} viewBox="0 0 96 68" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="54" rx="45" ry="12" fill="var(--world-water)" opacity=".8" />
      <path
        d="M8 52c8 4 14 4 20 0M68 60c8 3 14 2 18-1M36 64c6 2 10 2 14 0"
        fill="none"
        stroke="var(--world-foam)"
        strokeWidth="1.600"
        strokeLinecap="round"
        opacity=".7"
      />
      <path
        d="M12 52c6-14 20-18 36-18s30 4 36 18c-10 8-62 8-72 0Z"
        fill="var(--world-bank-shadow)"
      />
      <path d="M12 50c6-14 20-18 36-18s30 4 36 18c-10 8-62 8-72 0Z" fill="var(--world-bank)" />
      <path
        d="M20 46c6-11 16-14 28-14s22 3 28 14c-10 5-46 5-56 0Z"
        fill="var(--world-moss)"
        opacity={0.35 + share * 0.65}
        transform={`translate(48 46) scale(${0.45 + share * 0.55}) translate(-48 -46)`}
      />
      {ISLAND_TREES.slice(0, trees).map(([x, y, scale]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale * 0.32})`}>
          <path d="M-4 3v-16h8V3Z" fill={WOOD} />
          <path
            d="M-30-8 0-52 30-8ZM-24-32 0-74 24-32ZM-17-56 0-92 17-56Z"
            fill="var(--world-tree)"
          />
        </g>
      ))}
      {trees === 0 && !plain ? (
        <path
          d="M48 40v-9c-5 0-8-3-8-7 5 0 8 3 8 7 0-5 3-8 8-8 0 5-3 8-8 8"
          fill={LEAF}
          stroke={VEIN}
          strokeWidth="1.400"
        />
      ) : null}
      {share === 1 ? (
        <>
          <path d="M80 46V26" stroke={WOOD} strokeWidth="2" strokeLinecap="round" />
          <path d="M80 26l-12 4 12 5Z" fill={RED} />
        </>
      ) : null}
    </svg>
  );
}

/** Every island at once. */
export function Archipelago() {
  return (
    <svg className={river.palette} viewBox="0 0 96 68" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="52" rx="45" ry="14" fill="var(--world-water)" opacity=".8" />
      {[
        [26, 46, 0.42],
        [68, 42, 0.36],
        [50, 60, 0.5],
      ].map(([x, y, scale]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale}) translate(-48 -46)`}>
          <path d="M12 50c6-14 20-18 36-18s30 4 36 18c-10 8-62 8-72 0Z" fill="var(--world-bank)" />
          <path d="M20 46c6-11 16-14 28-14s22 3 28 14c-10 5-46 5-56 0Z" fill="var(--world-moss)" />
          <g transform="translate(48 38) scale(.5)">
            <path d="M-4 3v-16h8V3Z" fill={WOOD} />
            <path
              d="M-30-8 0-52 30-8ZM-24-32 0-74 24-32ZM-17-56 0-92 17-56Z"
              fill="var(--world-tree)"
            />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Tasks without a project drift on a raft. */
export function Raft() {
  return (
    <svg className={river.palette} viewBox="0 0 96 68" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="54" rx="45" ry="12" fill="var(--world-water)" opacity=".8" />
      <path d="M50 46V12" stroke={WOOD} strokeWidth="3" strokeLinecap="round" />
      <path d="M53 14c12 4 17 12 18 24H53Z" fill={SAIL} />
      <path d="M47 18c-9 4-13 11-14 20h14Z" fill={SAIL_SHADE} />
      {[46, 51, 56].map((y) => (
        <rect
          key={y}
          x="16"
          y={y - 2}
          width="64"
          height="6"
          rx="3"
          fill={PLANK}
          stroke={WOOD}
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

/** A place for an island that is not there yet. */
export function NewIsland() {
  return (
    <svg className={river.palette} viewBox="0 0 96 68" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="52" rx="45" ry="13" fill="var(--world-water)" opacity=".5" />
      <path
        d="M14 50c6-14 19-18 34-18s28 4 34 18c-10 7-58 7-68 0Z"
        fill="none"
        stroke="var(--world-foam)"
        strokeWidth="2.400"
        strokeDasharray="5 5"
      />
      <path
        d="M48 34v16M40 42h16"
        stroke="var(--world-foam)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
