"use client";

/**
 * Settings. The look-and-feel controls are the Frontend Core's embeddable set. The AI choices,
 * profile, time zone and quiet hours, chat history and data sections fill `settings-sections`
 * (built in src/ui/ai). `notifications-section` is left open for the Nudges agent.
 */
import Link from "next/link";
import { AccessibilityControls } from "@/ui/a11y/controls";
import { SettingsSections } from "@/ui/ai/settings-sections";
import { ExtensionSlot } from "@/ui/extensions/slots";
import { NotificationsSection } from "@/ui/nudges/notifications-section";
import { SignOutButton } from "@/ui/sign-out-button";
import { ScreenTitle } from "@/ui/primitives";
import { WorldAudioControls } from "@/ui/world/audio-controls";
import { AiBehaviorSettings, CompanionSettings } from "./companion-settings";
import { ProgressSettings } from "./progress-settings";
import styles from "./settings.module.css";

export function SettingsScreen() {
  return (
    <>
      <ScreenTitle
        title="Settings"
        detail="Each choice takes effect straight away. Nothing here is required to use FlowZone."
      />

      <div className={styles.layout}>
        <nav className={styles.index} aria-label="Settings sections">
          <a href="#look-title">Accessibility and light</a>
          <a href="#sound-title">Sound</a>
          <a href="#companion">Companion</a>
          <a href="#progress-title">River progress</a>
          <a href="#ai-choices-title">AI choices</a>
          <a href="#memory-title">Memory</a>
          <a href="#time-title">Time and quiet hours</a>
          <a href="#notifications-title">Notifications</a>
          <a href="#chatgpt-title">Provider connection</a>
          <a href="#data-title">Data and account</a>
        </nav>

        <div className={styles.sections}>
          <section className="fz-section" aria-labelledby="look-title">
            <h2 id="look-title">Look and feel</h2>
            <p className="fz-muted" style={{ margin: "var(--space-1) 0 var(--space-4)" }}>
              These are saved on this device and follow the device&apos;s own settings for light and
              dark.
            </p>
            <AccessibilityControls />
          </section>

          <section className="fz-section" aria-labelledby="sound-title">
            <h2 id="sound-title">Sound</h2>
            <WorldAudioControls />
          </section>

          <CompanionSettings />
          <ProgressSettings />

          <ExtensionSlot name="settings-sections">
            <SettingsSections />
          </ExtensionSlot>
          <AiBehaviorSettings />
          <ExtensionSlot name="notifications-section">
            <NotificationsSection />
          </ExtensionSlot>

          <section className="fz-section" aria-labelledby="account-title">
            <h2 id="account-title">Account</h2>
            <Link className="fz-about-link" href="/about">
              About FlowZone
            </Link>
            <div style={{ marginTop: "var(--space-3)" }}>
              <SignOutButton />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
