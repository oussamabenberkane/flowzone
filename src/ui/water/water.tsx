"use client";

/**
 * The water behind every page. Decoration only, and never in the way: it takes no clicks, it is
 * hidden from assistive technology, and until (or unless) WebGL starts, the page keeps the plain
 * water gradient from globals.css.
 */
import { useEffect, useRef } from "react";

export function Water() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let stop: (() => void) | null = null;
    let active = true;
    import("./renderer")
      .then(({ startWater }) => {
        if (active && canvasRef.current) stop = startWater(canvasRef.current);
      })
      .catch((error: unknown) => console.warn("Showing plain water.", error));
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  return (
    <div className="fz-water" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
