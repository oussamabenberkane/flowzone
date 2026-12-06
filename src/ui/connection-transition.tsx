"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Button } from "./primitives";

type Props = ComponentProps<typeof Button> & {
  provider: string;
  connect: () => void | Promise<void>;
};

export function ConnectionButton({ provider, connect, children, ...props }: Props) {
  const [phase, setPhase] = useState<"idle" | "opening" | "error">("idle");
  const locked = useRef(false);
  useEffect(() => {
    function reset(event: PageTransitionEvent) {
      if (event.persisted) {
        locked.current = false;
        setPhase("idle");
      }
    }
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function begin() {
    if (locked.current) return;
    locked.current = true;
    setPhase("opening");
    try {
      await connect();
    } catch {
      locked.current = false;
      setPhase("error");
    }
  }

  return (
    <div className="fz-connect">
      <Button {...props} aria-disabled={phase === "opening"} onClick={begin}>
        {children}
      </Button>
      <div role="status">
        {phase === "opening" && <p>Opening {provider}…</p>}
        {phase === "error" && <p>Couldn’t open {provider}. Please try again.</p>}
      </div>
    </div>
  );
}
