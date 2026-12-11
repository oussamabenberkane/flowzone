import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
function tokens(selector: string) {
  const block = css.slice(css.indexOf(selector) + selector.length).split("}")[0];
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[\da-f]{6})/gi)].map((match) => [match[1], match[2]]),
  );
}
function luminance(hex: string) {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
const textPairs = [
  ["ink", "paper"],
  ["ink", "surface"],
  ["ink-soft", "surface"],
  ["ink-soft", "eddy"],
  ["river", "paper"],
  ["river-contrast", "river"],
  ["river", "river-wash"],
  ["pebble", "surface"],
  ["moss", "surface"],
];
for (const [name, selector] of [
  ["Dim day", ":root {"],
  ["Night (default)", ':root[data-theme="dark"] {'],
]) {
  test(`${name} semantic text, focus and control boundaries meet contrast targets`, () => {
    const palette = tokens(selector);
    for (const [foreground, background] of [
      ...textPairs,
      ["focus", "surface"],
      ["control-line", "surface"],
    ]) {
      assert.ok(palette[foreground] && palette[background], `Missing ${foreground}/${background}`);
      const values = [luminance(palette[foreground]), luminance(palette[background])].sort(
        (a, b) => b - a,
      );
      const ratio = (values[0] + 0.05) / (values[1] + 0.05);
      const minimum = foreground === "focus" || foreground === "control-line" ? 3 : 4.5;
      assert.ok(
        ratio >= minimum,
        `${name} ${foreground}/${background}: ${ratio.toFixed(2)} < ${minimum}`,
      );
      console.log(`${name}: ${foreground}/${background} ${ratio.toFixed(2)}:1`);
    }
    assert.ok(luminance(palette.paper) < 0.05, "User requires a dim page background");
  });
}
