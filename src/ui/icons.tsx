import type { SVGProps } from "react";

/*
 * Line icons on a 24 grid, drawn with currentColor. Decorative by default (aria-hidden).
 * Labels always come from the text next to them or from an aria-label on the control.
 */
type IconProps = SVGProps<SVGSVGElement>;

export const IconSearch = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </Icon>
);

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconToday = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 9.5c2.2 0 2.2-1.6 4.5-1.6S9.7 9.5 12 9.5s2.2-1.6 4.5-1.6S18.7 9.5 21 9.5" />
    <path d="M3 14.5c2.2 0 2.2-1.6 4.5-1.6s2.2 1.6 4.5 1.6 2.2-1.6 4.5-1.6 2.2 1.6 4.5 1.6" />
    <path d="M3 19.5c2.2 0 2.2-1.6 4.5-1.6s2.2 1.6 4.5 1.6 2.2-1.6 4.5-1.6 2.2 1.6 4.5 1.6" />
  </Icon>
);

/** Three things, the first one ticked. */
export const IconTasks = (p: IconProps) => (
  <Icon {...p}>
    <path d="m3.5 6.5 1.8 1.8L8.5 5M11.5 6.5h9M11.5 12.5h9M11.5 18.5h9" />
    <circle cx="5.7" cy="12.5" r="1.6" />
    <circle cx="5.7" cy="18.5" r="1.6" />
  </Icon>
);

export const IconGear = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3.5v2.7M12 17.8v2.7M3.5 12h2.7M17.8 12h2.7M6 6l1.9 1.9M16.1 16.1 18 18M18 6l-1.9 1.9M7.9 16.1 6 18" />
    <circle cx="12" cy="12" r="6" />
  </Icon>
);

export const IconMore = (p: IconProps) => (
  <Icon {...p} fill="currentColor" stroke="none">
    <circle cx="5.5" cy="12" r="1.9" />
    <circle cx="12" cy="12" r="1.9" />
    <circle cx="18.5" cy="12" r="1.9" />
  </Icon>
);

export const IconSwap = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 8.5h14.5M15 5l3.5 3.5L15 12M20 15.5H5.5M9 12l-3.5 3.5L9 19" />
  </Icon>
);

export const IconCheck = (p: IconProps) => (
  <Icon {...p}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </Icon>
);

export const IconJournal = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 4.5h10.5L19 8v11.5H5Z" />
    <path d="M8.5 11h7M8.5 14.5h7M8.5 18h4" />
  </Icon>
);

/** A small cairn: stones set one on another. */
export const IconQuit = (p: IconProps) => (
  <Icon {...p}>
    <ellipse cx="12" cy="17.5" rx="8" ry="3" />
    <ellipse cx="11.4" cy="11.8" rx="5.6" ry="2.6" />
    <ellipse cx="12.4" cy="6.8" rx="3.4" ry="2.2" />
  </Icon>
);

export const IconSettings = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </Icon>
);

export const IconPlus = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const IconClose = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);

export const IconBack = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14.5 5.5 8 12l6.5 6.5" />
  </Icon>
);

export const IconUp = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6.5 14.5 12 9l5.5 5.5" />
  </Icon>
);

export const IconDown = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6.5 9.5 12 15l5.5-5.5" />
  </Icon>
);

export const IconFocus = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="7.5" />
    <circle cx="12" cy="12" r="2.5" />
  </Icon>
);

export const IconSnooze = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" />
  </Icon>
);

export const IconEddy = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 4.5a7.5 7.5 0 1 1-7.5 7.5" />
    <path d="M12 8.5a3.5 3.5 0 1 1-3.5 3.5" />
  </Icon>
);

export const IconDrop = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 6.5c4 0 7 2 7 6v7" />
    <path d="M12 12.5c0-3.5 2.6-5.5 7-5.5-.4 4-2.8 6-7 6Z" />
  </Icon>
);

export const IconTrash = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
  </Icon>
);

export const IconPause = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 6v12M15 6v12" />
  </Icon>
);

export const IconCalendar = (p: IconProps) => (
  <Icon {...p}>
    <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
    <path d="M4 10h16M8.5 3.5v3M15.5 3.5v3" />
  </Icon>
);

export const IconSend = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 12h14M13 6.5 18.5 12 13 17.5" />
  </Icon>
);

export const IconSun = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
  </Icon>
);

export const IconMoon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />
  </Icon>
);

/** A lotus on the water: what has been found along the river. */
export const IconFinds = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5c3 3 3.5 7 0 11-3.5-4-3-8 0-11Z" />
    <path d="M8.6 9.5C6 9 4 9.5 3 10.5c1 4 4.5 6 9 5.5 4.5.5 8-1.5 9-5.5-1-1-3-1.5-5.6-1" />
    <path d="M5 19.5c2.3 1 4.6 1 7 0s4.7-1 7 0" />
  </Icon>
);

/** Stepping stones: one task as several small ones. */
export const IconSteps = (p: IconProps) => (
  <Icon {...p}>
    <ellipse cx="6" cy="18" rx="3.5" ry="2" />
    <ellipse cx="12.5" cy="12" rx="3.5" ry="2" />
    <ellipse cx="18.5" cy="6" rx="3" ry="1.8" />
  </Icon>
);
export const IconLogOut = (p: IconProps) => (
  <Icon {...p}>
    <path d="M10 4H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 20h4" />
    <path d="M10 12h10m-3.5-3.5L20 12l-3.5 3.5" />
  </Icon>
);

/** Light on water: the assistant works on your words. */
export const IconSparkle = (p: IconProps) => (
  <Icon {...p}>
    <path d="M10 4.5c.8 4.2 2.3 5.7 6.5 6.5-4.2.8-5.7 2.3-6.5 6.5-.8-4.2-2.3-5.7-6.5-6.5 4.2-.8 5.7-2.3 6.5-6.5Z" />
    <path d="M18 15.5c.3 1.7 1 2.4 2.7 2.7-1.7.3-2.4 1-2.7 2.7-.3-1.7-1-2.4-2.7-2.7 1.7-.3 2.4-1 2.7-2.7Z" />
  </Icon>
);
