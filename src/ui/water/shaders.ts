/**
 * The water, in two programs that share one light and one set of ripples.
 *
 * RIVER fills the course drawn on Today, as a ribbon whose coordinates follow the current.
 * DEPTHS covers the page: the near surface, the waterline, and everything below it down to the bed.
 * All positions are page pixels, so the picture is fixed to the page and scrolls with it.
 */
export const MAX_RIPPLES = 12;

const COMMON = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec4 uRipples[${MAX_RIPPLES}]; // x, y, age, strength
uniform int uRippleCount;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/* xy: how far the surface leans, z: its height. squash flattens rings seen from a low bank. */
vec3 ripples(vec2 at, float squash) {
  vec3 sum = vec3(0);
  for (int i = 0; i < uRippleCount; i++) {
    vec4 ripple = uRipples[i];
    vec2 away = (at - ripple.xy) * vec2(1, squash);
    float far = length(away), reach = 150. * ripple.z, width = 16. + 26. * ripple.z;
    float off = (far - reach) / width;
    if (abs(off) > 2.6) continue;
    float force = exp(-off * off) * exp(-1.5 * ripple.z) * ripple.w;
    sum += force * vec3(away / max(far, 1.) * sin(off * 4.), cos(off * 4.));
  }
  return sum;
}
`;

export const RIVER_VERTEX = /* glsl */ `#version 300 es
in vec2 aPlace;   // scene units
in vec2 aCurrent; // distance upstream in river widths, side from -1 to 1
uniform vec3 uScene;  // page x, page y, pixels per scene unit
uniform vec4 uView;   // page x, page y, width, height
out vec2 vPage, vPlace, vCurrent;
void main() {
  vPlace = aPlace;
  vCurrent = aCurrent;
  vPage = uScene.xy + aPlace * uScene.z;
  vec2 clip = (vPage - uView.xy) / uView.zw * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0, 1);
}`;

export const RIVER_FRAGMENT = /* glsl */ `#version 300 es
${COMMON}
uniform vec3 uShallows, uWater, uDeep, uFoam, uSun;
uniform vec3 uCourse; // horizon, height, sun x
in vec2 vPage, vPlace, vCurrent;
out vec4 color;
void main() {
  float down = clamp((vPlace.y - uCourse.x) / (uCourse.y - uCourse.x), 0., 1.);
  vec3 water = down < .28 ? mix(uShallows, uWater, down / .28) : mix(uWater, uDeep, (down - .28) / .72);
  float side = abs(vCurrent.y);
  water = mix(water, uShallows, .16 * smoothstep(.72, .5, side));

  vec3 ring = ripples(vPage, 1.8);
  // The middle of a river runs faster than its edges.
  vec2 flow = vec2(vCurrent.x * 2.1 + uTime * mix(.34, .2, side), vCurrent.y * 5.5) + ring.xy * .6;
  float swell = noise(flow * vec2(.7, .6) + 4.) * .6 + noise(flow * vec2(1.7, 1.2)) * .4;
  water *= .93 + .16 * swell;

  // Long thin glints lying along the current, crowded together below the sun.
  float under = exp(-pow((vPlace.x - uCourse.z) / 90., 2.)) * smoothstep(.45, 0., down);
  float streak = noise(vec2(flow.x * 1.3, flow.y * 2.6)) * .62 + noise(vec2(flow.x * 2.9 + 7., flow.y * 1.6)) * .38;
  float cut = .69 - .2 * under;
  water = mix(water, mix(uFoam, uSun, under), smoothstep(cut, cut + .05, streak) * mix(.5, .85, under));
  water += uFoam * max(ring.z, 0.) * .3;

  color = vec4(water, 1) * smoothstep(1., .955, side);
}`;

export const DEPTHS_VERTEX = /* glsl */ `#version 300 es
in vec2 aCorner;
uniform vec4 uView;
out vec2 vPage;
void main() {
  vPage = uView.xy + vec2(aCorner.x + 1., 1. - aCorner.y) * .5 * uView.zw;
  gl_Position = vec4(aCorner, 0, 1);
}`;

export const DEPTHS_FRAGMENT = /* glsl */ `#version 300 es
${COMMON}
uniform vec3 uTop, uMid, uLow, uLight, uFoam, uBed, uSky, uHorizon, uDeep;
uniform vec3 uScene;   // page x, page y, pixels per scene unit; zero scale when there is no scene
uniform float uHeight; // scene height in its own units
uniform vec2 uPage;    // page width, and where the bed lies
uniform float uLine;   // page y of the waterline
uniform float uSunAt;  // page x the light comes from
uniform float uGlare;  // how strongly light shows: bright water needs more to be seen
in vec2 vPage;
out vec4 color;

/* A net of light, as a wavy surface throws it on whatever lies below. */
float net(vec2 p, float t) {
  float light = 0.;
  for (int i = 0; i < 3; i++) {
    float n = float(i);
    p = mat2(.8, .6, -.6, .8) * p + vec2(t * .05, -t * .035) + n * 2.7;
    vec2 q = p + .62 * sin(p.yx * 1.35 + t * (.22 + n * .05) + n) + .3 * sin(p.yx * 2.9 - t * .3);
    float line = 1. - abs(sin(q.x * 1.9) + sin(q.y * 1.9)) * .5;
    light += pow(line, 9.) * (.55 - n * .1);
    p *= 1.23;
  }
  return light;
}

