/**
 * The course of the river, as plain geometry. One centreline gives the water, the banks and the
 * place of every task, so a leaf can never sit on dry land. `t` runs upstream: 0 is the water at
 * your feet, 1 is the source under the moon.
 */
type Knot = readonly [x: number, y: number, width: number];

export interface Course {
  width: number;
  height: number;
  horizon: number;
  samples: ReadonlyArray<{ x: number; y: number; w: number; t: number }>;
}

/** Horizontal stretches look thinner than vertical ones when seen from a low bank. */
const TILT = 0.55;
const STEPS = 14;

const WIDE: Knot[] = [
  [140, 700, 340],
  [250, 612, 280],
  [470, 505, 226],
  [800, 468, 196],
  [962, 395, 166],
  [760, 338, 138],
  [470, 310, 116],
  [332, 262, 92],
  [470, 224, 72],
  [700, 207, 52],
  [860, 189, 30],
  [905, 170, 14],
];
const TALL: Knot[] = [
  [470, 800, 300],
  [350, 747, 250],
  [200, 648, 206],
  [180, 556, 176],
  [380, 495, 152],
  [486, 421, 126],
  [380, 360, 102],
  [180, 321, 82],
  [150, 269, 60],
  [300, 232, 42],
  [400, 208, 26],
  [420, 190, 12],
];

function spline(a: number, b: number, c: number, d: number, u: number): number {
  return (
    0.5 *
    (2 * b +
      (c - a) * u +
      (2 * a - 5 * b + 4 * c - d) * u * u +
      (3 * b - a - 3 * c + d) * u * u * u)
  );
}

function buildCourse(width: number, height: number, horizon: number, knots: Knot[]): Course {
  const raw: Array<{ x: number; y: number; w: number; at: number }> = [];
  let at = 0;
  for (let i = 0; i < knots.length - 1; i++) {
    const near = [
      knots[Math.max(0, i - 1)],
      knots[i],
      knots[i + 1],
      knots[Math.min(knots.length - 1, i + 2)],
    ];
    const last = i === knots.length - 2;
    for (let step = 0; step < STEPS + (last ? 1 : 0); step++) {
      const u = step / STEPS;
      const [x, y, w] = [0, 1, 2].map((axis) =>
        spline(near[0][axis], near[1][axis], near[2][axis], near[3][axis], u),
      );
      const previous = raw.at(-1);
      if (previous) at += Math.hypot(x - previous.x, y - previous.y);
      raw.push({ x, y, w: Math.max(4, w), at });
    }
  }
  return {
    width,
    height,
    horizon,
    samples: raw.map((point) => ({ x: point.x, y: point.y, w: point.w, t: point.at / at })),
  };
}

export const COURSES = {
  wide: buildCourse(1200, 560, 172, WIDE),
  tall: buildCourse(600, 686, 192, TALL),
} as const;
export type CourseName = keyof typeof COURSES;

export function pointAt(course: Course, t: number) {
  const { samples } = course;
  const next = samples.findIndex((sample) => sample.t >= t);
  if (next <= 0) return { ...samples[next === 0 ? 0 : samples.length - 1], heading: 1 };
  const a = samples[next - 1];
  const b = samples[next];
  const u = (t - a.t) / (b.t - a.t || 1);
  return {
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    w: a.w + (b.w - a.w) * u,
    t,
    /** Which way the current faces here: 1 travels right on screen, -1 left. */
    heading: b.x >= a.x ? 1 : -1,
  };
}

function edge(course: Course, scale: number, extra: number) {
  const { samples } = course;
  return samples.map((sample, index) => {
    const a = samples[Math.max(0, index - 1)];
    const b = samples[Math.min(samples.length - 1, index + 1)];
    // Work on the ground, where the river has one true width, then tilt back to the screen.
    const dx = b.x - a.x;
    const dy = (b.y - a.y) / TILT;
    const length = Math.hypot(dx, dy) || 1;
    // Extra bank narrows with distance along with the water.
    const half = (sample.w / 2) * scale + extra * (sample.w / 200);
    return {
      x: sample.x - (dy / length) * half,
      y: sample.y + (dx / length) * half * TILT,
    };
  });
}

const at = (point: { x: number; y: number }) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;

/**
 * A band following the river. `scale` 1 is the full water, `extra` widens it into a bank. Built
 * from overlapping pieces that all wind the same way, so tight bends fill in instead of folding.
 */
export function band(course: Course, scale = 1, extra = 0): string {
  const right = edge(course, scale, extra);
  const left = edge(course, -scale, -extra);
  return course.samples
    .map((sample, index) => {
      // Slightly inside the edge: the straight pieces draw the bank, the discs fill the bends.
      const rx = ((sample.w / 2) * scale + extra * (sample.w / 200)) * 0.96;
      const ry = rx * TILT;
      const disc = `M${at({ x: sample.x - rx, y: sample.y })}a${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 1 ${(rx * 2).toFixed(1)} 0a${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 1 ${(-rx * 2).toFixed(1)} 0Z`;
      if (index === course.samples.length - 1) return disc;
      const quad = [right[index], right[index + 1], left[index + 1], left[index]];
      const area = quad.reduce((sum, point, corner) => {
        const next = quad[(corner + 1) % 4];
        return sum + point.x * next.y - next.x * point.y;
      }, 0);
      return `${disc}M${(area > 0 ? quad : quad.reverse()).map(at).join("L")}Z`;
    })
    .join("");
}

/** How far below the scene the glass meets the water, in scene units. */
export const WATERLINE = 100;
/** The sun, and later the moon, stands over the source. */
export const SUN_X: Record<CourseName, number> = { wide: 905, tall: 420 };

