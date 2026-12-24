"use client";

/**
 * Settings: one short group at a time. The address decides which (`/settings#assistant`), so the
 * back button works, and a link to a section inside a group opens the right one.
 */
import Link from "next/link";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { AccessibilityControls } from "@/ui/a11y/controls";
import {
  AiChoicesSection,
  ChatGPTConnectionSection,
  ChatHistorySection,
  ProfileSection,
  TimeAndQuietSection,
  YourDataSection,
} from "@/ui/ai/settings-sections";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { IconEddy, IconFinds, IconSettings, IconSnooze, IconSun } from "@/ui/icons";
import { NotificationsSection } from "@/ui/nudges/notifications-section";
import { ScreenTitle } from "@/ui/primitives";
import { SignOutButton } from "@/ui/sign-out-button";
import { WorldAudioControls } from "@/ui/world/audio-controls";
import { AiBehaviorSettings, CompanionSettings } from "./companion-settings";
import { ProgressSettings } from "./progress-settings";
import styles from "./settings.module.css";

const GROUPS: {
  id: string;
  label: string;
  Icon: typeof IconSun;
  /** Sections other pages link to by name. */
  holds: string[];
  content: ReactNode;
}[] = [
  {
    id: "look",
    label: "Look",
    Icon: IconSun,
    holds: ["look-title"],
    content: (
      <section className="fz-section" aria-labelledby="look-title">
        <h2 id="look-title">Look and feel</h2>
        <AccessibilityControls />
      </section>
    ),
  },
  {
    id: "river",
    label: "River",
    Icon: IconFinds,
    holds: ["progress-title", "companion", "sound-title"],
    content: (
      <>
        <ProgressSettings />
        <CompanionSettings />
        <section className="fz-section" aria-labelledby="sound-title">
          <h2 id="sound-title">Sound</h2>
          <WorldAudioControls />
        </section>
      </>
    ),
  },
  {
    id: "assistant",
    label: "Assistant",
    Icon: IconEddy,
    holds: ["ai-choices-title", "memory-title", "ai-behavior", "chatgpt-title", "chat-title"],
    content: (
      <>
        <AiChoicesSection />
        <AiBehaviorSettings />
        <ProfileSection />
        <ChatGPTConnectionSection />
        <ChatHistorySection />
      </>
    ),
  },
  {
    id: "alerts",
    label: "Time and alerts",
    Icon: IconSnooze,
    holds: ["time-title", "notifications-title"],
    content: (
      <>
        <TimeAndQuietSection />
        <ExtensionSlot name="notifications-section">
          <NotificationsSection />
        </ExtensionSlot>
      </>
    ),
  },
  {
    id: "account",
    label: "Account",
    Icon: IconSettings,
    holds: ["account-title", "data-title"],
    content: (
      <>
        <section className="fz-section" aria-labelledby="account-title">
          <h2 id="account-title">Account</h2>
          <div className="fz-row">
            <SignOutButton />
            <Link className="fz-button fz-button--quiet" href="/about">
              About FlowZone
            </Link>
          </div>
        </section>
        <YourDataSection />
      </>
    ),
  },
];

function subscribeHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
const readHash = () => window.location.hash.slice(1);

export function SettingsScreen() {
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const shown = GROUPS.find(({ id, holds }) => id === hash || holds.includes(hash)) ?? GROUPS[0];

  // The section a link names only exists once its group is shown, so the browser cannot find it.
  useEffect(() => {
    if (shown.holds.includes(hash)) document.getElementById(hash)?.scrollIntoView();
  }, [hash, shown]);

  return (
    <>
      <ScreenTitle title="Settings" help="Each choice is saved straight away." />
      <nav className={styles.index} aria-label="Settings">
        {GROUPS.map(({ id, label, Icon }) => (
          // A plain link, so the browser itself announces the change of address.
          <a key={id} href={`#${id}`} aria-current={shown.id === id ? "true" : undefined}>
            <Icon width={22} height={22} />
            {label}
          </a>
        ))}
      </nav>
      <div className={styles.sections} key={shown.id}>
        {shown.content}
      </div>
    </>
  );
}