float shore(float x) {
  return uHeight + 26. + 10. * sin(x * .006 + .6) + 5. * sin(x * .017);
}

void main() {
  vec3 ring = ripples(vPage, 1.);
  float edge = ripples(vec2(vPage.x, uLine), 1.).z;
  float x = vPage.x;
  float line = uLine + 3.4 * sin(x * .0105 + uTime * .55) + 2.2 * sin(x * .023 - uTime * .8)
             + 1.1 * sin(x * .051 + uTime * 1.3) - 9. * edge;
  float depth = vPage.y - line;

  if (depth < 0.) {
    if (uScene.z <= 0.) {
      // The river has gone but the water is still rising to where it used to be.
      color = vec4(mix(uSky, uHorizon, smoothstep(-420., 0., depth)), 1);
      return;
    }
    // The near surface, between the far shore and the glass.
    vec2 place = (vPage - uScene.xy) / uScene.z;
    float out_ = place.y - shore(place.x);
    if (out_ < 0.) { color = vec4(0); return; }
    float near = clamp(out_ / 74., 0., 1.);
    vec2 wave = vec2(place.x * mix(.026, .011, near), out_ * mix(.3, .1, near));
    wave += ripples(vPage, 2.6).xy * 1.4;
    float streak = noise(wave + vec2(uTime * .16, -uTime * .1)) * .6
                 + noise(wave * vec2(2.3, 1.9) - vec2(uTime * .2, 0)) * .4;
    vec3 surface = mix(uDeep, uTop, near * .75) * (.92 + .2 * streak);
    surface = mix(surface, uFoam, smoothstep(.66, .72, streak) * .42);
    surface = mix(surface, uFoam, exp(-out_ * .32) * (.35 + .3 * sin(place.x * .05 + uTime * .5)));
    float cover = smoothstep(0., 30., out_);
    color = vec4(surface, 1) * cover;
    return;
  }

  // Below. Light bends where a ripple passes, so lean the page before asking what lights it.
  vec2 seen = vPage + ring.xy * 26.;
  float sunk = seen.y - uLine;
  vec3 water = mix(uTop, uMid, smoothstep(0., 520., sunk));
  water = mix(water, uLow, smoothstep(380., 1700., sunk));

  // Shafts fan out from the sun and lose themselves on the way down.
  float fan = (seen.x - uSunAt) / (sunk + 620.);
  float shafts = noise(vec2(fan * 7. + uTime * .035, uTime * .05)) * noise(vec2(fan * 17. - uTime * .05, 3.));
  shafts = smoothstep(.2, .72, shafts) * exp(-max(sunk, 0.) / 620.) * exp(-fan * fan * 1.1);

  float reach = .2 + .8 * exp(-max(sunk, 0.) / 210.);
  float caught = net(seen / 118., uTime) * reach;

  water += uLight * uGlare * (shafts * .4 + caught * .17);
  water += uLight * uGlare * (max(ring.z, 0.) * .22 + max(-ring.x - ring.y, 0.) * .1);

  // Specks drifting past at two distances.
  for (int i = 0; i < 2; i++) {
    float size = i == 0 ? 92. : 57.;
    vec2 grid = (seen + vec2(uTime * (i == 0 ? 5. : 3.), -uTime * (i == 0 ? 3.5 : 2.))) / size;
    vec2 cell = floor(grid);
    vec2 spot = .2 + .6 * vec2(hash(cell + 3.), hash(cell + 11.));
    float radius = (i == 0 ? 1.7 : 1.1) * (.5 + hash(cell + 5.)) / size;
    float speck = smoothstep(radius, radius * .3, length(fract(grid) - spot));
    water += uLight * uGlare * speck * step(.6, hash(cell + 23.)) * .38;
  }

  // The bed: soft dunes at the foot of the page, where the net of light lands in focus.
  float dune = uPage.y + 16. * sin(x * .0052 + 1.1) + 9. * sin(x * .0137) + 4. * sin(x * .031 + 2.);
  float bed = vPage.y - dune;
  if (bed > -60.) {
    float back = vPage.y - dune + 34. + 12. * sin(x * .0071 + 3.);
    water = mix(water, mix(water, uBed, .45), smoothstep(-1., 1.5, back));
    vec3 sand = uBed * (.9 + .12 * noise(vec2(x * .02, bed * .14)) + .06 * noise(vPage * .6));
    sand += uLight * uGlare * net(vec2(seen.x, bed * 2.4) / 104., uTime) * .3;
    water = mix(water, sand, smoothstep(-1., 1.5, bed));
  }

  // The skin of the water, seen from just beneath it.
  float skin = exp(-depth / 13.) * (.6 + .4 * noise(vec2(x * .02 - uTime * .3, uTime * .2)));
  water = mix(water, uFoam, clamp(skin * .42 + smoothstep(2.6, .8, depth) * .75, 0., 1.));

  water += (hash(vPage + fract(uTime)) - .5) / 200.; // breaks up banding in slow gradients
  color = vec4(water, 1);
}`;
