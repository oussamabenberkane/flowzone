"use client";

/**
 * The app shell: the top bar with the always-available Capture button, navigation (a bottom
 * bar on phones, a side rail on wide screens), the offline and sync line, and the persistent
 * global-assistant area. Every signed-in screen lives inside it.
 */
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { getSettings, updateSettings } from "@/ui/api/resources";
import { invalidate, useQuery } from "@/ui/data/query";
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
import { IconInbox, IconNotes, IconPlus, IconProjects, IconSettings, IconToday } from "@/ui/icons";
import { Button } from "@/ui/primitives";
import { SignOutButton } from "@/ui/sign-out-button";
import { ToastProvider } from "@/ui/toast";
import { TODAY_KEY, loadToday } from "@/ui/today/today-data";
import { FirstRunChoices } from "@/ui/ai/first-run";
import { GlobalAssistant } from "@/ui/ai/assistant";
import { useAi } from "@/ui/ai/use-ai";
import { QuickAddProvider, useQuickAdd } from "./quick-add";
import { WorkspaceTools } from "./workspace-tools";
import type { SearchAdapter } from "@/ui/workspace/contracts";
import { RiverHero } from "@/ui/workspace/river-hero";
import { longDate } from "@/ui/format";

interface AppShellProps {
  children: ReactNode;
  search?: SearchAdapter;
  onboarding?: ReactNode;
}

const NAV = [
  { href: "/today", label: "Today", Icon: IconToday },
  { href: "/inbox", label: "Inbox", Icon: IconInbox },
  { href: "/projects", label: "Projects", Icon: IconProjects },
  { href: "/notes", label: "Notes", Icon: IconNotes },
  { href: "/settings", label: "Settings", Icon: IconSettings },
] as const;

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
  const router = useRouter();
  useFirstRunSetup();
  useCaptureOwnerAndSync();

  // The date comes from the server's Today, shared with the Today screen (one request, one cache).
  const todayQuery = useQuery(TODAY_KEY, loadToday);
  const today = todayQuery.data?.today.date ?? null;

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
            className={`fz-main${pathname === "/today" ? " fz-main--today" : ""}${["/inbox", "/projects", "/notes"].includes(pathname) ? " fz-main--overview" : ""}${pathname === "/settings" ? " fz-main--settings" : ""}`}
            tabIndex={-1}
            data-river-hero={pathname === "/today" && todayQuery.data ? "true" : undefined}
          >
            {pathname === "/today" && todayQuery.data ? (
              <RiverHero
                detail={longDate(todayQuery.data.today.date)}
                snapshot={{
                  tasks: todayQuery.data.today.plan.tasks.map(
                    ({ id, title, status, position, projectId }) => ({
                      id,
                      title,
                      status,
                      position,
                      projectId,
                    }),
                  ),
                  selectedTaskId: null,
                  progress: todayQuery.data.today.plan.tasks.length
                    ? todayQuery.data.today.plan.tasks.filter((task) => task.status === "completed")
                        .length / todayQuery.data.today.plan.tasks.length
                    : 0,
                  environment: "woodland",
                  theme: "dark",
                  light: "night",
                  motion: "still",
                  quality: "still",
                  companion: { form: "water-spirit", visible: false, cosmeticIds: [] },
                }}
                onIntent={(intent) => {
                  if (intent.type === "inspectTask")
                    router.push(`/tasks/${encodeURIComponent(intent.taskId)}`);
                  if (intent.type === "focusTask")
                    router.push(`/focus/${encodeURIComponent(intent.taskId)}`);
                  if (intent.type === "selectProject")
                    router.push(`/projects/${encodeURIComponent(intent.projectId)}`);
                }}
                fallback={
                  <p>Capture something when it comes to mind, then choose a few tasks for Today.</p>
                }
              />
            ) : null}
            {children}
          </main>
        </div>
      </div>
      {onboarding === undefined ? <FirstRunChoices /> : onboarding}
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
  const quickAdd = useQuickAdd();
  const ai = useAi();
  return (
    <div className="fz-topbar">
      <Link href="/today" className="fz-wordmark">
        FlowZone
      </Link>
      <div className="fz-topbar-actions">
        <WorkspaceTools search={search} />
        {/* Only offered once Tasks and chat is on. With AI off the top bar is the plain app. */}
        <ExtensionSlot name="global-assistant">
          {ai.features ? <GlobalAssistant /> : undefined}
        </ExtensionSlot>
      </div>
      <Button small variant="soft" onClick={() => quickAdd.open()} data-testid="quick-add-button">
        <IconPlus aria-hidden="true" width={18} height={18} />
        Capture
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
      <Link className="fz-rail-brand" href="/today" aria-label="FlowZone home, Today">
        FlowZone
      </Link>
      <button
        type="button"
        className="fz-account-trigger"
        popoverTarget="fz-account-panel"
        aria-label="Account options"
      >
        <Image src="/icon.svg" alt="" width={34} height={34} />
        <svg
          className="fz-account-exit"
          width="34"
          height="34"
          viewBox="0 0 64 64"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="14" fill="#1f6266" />
          <g fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M30 14H19a4 4 0 0 0-4 4v28a4 4 0 0 0 4 4h11" stroke="#aadbd2" />
            <path className="fz-account-arrow" d="M28 32h22m-9-9 9 9-9 9" stroke="#f8fbf8" />
          </g>
        </svg>
      </button>
      <div
        key={pathname}
        id="fz-account-panel"
        popover="auto"
        aria-label="Account options"
        role="group"
      >
        <SignOutButton label="Log out" />
      </div>
      <ul className="fz-nav-list">
        {NAV.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive(pathname, href) ? "page" : undefined}
              data-testid={`nav-${label.toLowerCase()}`}
            >
              <Icon aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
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
        You&apos;re offline. Today still opens from this device, and anything you add waits here.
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
          {count === 1 ? "One saved capture" : `${count} saved captures`} couldn&apos;t be sent yet.{" "}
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
