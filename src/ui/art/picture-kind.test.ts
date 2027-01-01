import assert from "node:assert/strict";
import { test } from "node:test";
import { pictureKind } from "./picture-kind";

test("a title finds its picture", () => {
  const expected = {
    "Call Sam": "phone",
    "Call the vet": "phone",
    "Buy oat milk": "basket",
    "Pay the electricity bill": "coin",
    "Look into a dentist appointment": "heart",
    "Reply to Sam about the budget": "mail",
    "Water the plants": "plant",
    "Fix the bathroom tap": "tools",
    "Sort the winter clothes": "broom",
    "Take vitamins": "heart",
    "Plan the weekend trip": "calendar",
    "Team check-in": "people",
    "Read two chapters": "book",
    "Draft the project brief": "pen",
  };
  for (const [title, kind] of Object.entries(expected))
    assert.equal(pictureKind(title), kind, title);
});

test("words inside other words do not count, and the rest is a leaf", () => {
  for (const title of ["Recall the thing", "Scarf", "Thing", "", "早く"])
    assert.equal(pictureKind(title), "leaf", title);
});
