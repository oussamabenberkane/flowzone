import assert from "node:assert/strict";
import { test } from "node:test";
import { berths, boatBerth, COURSES, pointAt } from "./course";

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
