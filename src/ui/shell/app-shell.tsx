"use client";

/**
 * The app shell: the top bar with the always-available Add button, navigation (a bottom
 * bar on phones, a side rail on wide screens), the offline and sync line, and the persistent
 * global-assistant area. Every signed-in screen lives inside it.
 */
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { getSettings, updateSettings } from "@/ui/api/resources";
import { invalidate } from "@/ui/data/query";
import { authClient } from "@/ui/auth-client";
import {
  confirmCaptureOwner,
  discardCapture,
  flushCaptures,
  setCaptureOwner,
  startCaptureSync,
  useCaptureQueue,
} from "@/ui/offline/capture-queue";
import { useOnline } from "@/ui/offline/connection";
import { ExtensionSlot } from "@/ui/extensions/slots";
import {
  IconInbox,
  IconJournal,
  IconPlus,
  IconProjects,
  IconQuit,
  IconSettings,
  IconToday,
} from "@/ui/icons";
import { Button } from "@/ui/primitives";
import { SignOutButton } from "@/ui/sign-out-button";
import { ToastProvider } from "@/ui/toast";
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
  /** The person the server rendered this page for, from the session it checked. */
  userId: string;
  children: ReactNode;
  search?: SearchAdapter;
  onboarding?: ReactNode;
}

/**
 * Six places. A phone has room for five, so there Projects opens from the top of Inbox instead,
 * and Inbox stays marked while someone is in a project.
 */
const NAV: { href: string; label: string; Icon: typeof IconToday; railOnly?: boolean }[] = [
  { href: "/today", label: "Today", Icon: IconToday },
  { href: "/inbox", label: "Inbox", Icon: IconInbox },
  { href: "/projects", label: "Projects", Icon: IconProjects, railOnly: true },
  { href: "/journal", label: "Journal", Icon: IconJournal },
  { href: "/quit", label: "Quit", Icon: IconQuit },
  { href: "/settings", label: "Settings", Icon: IconSettings },
];

export function AppShell({ children, userId, search, onboarding }: AppShellProps) {
  return (
    <ToastProvider>
      <ShellFrame userId={userId} search={search} onboarding={onboarding}>
        {children}
      </ShellFrame>
    </ToastProvider>
  );
}

function ShellFrame({ children, userId, search, onboarding }: AppShellProps) {
  const pathname = usePathname();
  useCaptureOwnerAndSync(userId);
  useFirstRunSetup();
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
            className={`fz-main${pathname === "/today" || pathname.startsWith("/focus/") ? " fz-main--today" : ""}${["/inbox", "/projects", "/journal", "/quit"].includes(pathname) ? " fz-main--overview" : ""}${pathname === "/settings" ? " fz-main--settings" : ""}`}
            tabIndex={-1}
          >
            {children}
          </main>
        </div>
      </div>
      <ProgressMoments onToday={pathname === "/today"} />
      {onboarding === undefined ? <FirstRunChoices /> : onboarding}
    </QuickAddProvider>
  );
}

/**
 * Tells the data layer and the offline queue who is signed in, and keeps syncing while the shell
 * is open.
 *
 * The person is named in a layout effect, which runs before any screen's loading effect, so even
 * the first requests carry the owner and the server refuses them if the session is someone
 * else's. The session check that follows clears everything when it names a different person. A
 * check that fails (offline, a server error) says nothing about who is signed in, so it changes
 * nothing.
 */
function useCaptureOwnerAndSync(userId: string) {
  useLayoutEffect(() => setCaptureOwner(userId), [userId]);
  useEffect(() => {
    let active = true;
    const stop = startCaptureSync();
    authClient
      .getSession()
      .then(({ data, error }) => {
        if (active && !error) confirmCaptureOwner(data?.user?.id ?? null);
      })
      .catch(() => undefined);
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
      </div>
      <Button small onClick={() => quickAdd.open()} data-testid="quick-add-button">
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
        {NAV.map(({ href, label, Icon, railOnly }) => (
          <li key={href} data-rail-only={railOnly}>
            <Link
              href={href}
              aria-current={isActive(pathname, href) ? "page" : undefined}
              data-within={href === "/inbox" && isActive(pathname, "/projects") ? "" : undefined}
              data-testid={`nav-${label.toLowerCase()}`}
            >
              <Icon aria-hidden="true" />
              {label}
            </Link>
          </li>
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
