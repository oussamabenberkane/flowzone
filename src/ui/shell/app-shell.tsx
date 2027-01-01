"use client";

/**
 * The app shell: the top bar (search, assistant, settings), navigation (a bottom bar on phones with
 * Add in the middle, a side rail on wide screens), the offline and sync line, and the card a task
 * opens in. Every signed-in screen lives inside it.
 */
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, type ReactNode } from "react";
import { getSettings, updateSettings } from "@/ui/api/resources";
import { invalidate } from "@/ui/data/query";
import { authClient } from "@/ui/auth-client";
import {
  discardCapture,
  flushCaptures,
  setCaptureOwner,
  startCaptureSync,
  useCaptureQueue,
} from "@/ui/offline/capture-queue";
import { useOnline } from "@/ui/offline/connection";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { IconGear, IconJournal, IconPlus, IconQuit, IconTasks, IconToday } from "@/ui/icons";
import { Button } from "@/ui/primitives";
import { SignOutButton } from "@/ui/sign-out-button";
import { ToastProvider } from "@/ui/toast";
import { TaskCardProvider } from "@/ui/tasks/task-card";
import { TODAY_KEY, useToday } from "@/ui/today/today-data";
import { FirstRunChoices } from "@/ui/ai/first-run";
import { GlobalAssistant } from "@/ui/ai/assistant";
import { useAi } from "@/ui/ai/use-ai";
import { QuickAddProvider, useQuickAdd } from "./quick-add";
import { useBarColor } from "@/ui/a11y/bar-color";
import { WorkspaceTools } from "./workspace-tools";
import type { SearchAdapter } from "@/ui/workspace/contracts";
import { LevelMeter } from "@/ui/progress/level-meter";
import { ProgressMoments } from "@/ui/progress/moments";
import { useLight } from "@/ui/world/use-world-light";

interface AppShellProps {
  children: ReactNode;
  search?: SearchAdapter;
  onboarding?: ReactNode;
}

/** Four places. Settings is behind the gear in the top bar. */
const NAV: { href: string; label: string; Icon: typeof IconToday }[] = [
  { href: "/today", label: "Today", Icon: IconToday },
  { href: "/tasks", label: "Tasks", Icon: IconTasks },
  { href: "/journal", label: "Journal", Icon: IconJournal },
  { href: "/quit", label: "Quit", Icon: IconQuit },
];

export function AppShell({ children, search, onboarding }: AppShellProps) {
  return (
    <ToastProvider>
      <ShellFrame search={search} onboarding={onboarding}>
        {children}
      </ShellFrame>
    </ToastProvider>
  );
}

function ShellFrame({ children, search, onboarding }: AppShellProps) {
  const pathname = usePathname();
  useFirstRunSetup();
  useCaptureOwnerAndSync();
  useBarColor();

  // The date comes from the server's Today, shared with the Today screen (one request, one cache).
  const today = useToday();
  const light = useLight();
  // The water is behind every page, so its light belongs to the document.
  useEffect(() => {
    document.documentElement.dataset.light = light;
    return () => {
      delete document.documentElement.dataset.light;
    };
  }, [light]);

  return (
    <QuickAddProvider today={today}>
      <TaskCardProvider>
        <a className="fz-skip" href="#main">
          Skip to content
        </a>
        <div className="fz-shell">
          <Navigation />
          <div style={{ minWidth: 0 }}>
            <Topbar search={search} />
            <SyncLine />
            <main
              id="main"
              className={`fz-main${pathname === "/today" || pathname.startsWith("/focus/") ? " fz-main--today" : ""}${["/tasks", "/journal", "/quit"].includes(pathname) ? " fz-main--overview" : ""}${pathname === "/settings" ? " fz-main--settings" : ""}`}
              tabIndex={-1}
            >
              {children}
            </main>
          </div>
        </div>
        <ProgressMoments onToday={pathname === "/today"} />
        {onboarding === undefined ? <FirstRunChoices /> : onboarding}
      </TaskCardProvider>
    </QuickAddProvider>
  );
}

/** Tells the offline queue who is signed in, and keeps syncing while the shell is open. */
function useCaptureOwnerAndSync() {
  useEffect(() => {
    let active = true;
    const stop = startCaptureSync();
    authClient
      .getSession()
      .then(({ data }) => {
        if (active) setCaptureOwner(data?.user?.id ?? null);
      })
      .catch(() => {
        if (active) setCaptureOwner(null);
      });
    return () => {
      active = false;
      stop();
    };
  }, []);
}

/**
 * Settings are created on first use. This sets the time zone from the device. It does not mark
 * the first run complete: the AI first-run choices (FirstRunChoices) do that once the person has
 * saved or skipped them, so the choices are shown exactly once.
 */
