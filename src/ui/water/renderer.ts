/**
 * Draws the water. Plain WebGL2, loaded after the page is usable.
 *
 * The canvas sits on the page, not on the screen, and is a little taller than the screen. When
 * someone scrolls, the browser moves the picture with the content; the next frame moves the canvas
 * and redraws the same page pixels, so the waterline never slides against the river above it.
 */
import { readPrefs, subscribePrefs } from "@/ui/a11y/prefs";
import { COURSES, currentRibbon, SUN_X, WATERLINE } from "@/ui/river/course";
import {
  DEPTHS_FRAGMENT,
  DEPTHS_VERTEX,
  MAX_RIPPLES,
  RIVER_FRAGMENT,
  RIVER_VERTEX,
} from "./shaders";
import { readWaterScene, SPLASH_EVENT, subscribeWater, type WaterScene } from "./water-state";

type Rgb = [number, number, number];

/** Extra picture above and below the screen, for the frames a scroll gets ahead of us. */
const OVERSCAN = 160;
/** With no river on the page the surface is just out of sight overhead. */
const SUBMERGED = -36;
const RIPPLE_LIFE = 3.4;
const IDLE_FRAME = 1000 / 31;

const PAGE_COLORS = {
  uTop: "--water-top",
  uMid: "--water-mid",
  uLow: "--water-low",
  uLight: "--water-light",
  uFoam: "--water-foam",
  uBed: "--water-bed",
  uSky: "--water-sky",
  uHorizon: "--water-horizon",
} as const;
const SCENE_COLORS = {
  uShallows: "--world-shallows",
  uWater: "--world-water",
  uDeep: "--world-deep",
  uFoam: "--world-foam",
  uSun: "--world-moon",
} as const;

function rgb(style: CSSStyleDeclaration, name: string): Rgb {
  const hex = style.getPropertyValue(name).trim().replace("#", "");
  const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
  const value = Number.parseInt(full, 16);
  if (full.length !== 6 || Number.isNaN(value)) return [0, 0, 0];
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

function build(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("The water could not start.");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl
      .getAttachedShaders(program)
      ?.map((shader) => gl.getShaderInfoLog(shader))
      .join("\n");
    throw new Error(`The water could not start. ${log || gl.getProgramInfoLog(program)}`);
  }
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at(name: string) {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
      return places.get(name) ?? null;
    },
  };
}

/** One strip of triangles per vertex layout, given as a list of attribute names and sizes. */
function strip(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  data: Float32Array,
  layout: ReadonlyArray<readonly [string, number]>,
) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const stride = layout.reduce((sum, [, size]) => sum + size, 0);
  let offset = 0;
  for (const [name, size] of layout) {
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride * 4, offset * 4);
    offset += size;
  }
  return { vao, count: data.length / stride };
}