/** Where the land ends in front of you. `shaders.ts` repeats this line; keep the two in step. */
export function shoreAt(course: Course, x: number): number {
  return course.height + 26 + 10 * Math.sin(x * 0.006 + 0.6) + 5 * Math.sin(x * 0.017);
}

/**
 * The water as a strip of triangles for WebGL: x, y, distance upstream, side. Distance is counted
 * in river widths, so a glint looks as long to someone standing on it at any distance.
 */
export function currentRibbon(course: Course): Float32Array {
  const right = edge(course, 1, 0);
  const left = edge(course, -1, 0);
  let upstream = 0;
  return new Float32Array(
    course.samples.flatMap((sample, index) => {
      const previous = course.samples[index - 1];
      if (previous)
        upstream +=
          Math.hypot(sample.x - previous.x, sample.y - previous.y) / ((sample.w + previous.w) / 2);
      return [
        [right[index].x, right[index].y, upstream, 1],
        [left[index].x, left[index].y, upstream, -1],
      ].flat();
    }),
  );
}

/** An open line that keeps to one side of the current. */
export function currentLine(course: Course, side: number): string {
  return `M${edge(course, side, 0).map(at).join("L")}`;
}

const FIRST = 0.21;
const LAST = 0.9;
const WIDEST_GAP = 0.15;

/** Where each task waits. Few tasks stay close together at the near end. */
export function berths(count: number): number[] {
  if (count <= 0) return [];
  const gap = Math.min(WIDEST_GAP, (LAST - FIRST) / Math.max(1, count - 1));
  return Array.from({ length: count }, (_, index) => FIRST + index * gap);
}

const SOURCE = 0.965;
/** Where a focus session sets off and where it ends. */
export const JOURNEY = { start: 0.24, source: SOURCE } as const;

/**
 * The boat floats just short of the next open task. When all are done it sails to the source.
 */
export function boatBerth(completed: readonly boolean[]): number {
  const places = berths(completed.length);
  if (places.length === 0) return FIRST;
  const next = completed.indexOf(false);
  const gap = places.length > 1 ? places[1] - places[0] : WIDEST_GAP;
  return next === -1 ? SOURCE : places[next] - gap / 2;
}

export type LabelSide = "right" | "left" | "below" | "above";
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
const meet = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Where a title goes: its side, its width, and how far it is moved along that side. */
export type LabelSpot = { side: LabelSide; width: number; shift: number };

/** A title may be cut short to fit, but not to less than this share of its width. */
const SHORTEST = 0.5;

/**
 * Which side of its leaf each title goes on, so that no title covers a leaf or another title.
 * `null` where there is no room: that one shows in the tooltip and on its card instead. Titles
 * earlier in `order` choose first. `scenery` is kept clear where that costs no more than a
 * slightly shorter title. Everything is in screen pixels.
 */
export function labelSpots(
  places: ReadonlyArray<{ x: number; y: number }>,
  widths: readonly number[],
  frame: {
    width: number;
    height: number;
    leaf: number;
    line: number;
    /** Nothing goes above this line: the hint stands there. */
    top?: number;
    /** How far a title may reach past either side of the river. */
    spill?: number;
  },
  order: readonly number[] = places.map((_, index) => index),
  scenery: readonly Box[] = [],
): Array<LabelSpot | null> {
  const half = frame.leaf / 2;
  const rise = half * 0.7;
  const { top = -Infinity, spill = 0 } = frame;
  const leaves = places.map(({ x, y }) => ({
    left: x - half,
    top: y - rise,
    right: x + half,
    bottom: y + rise,
  }));
  const taken: Box[] = [];
  const spots: Array<LabelSpot | null> = places.map(() => null);

  const fits = (index: number, box: Box) =>
    box.left >= -spill &&
    box.right <= frame.width + spill &&
    box.top >= top &&
    box.bottom <= frame.height &&
    !leaves.some((leaf, other) => other !== index && meet(leaf, box)) &&
    !taken.some((other) => meet(other, box));

  const find = (index: number, width: number, clear: boolean): [LabelSpot, Box] | null => {
    const { x, y } = places[index];
    const row = { top: y - frame.line / 2, bottom: y + frame.line / 2 };
    const below = { top: y + rise, bottom: y + rise + frame.line };
    const above = { top: y - rise - frame.line, bottom: y - rise };
    // Above and below, a title may also start or end at its leaf instead of sitting centred.
    const slide = Math.max(0, width / 2 - half);
    const options: Array<[LabelSpot, Box]> = [
      [
        { side: "right", width, shift: 0 },
        { ...row, left: x + half, right: x + half + width },
      ],
      [
        { side: "left", width, shift: 0 },
        { ...row, left: x - half - width, right: x - half },
      ],
      ...[0, slide, -slide].flatMap((shift): Array<[LabelSpot, Box]> => {
        const column = { left: x + shift - width / 2, right: x + shift + width / 2 };
        return [
          [
            { side: "below", width, shift },
            { ...column, ...below },
          ],
          [
            { side: "above", width, shift },
            { ...column, ...above },
          ],
        ];
      }),
    ];
    return (
      options.find(
        ([, box]) => fits(index, box) && !(clear && scenery.some((thing) => meet(thing, box))),
      ) ?? null
    );
  };

  for (const index of order) {
    const tries: Array<[share: number, clear: boolean]> = [
      [1, true],
      [0.75, true],
      [1, false],
      [0.75, false],
      [SHORTEST, false],
    ];
    for (const [share, clear] of tries) {
      const found = find(index, widths[index] * share, clear);
      if (!found) continue;
      spots[index] = found[0];
      taken.push(found[1]);
      break;
    }
  }
  return spots;
}
