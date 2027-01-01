import assert from "node:assert/strict";
import { test } from "node:test";
import { berths, boatBerth, COURSES, labelSpots, pointAt } from "./course";

test("every berth is inside the scene, in order, with room to tap on a small phone", () => {
  for (const [name, course] of Object.entries(COURSES)) {
    const places = berths(10).map((t) => pointAt(course, t));
    // The scene is 288 CSS pixels wide on a 320 pixel phone, and at least 640 when wide.
    const pixels = (name === "tall" ? 288 : 640) / course.width;
    places.forEach((place, index) => {
      assert(place.x > 0 && place.x < course.width, `${name} ${index} x`);
      assert(place.y > course.horizon && place.y < course.height, `${name} ${index} y`);
      for (const other of places.slice(index + 1)) {
        const apart = Math.hypot(place.x - other.x, place.y - other.y) * pixels;
        assert(apart >= 24, `${name} ${index} is ${apart}px from another`);
      }
    });
  }
});

test("the boat waits before the next open task and rests beyond the last", () => {
  const places = berths(3);
  assert(boatBerth([false, false, false]) < places[0]);
  const second = boatBerth([true, false, false]);
  assert(second > places[0] && second < places[1]);
  // Finishing out of order keeps the boat at the first open task.
  assert.equal(boatBerth([false, true, false]), boatBerth([false, false, false]));
  assert(boatBerth([true, true, true]) > places[2]);
  assert(boatBerth(Array.from({ length: 10 }, () => true)) < 1);
});

test("titles never cover a leaf or each other, and the first in line is always shown", () => {
  for (const [name, course] of Object.entries(COURSES)) {
    const width = name === "tall" ? 375 : 1030;
    const scale = width / course.width;
    for (let count = 1; count <= 10; count++) {
      const places = berths(count).map((t) => {
        const place = pointAt(course, t);
        return { x: place.x * scale, y: place.y * scale };
      });
      const label = name === "tall" ? 130 : 170;
      const spots = labelSpots(
        places,
        places.map(() => label),
        { width, height: course.height * scale, leaf: 52, line: 28 },
      );
      assert(spots[0], `${name} ${count}: the first title shows`);
      if (name === "wide" && count <= 5) assert(spots.every(Boolean), `${name} ${count}: all show`);
      if (name === "tall" && count <= 5) assert(spots.every(Boolean), `${name} ${count}: all show`);
      const shown = spots.filter(Boolean).length;
      assert(shown >= Math.min(count, 7), `${name} ${count}: only ${shown} titles show`);
    }
  }
});

test("a title keeps off the scenery when it has somewhere else to go", () => {
  const frame = { width: 800, height: 400, leaf: 50, line: 28 };
  const lily = { left: 330, right: 380, top: 180, bottom: 220 };
  const [spot] = labelSpots([{ x: 300, y: 200 }], [120], frame, [0], [lily]);
  assert.equal(spot?.side, "left");
  // With scenery everywhere the title still shows.
  const all = { left: 0, right: 800, top: 0, bottom: 400 };
  const [anyway] = labelSpots([{ x: 300, y: 200 }], [120], frame, [0], [all]);
  assert.equal(anyway?.width, 120);
});

test("a title stays below the hint and may use the land beside a narrow river", () => {
  const frame = { width: 200, height: 300, leaf: 40, line: 28 };
  // Too close to both sides for a whole title, so it would go above its leaf.
  const leaf = [{ x: 100, y: 60 }];
  const below = [{ left: 0, right: 200, top: 75, bottom: 300 }];
  assert.equal(labelSpots(leaf, [120], frame, [0], below)[0]?.side, "above");
  const [lower] = labelSpots(leaf, [120], { ...frame, top: 40 }, [0], below);
  assert.notEqual(lower?.side, "above");
  const [beside] = labelSpots(leaf, [120], { ...frame, top: 40, spill: 60 }, [0], below);
  assert.deepEqual(beside, { side: "right", width: 120, shift: 0 });
});