function createPicture(gl: WebGL2RenderingContext) {
  const river = build(gl, RIVER_VERTEX, RIVER_FRAGMENT);
  const depths = build(gl, DEPTHS_VERTEX, DEPTHS_FRAGMENT);
  const ribbonLayout = [
    ["aPlace", 2],
    ["aCurrent", 2],
  ] as const;
  const picture = {
    river,
    depths,
    ribbons: {
      wide: strip(gl, river.program, currentRibbon(COURSES.wide), ribbonLayout),
      tall: strip(gl, river.program, currentRibbon(COURSES.tall), ribbonLayout),
    },
    page: strip(gl, depths.program, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [
      ["aCorner", 2],
    ]),
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return picture;
}

/** Starts drawing into `canvas`. Returns the way to stop, or null where WebGL2 is missing. */
export function startWater(canvas: HTMLCanvasElement): (() => void) | null {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  let picture = createPicture(gl);

  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ripples: Array<{ x: number; y: number; born: number; strength: number }> = [];

  let frame = 0;
  let stopped = false;
  let lost = false;
  let still = true;
  let dirty = true;
  let clock = 40; // seconds the water has been moving; starts mid-flow
  let lastTick = 0;
  let lastDraw = 0;
  let scene: WaterScene | null = readWaterScene();
  let line: number | null = null;
  let settled = false;
  let colorsDue = true;
  let shown: Record<string, Rgb> = {};
  let wanted: Record<string, Rgb> = {};
  let glare = 1;
  // Fewer pixels when the device cannot keep up. Water is soft, so this is hard to notice.
  let detail = Math.min(window.devicePixelRatio || 1, 1.25);
  let slow = 0;
  let pointer = { x: -1e4, y: -1e4, at: 0 };
  let pressed = { x: 0, y: 0, at: -1e9 };

  function readColors() {
    const page = getComputedStyle(root);
    wanted = {};
    for (const [uniform, token] of Object.entries(PAGE_COLORS))
      wanted[`page.${uniform}`] = rgb(page, token);
    glare = Number.parseFloat(page.getPropertyValue("--water-glare")) || 1;
    const world = getComputedStyle(scene?.element ?? root);
    if (scene)
      for (const [uniform, token] of Object.entries(SCENE_COLORS))
        wanted[`scene.${uniform}`] = rgb(world, token);
    colorsDue = false;
  }

  function blendColors(share: number): boolean {
    let changing = false;
    for (const [key, target] of Object.entries(wanted)) {
      const now = shown[key];
      if (!now || share >= 1) {
        shown[key] = [...target];
        continue;
      }
      for (let i = 0; i < 3; i++) {
        const gap = target[i] - now[i];
        if (Math.abs(gap) < 0.002) now[i] = target[i];
        else {
          now[i] += gap * share;
          changing = true;
        }
      }
    }
    return changing;
  }

  function addRipple(clientX: number, clientY: number, strength: number) {
    if (still) return;
    ripples.push({ x: clientX, y: clientY + window.scrollY, born: clock, strength });
    if (ripples.length > MAX_RIPPLES) ripples.shift();
    wake();
  }

  function draw(now: number) {
    frame = 0;
    if (stopped || lost || !gl) return;
    const step = Math.min(0.1, (now - lastTick) / 1000);
    const lively = ripples.length > 0 || !settled || dirty;
    // Slow water does not need every frame. Anything a person did does.
    if (!lively && now - lastDraw < IDLE_FRAME) {
      frame = requestAnimationFrame(draw);
      return;
    }
    if (!still && lively && lastTick) {
      slow = now - lastTick > 40 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 60 && detail > 0.8) {
        detail = Math.max(0.8, detail * 0.85);
        slow = 0;
      }
    }
    lastTick = now;
    lastDraw = now;
    dirty = false;
    if (!still) clock += step;
    while (ripples.length > 0 && clock - ripples[0].born > RIPPLE_LIFE) ripples.shift();

    // Measure first, then write, so the browser lays the page out once.
    const width = root.clientWidth;
    const height = window.innerHeight + OVERSCAN * 2;
    const top = window.scrollY - OVERSCAN;
    const pageHeight = document.body.offsetHeight;
    const box = scene?.element.getBoundingClientRect();
    const course = scene ? COURSES[scene.course] : null;
    const scale = box && course ? box.width / course.width : 0;
    const sceneTop = box ? box.top + window.scrollY : 0;
    const target = course ? sceneTop + (course.height + WATERLINE) * scale : SUBMERGED;
    if (line === null || still || settled) line = target;
    else {
      line += (target - line) * (1 - Math.exp(-step * 4.2));
      if (Math.abs(target - line) < 0.6) line = target;
    }
    settled = line === target;
    if (colorsDue) readColors();
    const recoloring = blendColors(still ? 1 : 1 - Math.exp(-step * 5));

    const pixelsWide = Math.max(1, Math.round(width * detail));
    const pixelsHigh = Math.max(1, Math.round(height * detail));
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
      canvas.style.height = `${height}px`;
    }
    canvas.style.transform = `translate3d(0, ${top}px, 0)`;
    gl.viewport(0, 0, pixelsWide, pixelsHigh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const rings = new Float32Array(MAX_RIPPLES * 4);
    ripples.forEach((ripple, index) =>
      rings.set([ripple.x, ripple.y, clock - ripple.born, ripple.strength], index * 4),
    );
    const share = (part: typeof picture.river) => {
      gl.useProgram(part.program);
      gl.uniform1f(part.at("uTime"), clock);
      gl.uniform4fv(part.at("uRipples"), rings);
      gl.uniform1i(part.at("uRippleCount"), ripples.length);
      gl.uniform4f(part.at("uView"), 0, top, width, height);
      gl.uniform3f(part.at("uScene"), box?.left ?? 0, sceneTop, scale);
    };

    if (scene && course && sceneTop + course.height * scale > top) {
      share(picture.river);
      for (const uniform of Object.keys(SCENE_COLORS))
        gl.uniform3fv(picture.river.at(uniform), shown[`scene.${uniform}`]);
      gl.uniform3f(picture.river.at("uCourse"), course.horizon, course.height, SUN_X[scene.course]);
      const ribbon = picture.ribbons[scene.course];
      gl.bindVertexArray(ribbon.vao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, ribbon.count);
    }

    share(picture.depths);
    for (const uniform of Object.keys(PAGE_COLORS))
      gl.uniform3fv(picture.depths.at(uniform), shown[`page.${uniform}`]);
    gl.uniform3fv(picture.depths.at("uDeep"), shown["scene.uDeep"] ?? shown["page.uTop"]);
    gl.uniform1f(picture.depths.at("uHeight"), course?.height ?? 0);
    // On phones the bar across the bottom would hide the bed, so it lies a little higher.
    gl.uniform2f(picture.depths.at("uPage"), width, pageHeight - (width < 960 ? 128 : 54));
    gl.uniform1f(picture.depths.at("uLine"), line);
    gl.uniform1f(
      picture.depths.at("uSunAt"),
      box && scene ? box.left + SUN_X[scene.course] * scale : width * 0.72,
    );
    gl.uniform1f(picture.depths.at("uGlare"), glare);
    gl.bindVertexArray(picture.page.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, picture.page.count);

    if (recoloring) dirty = true;
    if (!still || dirty) frame = requestAnimationFrame(draw);
  }

  /** Something changed: draw it on the next frame, even when the water is still. */
  function wake() {
    dirty = true;
    if (!frame && !stopped && !lost) {
      lastTick = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }

  function followMotion() {
    const prefs = readPrefs();
    still = prefs.water === "still" || prefs.motion === "less" || reduce.matches;
    if (still) ripples.length = 0;
    wake();
  }
  function followState() {
    const next = readWaterScene();
    if (next !== scene) {
      settled = false;
      scene = next;
    }
    colorsDue = true;
    wake();
  }
  function onScroll() {
    wake();
  }
  function onMove(event: PointerEvent) {
    if (event.pointerType !== "mouse" || still) return;
    const now = performance.now();
    const moved = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
    if (moved < 44 || now - pointer.at < 70) return;
    pointer = { x: event.clientX, y: event.clientY, at: now };
    addRipple(event.clientX, event.clientY, 0.26);
  }
  function onPress(event: PointerEvent) {
    pressed = { x: event.clientX, y: event.clientY, at: performance.now() };
    addRipple(event.clientX, event.clientY, 0.85);
  }
  function onSplash() {
    let { x, y } = pressed;
    if (performance.now() - pressed.at > 4000) {
      const box = document.activeElement?.getBoundingClientRect();
      x = box?.width ? box.left + box.width / 2 : window.innerWidth / 2;
      y = box?.width ? box.top + box.height / 2 : window.innerHeight / 2;
    }
    addRipple(x, y, 2.4);
  }
  function onLost(event: Event) {
    event.preventDefault();
    lost = true;
    root.removeAttribute("data-water");
  }
  function onRestored() {
    if (!gl) return;
    picture = createPicture(gl);
    lost = false;
    root.setAttribute("data-water", "live");
    wake();
  }

  const colorsMayChange = new MutationObserver(() => {
    colorsDue = true;
    wake();
  });
  colorsMayChange.observe(root, {
    attributeFilter: ["data-palette", "data-light", "data-theme"],
  });
  const pageMayGrow = new ResizeObserver(wake);
  pageMayGrow.observe(document.body);
  const stopPrefs = subscribePrefs(followMotion);
  const stopState = subscribeWater(followState);
  reduce.addEventListener("change", followMotion);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", wake);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onPress, { passive: true });
  window.addEventListener(SPLASH_EVENT, onSplash);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  root.setAttribute("data-water", "live");
  followMotion();

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    colorsMayChange.disconnect();
    pageMayGrow.disconnect();
    stopPrefs();
    stopState();
    reduce.removeEventListener("change", followMotion);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", wake);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onPress);
    window.removeEventListener(SPLASH_EVENT, onSplash);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    root.removeAttribute("data-water");
    shown = {};
  };
}
