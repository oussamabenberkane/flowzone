"use client";

/**
 * The one tooltip. Anything with `data-tip="…"` gets it on hover and on keyboard focus, so a
 * control never needs its own. A `HelpTip` is the small question mark that holds an explanation
 * which would otherwise sit on the page as text; it also opens on tap, where nothing can hover.
 *
 * The bubble is a manual popover, so it is drawn above open dialogs too.
 */
import { useEffect, useRef, useState } from "react";

const OPEN_AFTER = 220;
const CLOSE_AFTER = 120;
const GAP = 10;
const EDGE = 8;

export function TooltipLayer() {
  const bubble = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const anchor = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const tip = bubble.current;
    if (!tip || typeof tip.showPopover !== "function") return;
    let timer = 0;

    function hide() {
      window.clearTimeout(timer);
      anchor.current = null;
      if (tip?.matches(":popover-open")) tip.hidePopover();
    }
    function show(target: HTMLElement) {
      window.clearTimeout(timer);
      if (!tip || !target.isConnected || !target.dataset.tip) return;
      anchor.current = target;
      setText(target.dataset.tip);
      // Measured after React has put the new words in.
      requestAnimationFrame(() => {
        if (anchor.current !== target) return;
        if (tip.matches(":popover-open")) tip.hidePopover();
        tip.showPopover();
        const from = target.getBoundingClientRect();
        const size = tip.getBoundingClientRect();
        const above = from.top - size.height - GAP >= EDGE;
        const middle = from.left + from.width / 2;
        const left = Math.min(
          Math.max(EDGE, middle - size.width / 2),
          document.documentElement.clientWidth - size.width - EDGE,
        );
        tip.dataset.side = above ? "above" : "below";
        tip.style.left = `${left}px`;
        tip.style.top = `${above ? from.top - size.height - GAP : from.bottom + GAP}px`;
        tip.style.setProperty("--tail", `${middle - left}px`);
      });
    }
    const later = (action: () => void, wait: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(action, wait);
    };
    const tipped = (node: EventTarget | null) =>
      node instanceof Element ? node.closest<HTMLElement>("[data-tip]") : null;

    function onOver(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      const target = tipped(event.target);
      // Resting on the bubble keeps it open, so its words can be read at any size.
      if (event.target instanceof Node && tip?.contains(event.target)) window.clearTimeout(timer);
      else if (target) {
        if (target === anchor.current) window.clearTimeout(timer);
        else later(() => show(target), OPEN_AFTER);
      } else if (anchor.current) later(hide, CLOSE_AFTER);
      else window.clearTimeout(timer);
    }
    function onFocus(event: FocusEvent) {
      const target = tipped(event.target);
      if (target?.matches(":focus-visible")) show(target);
      else if (anchor.current) hide();
    }
    function onBlur(event: FocusEvent) {
      // Focus left the page altogether, so no other element will report it.
      if (!event.relatedTarget && anchor.current === event.target) hide();
    }
    function onClick(event: MouseEvent) {
      const target = tipped(event.target);
      if (target?.hasAttribute("data-tip-tap")) show(target);
      else hide();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") hide();
    }
    document.addEventListener("pointerover", onOver);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, { passive: true, capture: true });
    return () => {
      hide();
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, { capture: true });
    };
  }, []);

  // Hidden from assistive technology: every control already says the same in its own label.
  return (
    <div ref={bubble} className="fz-tip" popover="manual" aria-hidden="true">
      {text}
    </div>
  );
}

/** An explanation that waits behind a question mark. `about` names what it explains. */
export function HelpTip({ about, children }: { about: string; children: string }) {
  return (
    <button
      type="button"
      className="fz-help"
      aria-label={`${about}: ${children}`}
      data-tip={children}
      data-tip-tap=""
    >
      <span aria-hidden="true">?</span>
    </button>
  );
}
