"use client";

import { useState } from "react";
import { SIGN_IN_PATH } from "@/shared/auth";
import { authClient } from "./auth-client";
import { clearDeviceCaptures, useCaptureQueue } from "./offline/capture-queue";
import { clearTodaySnapshots } from "./offline/snapshot";
import { IconLogOut } from "./icons";
import { Button, IconButton, Sheet } from "./primitives";

/**
 * Signs out with one click and leaves nothing of this person on the device: the saved Today, the
 * cached pages and any captures not yet sent. Only when captures are waiting does it ask first,
 * because removing them loses them.
 */
export function SignOutButton({ rail = false }: { rail?: boolean }) {
  const queue = useCaptureQueue();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const waiting = queue.items.length;

  async function signOut() {
    setBusy(true);
    await clearDeviceCaptures().catch(() => undefined);
    await clearTodaySnapshots();
    navigator.serviceWorker?.controller?.postMessage({ type: "FLOWZONE_CLEAR_PAGES" });
    await authClient.signOut().catch(() => undefined);
    // A full navigation, so every server-rendered page forgets the old session.
    window.location.assign(SIGN_IN_PATH);
  }
  const act = () => (waiting > 0 ? setAsking(true) : void signOut());

  return (
    <>
      {rail ? (
        <IconButton label="Log out" disabled={busy} onClick={act} data-testid="sign-out-rail">
          <IconLogOut />
        </IconButton>
      ) : (
        <Button variant="line" disabled={busy} onClick={act} data-testid="sign-out">
          <IconLogOut width={20} height={20} />
          {busy ? "Logging out…" : "Log out"}
        </Button>
      )}
      <Sheet open={asking} onClose={() => setAsking(false)} title="Log out?">
        <p>
          {waiting === 1 ? "One thing" : `${waiting} things`} on this device{" "}
          {waiting === 1 ? "has" : "have"} not been sent yet. Logging out removes{" "}
          {waiting === 1 ? "it" : "them"}.
        </p>
        <div className="fz-sheet-foot">
          <Button onClick={() => setAsking(false)}>Stay</Button>
          <Button
            variant="quiet"
            onClick={() => void signOut()}
            disabled={busy}
            data-testid="sign-out-confirm"
          >
            Log out and remove
          </Button>
        </div>
      </Sheet>
    </>
  );
}
