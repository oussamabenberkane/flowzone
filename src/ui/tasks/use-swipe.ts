"use client";

/**
 * Sideways swipes on a row, for fingers only. The row follows the finger, and letting go past the
 * line does it. Scrolling keeps working: the browser takes over as soon as the move is vertical.
 * Every swipe has a button that does the same, so nobody has to find this.
 */
import { useRef, useState, type MouseEvent, type PointerEvent } from "react";

/** How far to pull before letting go counts. */
export const SWIPE_PX = 84;
const START_PX = 10;
const MAX_PX = 128;

export function useSwipe({ right, left }: { right?: () => void; left?: () => void }) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; swiping: boolean } | null>(null);
  const moved = useRef(false);

  function end(event: PointerEvent, act: boolean) {
    const swiping = start.current?.swiping;
    const distance = start.current ? event.clientX - start.current.x : 0;
    start.current = null;
    setDx(0);
    if (!swiping || !act) return;
    if (distance >= SWIPE_PX) right?.();
    if (distance <= -SWIPE_PX) left?.();
  }

  return {
    dx,
    bind: {
      onPointerDown(event: PointerEvent) {
        moved.current = false;
        if (event.pointerType === "mouse" || !event.isPrimary || (!right && !left)) return;
        start.current = { x: event.clientX, y: event.clientY, swiping: false };
      },
      onPointerMove(event: PointerEvent) {
        const from = start.current;
        if (!from) return;
        const x = event.clientX - from.x;
        if (!from.swiping) {
          const y = Math.abs(event.clientY - from.y);
          if (Math.abs(x) < START_PX && y < START_PX) return;
          if (Math.abs(x) < y * 1.5) {
            start.current = null;
            return;
          }
          from.swiping = true;
          moved.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        setDx(Math.max(left ? -MAX_PX : 0, Math.min(right ? MAX_PX : 0, x)));
      },
      onPointerUp: (event: PointerEvent) => end(event, true),
      onPointerCancel: (event: PointerEvent) => end(event, false),
      /** The tap that ends a swipe is not a tap on what is under it. */
      onClickCapture(event: MouseEvent) {
        if (!moved.current) return;
        moved.current = false;
        event.preventDefault();
        event.stopPropagation();
      },
    },
  };
}
