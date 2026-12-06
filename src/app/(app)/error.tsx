"use client";

import { Button, Notice } from "@/ui/primitives";

/** Keeps an unexpected screen failure inside FlowZone's calm recovery UI. */
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="fz-main" id="main" tabIndex={-1}>
      <section className="fz-stack" aria-labelledby="recovery-title">
        <h1 id="recovery-title">This page is taking a pause</h1>
        <Notice role="alert">
          Your saved information is still yours. Try again when the connection is ready.
        </Notice>
        <div>
          <Button variant="line" onClick={retry}>
            Try again
          </Button>
        </div>
      </section>
    </main>
  );
}
