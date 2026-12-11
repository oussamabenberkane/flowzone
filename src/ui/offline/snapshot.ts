"use client";

/**
 * The last Today the person saw, kept on this device so Today still shows when the connection
 * is gone. It is read-only in the interface: changes need a connection, and the screen says so.
 */
import type { FreshLookView, TodayView } from "@/shared/views";
import { deleteOne, getOne, putOne, SNAPSHOTS } from "./db";
import { dataOwner, lastDataOwner } from "@/ui/data/owner";

/** Removes the saved Today (used when signing out). */
export async function clearTodaySnapshots(): Promise<void> {
  try {
    const owner = lastDataOwner();
    if (owner) await deleteOne(SNAPSHOTS, `today:${owner}`);
    await deleteOne(SNAPSHOTS, "today"); // Remove the unscoped legacy record; never display it.
  } catch {
    // Nothing to clear if storage is blocked.
  }
}

export interface TodaySnapshot {
  key: string;
  owner: string;
  savedAt: string;
  today: TodayView;
  freshLook: FreshLookView;
}

export async function saveTodaySnapshot(today: TodayView, freshLook: FreshLookView): Promise<void> {
  const { owner } = dataOwner();
  if (!owner) return;
  try {
    const snapshot: TodaySnapshot = {
      key: `today:${owner}`,
      owner,
      savedAt: new Date().toISOString(),
      today,
      freshLook,
    };
    await putOne(SNAPSHOTS, snapshot);
  } catch {
    // Storage is blocked. Today still works online; it just cannot be shown offline.
  }
}

export async function loadTodaySnapshot(): Promise<TodaySnapshot | undefined> {
  const identity = dataOwner();
  if (!identity.owner) return undefined;
  try {
    const saved = await getOne<TodaySnapshot>(SNAPSHOTS, `today:${identity.owner}`);
    return identity.epoch === dataOwner().epoch && saved?.owner === identity.owner
      ? saved
      : undefined;
  } catch {
    return undefined;
  }
}
