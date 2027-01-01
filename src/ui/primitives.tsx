"use client";

/*
 * The shared building blocks of the River design system: buttons, fields, choices, sheets,
 * empty states and notices. Every one is a native element underneath (button, input, dialog),
 * so keyboard, screen readers and text scaling come for free. Styles are in globals.css.
 */
import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { IconClose } from "./icons";
import { SheetScene } from "./sheet-scene";
import { HelpTip } from "./tooltip";
import { WaterLoader } from "./water-loader";

/* ----- Buttons ----- */

type ButtonVariant = "primary" | "quiet" | "line" | "soft";

export function Button({
  variant = "primary",
  small = false,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; small?: boolean }) {
  const variantClass = variant === "primary" ? "" : ` fz-button--${variant}`;
  const sizeClass = small ? " fz-button--small" : "";
  return (
    <button
      type={type}
      className={`fz-button${variantClass}${sizeClass}${className ? ` ${className}` : ""}`}
      {...props}
    />
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      className={`fz-icon-button${className ? ` ${className}` : ""}`}
      aria-label={label}
      data-tip={label}
      {...props}
    >
      {children}
    </button>
  );
}

/* ----- Fields ----- */

/** Every `hint` waits behind a question mark beside the label. Screen readers hear it as before. */
interface FieldFrame {
  label: string;
  hint?: string;
  id: string;
}

function useFieldFrame(label: string, hint: string | undefined, id?: string): FieldFrame {
  const generated = useId();
  return { label, hint, id: id ?? generated };
}

function Hint({ frame }: { frame: FieldFrame }) {
  if (!frame.hint) return null;
  return (
    <>
      <HelpTip about={frame.label}>{frame.hint}</HelpTip>
      <span id={`${frame.id}-hint`} hidden>
        {frame.hint}
      </span>
    </>
  );
}

function FieldShell({ frame, children }: { frame: FieldFrame; children: ReactNode }) {
  return (
    <div className="fz-field">
      <span className="fz-label">
        <label htmlFor={frame.id}>{frame.label}</label>
        <Hint frame={frame} />
      </span>
      {children}
    </div>
  );
}

