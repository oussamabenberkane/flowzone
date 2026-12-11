"use client";
let owner: string | null = null;
let epoch = 0;
let previousOwner: string | null = null;
export function dataOwner() {
  return { owner, epoch };
}
export function lastDataOwner() {
  return owner ?? previousOwner;
}
export function changeDataOwner(next: string | null) {
  if (owner !== next) {
    previousOwner = owner ?? previousOwner;
    owner = next;
    epoch += 1;
  }
}
