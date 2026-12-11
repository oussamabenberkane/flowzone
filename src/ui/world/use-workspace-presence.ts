"use client";
import { useEffect } from "react";
import { setWorkspacePresence } from "@/ui/api/workspace";

/** Content-free suppression lease. 05/07 can use the writing mode at their client boundary.
 * Serial updates and shared holders prevent an old focus cleanup clearing a new writing lease.
 */
const holders = new Map<symbol, "focus" | "writing">();
let pending: Promise<unknown> = Promise.resolve();
function publish() {
  const modes = Array.from(holders.values());
  const presence = { focusing: modes.includes("focus"), writing: modes.includes("writing") };
  pending = pending
    .catch(() => {})
    .then(() => setWorkspacePresence(presence))
    .catch(() => {});
}
export function useWorkspacePresence(mode: "focus" | "writing") {
  useEffect(() => {
    const id = Symbol();
    holders.set(id, mode);
    publish();
    const lease = window.setInterval(publish, 30_000);
    return () => {
      clearInterval(lease);
      holders.delete(id);
      publish();
    };
  }, [mode]);
}