export function TextField({
  label,
  hint,
  id,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const frame = useFieldFrame(label, hint, id);
  return (
    <FieldShell frame={frame}>
      <input
        id={frame.id}
        className={`fz-input${className ? ` ${className}` : ""}`}
        aria-describedby={hint ? `${frame.id}-hint` : undefined}
        {...props}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  hint,
  id,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const frame = useFieldFrame(label, hint, id);
  return (
    <FieldShell frame={frame}>
      <textarea
        id={frame.id}
        className={`fz-input${className ? ` ${className}` : ""}`}
        aria-describedby={hint ? `${frame.id}-hint` : undefined}
        {...props}
      />
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  id,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string }) {
  const frame = useFieldFrame(label, hint, id);
  return (
    <FieldShell frame={frame}>
      <select
        id={frame.id}
        className="fz-input"
        aria-describedby={hint ? `${frame.id}-hint` : undefined}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}

/* ----- Choices: native radio buttons styled as pills ----- */

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  /** A small picture beside the words. */
  picture?: ReactNode;
}

export function ChoiceGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  testId,
  hint,
}: {
  legend: string;
  hint?: string;
  name: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  testId?: string;
}) {
  return (
    <fieldset className="fz-choices" data-testid={testId}>
      <legend>
        <span className="fz-label">
          {legend}
          {hint ? <HelpTip about={legend}>{hint}</HelpTip> : null}
        </span>
      </legend>
      {options.map((option) => (
        <label className="fz-choice" key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>
            {option.picture ? <span className="fz-choice-picture">{option.picture}</span> : null}
            {option.label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function ToggleField({
  label,
  note,
  checked,
  onChange,
  hint,
  disabled,
  testId,
}: {
  label: string;
  /** One short line that has to be read before switching, such as what gets shared. */
  note?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
  disabled?: boolean;
  testId?: string;
}) {
  const frame = useFieldFrame(label, hint);
  const described = [note ? `${frame.id}-note` : null, hint ? `${frame.id}-hint` : null];
  return (
    <div className="fz-toggle" data-testid={testId}>
      <span>
        <span className="fz-label">
          <label htmlFor={frame.id}>{label}</label>
          <Hint frame={frame} />
        </span>
        {note ? (
          <span className="fz-hint" id={`${frame.id}-note`}>
            {note}
          </span>
        ) : null}
      </span>
      <input
        id={frame.id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-describedby={described.filter(Boolean).join(" ") || undefined}
        onChange={(event) => onChange(event.target.checked)}
      />
    </div>
  );
}

/* ----- Sheet: a native dialog. A card with a strip of river on top, for every modal ----- */

export function Sheet({
  open,
  onClose,
  title,
  children,
  testId,
  fill = false,
  hideTitle = false,
  figure,
  startTyping = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  testId?: string;
  /** Use the sheet's full height, for content that scrolls inside itself. */
  fill?: boolean;
  /** For content that shows its own name. Screen readers still hear the title. */
  hideTitle?: boolean;
  /** What stands in the strip of river instead of the boat. */
  figure?: ReactNode;
  /** Off where a field is not the first thing to do, so a phone keeps its keyboard away. */
  startTyping?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      if (!startTyping) return;
      // Put the cursor in the first field of the sheet, so typing starts at once. Fields that
      // mount before the dialog opens cannot take focus on their own.
      const field = dialog.querySelector<HTMLElement>(
        ".fz-sheet-body input:not([type='hidden']):not([disabled]), .fz-sheet-body textarea:not([disabled]), .fz-sheet-body select:not([disabled])",
      );
      field?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, startTyping]);

  // Escape, and any close the browser performs, reports back to the owner of the sheet.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const handleClose = () => {
      if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true });
      onClose();
    };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className={fill ? "fz-sheet fz-sheet--fill" : "fz-sheet"}
      aria-labelledby={titleId}
      data-testid={testId}
      onClick={(event) => {
        // A tap on the dimmed area (outside the content box) closes the sheet.
        if (event.target === ref.current) ref.current?.close();
      }}
    >
      <SheetScene figure={figure} />
      <button
        type="button"
        className="fz-sheet-close"
        aria-label="Close"
        onClick={() => ref.current?.close()}
      >
        <IconClose width={20} height={20} />
      </button>
      <h2 id={titleId} className={hideTitle ? "fz-visually-hidden" : undefined}>
        {title}
      </h2>
      {open ? <div className="fz-sheet-body">{children}</div> : null}
    </dialog>
  );
}

/* ----- Screen furniture ----- */

export function ScreenTitle({
  title,
  detail,
  actions,
  help,
}: {
  title: string;
  detail?: ReactNode;
  actions?: ReactNode;
  /** What this page is for, behind a question mark beside its name. */
  help?: string;
}) {
  return (
    <header className="fz-screen-title">
      <div>
        <span className="fz-label">
          <h1>{title}</h1>
          {help ? <HelpTip about={title}>{help}</HelpTip> : null}
        </span>
        {detail ? <p>{detail}</p> : null}
      </div>
      {actions ? <div className="fz-row">{actions}</div> : null}
    </header>
  );
}

export function EmptyState({
  title,
  children,
  action,
  picture,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  picture?: ReactNode;
}) {
  return (
    <div className="fz-empty">
      {picture ? <div className="fz-empty-picture">{picture}</div> : null}
      <h2>{title}</h2>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}

export function Notice({
  children,
  tone = "neutral",
  role,
}: {
  children: ReactNode;
  tone?: "neutral" | "problem";
  role?: "status" | "alert";
}) {
  return (
    <p
      className="fz-notice"
      role={role}
      style={tone === "problem" ? { background: "var(--river-wash)" } : undefined}
    >
      {children}
    </p>
  );
}

export function LoadingLine({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="fz-loading" role="status" aria-live="polite">
      <WaterLoader />
      <span>{label}</span>
    </div>
  );
}

/* ----- Tiles: a big, tappable answer inside a card ----- */

export function Tile({
  icon,
  label,
  detail,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ReactNode;
  label: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <button type="button" className={`fz-tile${className ? ` ${className}` : ""}`} {...props}>
      {icon ? <span className="fz-tile-icon">{icon}</span> : null}
      <span className="fz-tile-text">
        <span>{label}</span>
        {detail ? <small>{detail}</small> : null}
      </span>
    </button>
  );
}
