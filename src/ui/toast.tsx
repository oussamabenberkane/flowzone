"use client";

/**
 * Short messages for things that just happened ("Saved", "Moved to tomorrow"), with an
 * optional action (Undo). They appear in a polite live region, so screen readers announce
 * them without stealing focus. Errors use the same region with `tone: "problem"`.
 *
 * An open card (a modal dialog) makes everything outside it unreachable, so messages move into
 * the card while it is open.
 *
 * On Today a phone shows them at the top, because "Start" stands at the bottom.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
  tone?: "neutral" | "problem";
}

interface ToastItem extends ToastOptions {
  id: number;
  message: string;
}

interface ToastApi {
  show: (message: string, options?: ToastOptions) => void;
}

/** The card that is open on top, if any. */
const openCard = () => [...document.querySelectorAll("dialog:modal")].at(-1) ?? null;

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const [host, setHost] = useState<Element | null>(null);
  const nextId = useRef(1);
  const onToday = usePathname() === "/today";

  // Messages outlive the card they appeared in. "close" does not bubble, so it is caught going down.
  useEffect(() => {
    const follow = () => setHost(openCard());
    document.addEventListener("close", follow, true);
    return () => document.removeEventListener("close", follow, true);
  }, []);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const show = useCallback(
    (message: string, options: ToastOptions = {}) => {
      const id = nextId.current++;
      setHost(openCard());
      // The same words again take the place of the earlier ones, so "Saved." never piles up.
      setItems((current) => [
        ...current.filter((item) => item.message !== message).slice(-2),
        { id, message, ...options },
      ]);
      // Undo stays a little longer, so there is time to read it.
      const lifetime = options.actionLabel ? 8000 : 4500;
      window.setTimeout(() => dismiss(id), lifetime);
    },
    [dismiss],
  );

  const api = useMemo(() => ({ show }), [show]);

  const list = (
    <div
      className="fz-toasts"
      data-place={onToday && !host?.isConnected ? "top" : undefined}
      data-testid="toasts"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="fz-toast"
          role={item.tone === "problem" ? "alert" : "status"}
          aria-live={item.tone === "problem" ? "assertive" : "polite"}
        >
          <span>{item.message}</span>
          {item.actionLabel && item.onAction ? (
            <button
              type="button"
              onClick={() => {
                item.onAction?.();
                dismiss(item.id);
              }}
            >
              {item.actionLabel}
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
  return (
    <ToastContext.Provider value={api}>
      {children}
      {host?.isConnected ? createPortal(list, host) : list}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must be used inside ToastProvider");
  return api;
}