function useFirstRunSetup() {
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const settings = await getSettings();
        if (!active || settings.firstRunCompleted) return;
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (timeZone !== settings.timeZone) await updateSettings({ timeZone });
        await invalidate(TODAY_KEY);
      } catch {
        // Offline or refused: try again on the next visit. Nothing else depends on it.
      }
    })();
    return () => {
      active = false;
    };
  }, []);
}

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Topbar({ search }: { search?: SearchAdapter }) {
  const pathname = usePathname();
  const quickAdd = useQuickAdd();
  const ai = useAi();
  return (
    <div className="fz-topbar">
      <Link href="/today" className="fz-wordmark" aria-label="FlowZone home, Today">
        <Image src="/icon.svg" alt="" width={34} height={34} />
        <span>FlowZone</span>
      </Link>
      <div className="fz-topbar-actions">
        <WorkspaceTools search={search} />
        {/* Only offered once Tasks and chat is on. With AI off the top bar is the plain app. */}
        <ExtensionSlot name="global-assistant">
          {ai.features ? <GlobalAssistant /> : undefined}
        </ExtensionSlot>
        <Link
          href="/settings"
          className="fz-icon-button"
          aria-label="Settings"
          data-tip="Settings"
          aria-current={isActive(pathname, "/settings") ? "page" : undefined}
          data-testid="nav-settings"
        >
          <IconGear aria-hidden="true" />
        </Link>
      </div>
      {/* On a phone Add sits in the middle of the bottom bar, under the thumb. */}
      <Button
        small
        className="fz-wide-only"
        onClick={() => quickAdd.open()}
        data-testid="quick-add-button"
      >
        <IconPlus aria-hidden="true" width={18} height={18} />
        Add
      </Button>
    </div>
  );
}

/**
 * The one navigation. A bottom bar on phones (fixed), a side rail on wide screens (see
 * globals.css). It is rendered once, so there is one set of links for people and for tests.
 */
function Navigation() {
  const pathname = usePathname();
  const quickAdd = useQuickAdd();
  return (
    <nav className="fz-nav" aria-label="Sections">
      <div className="fz-rail-top">
        <Link className="fz-rail-brand" href="/today" aria-label="FlowZone home, Today">
          <Image src="/icon.svg" alt="" width={34} height={34} />
          FlowZone
        </Link>
        <SignOutButton rail />
      </div>
      <ul className="fz-nav-list">
        {NAV.map(({ href, label, Icon }, index) => (
          <Fragment key={href}>
            {index === 2 ? (
              <li className="fz-nav-add">
                <button type="button" onClick={() => quickAdd.open()} data-testid="nav-add">
                  <span>
                    <IconPlus aria-hidden="true" />
                  </span>
                  Add
                </button>
              </li>
            ) : null}
            <li>
              <Link
                href={href}
                aria-current={isActive(pathname, href) ? "page" : undefined}
                data-testid={`nav-${label.toLowerCase()}`}
              >
                <Icon aria-hidden="true" />
                {label}
              </Link>
            </li>
          </Fragment>
        ))}
      </ul>
      <LevelMeter className="fz-rail-meter" />
    </nav>
  );
}

/** A quiet line under the top bar: offline, or captures waiting to be sent. */
function SyncLine() {
  const online = useOnline();
  const queue = useCaptureQueue();
  const count = queue.items.length;
  const refused = queue.items.find((item) => item.problem);

  if (!online && count === 0) {
    return (
      <p className="fz-sync" role="status" data-testid="offline-line">
        You&apos;re offline. What you add waits on this device.
      </p>
    );
  }
  if (count === 0) return null;

  if (refused) {
    return (
      <div
        className="fz-sync"
        role="status"
        data-testid="sync-line"
        style={{ display: "flex", gap: "var(--space-2)", alignItems: "center", flexWrap: "wrap" }}
      >
        <span>
          {count === 1 ? "One saved thing" : `${count} saved things`} couldn&apos;t be sent yet.{" "}
          {refused.problem}
        </span>
        <Button variant="quiet" small onClick={() => void flushCaptures()}>
          Try again
        </Button>
        <Button variant="line" small onClick={() => void discardCapture(refused.clientRequestId)}>
          Discard this one
        </Button>
      </div>
    );
  }

  return (
    <p className="fz-sync" role="status" data-testid="sync-line">
      {queue.syncing
        ? "Sending what you saved on this device…"
        : count === 1
          ? "One thing saved on this device, waiting to be sent."
          : `${count} things saved on this device, waiting to be sent.`}
    </p>
  );
}
