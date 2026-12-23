"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  COUNTRY_HELP,
  HELP_CHECKED_ON,
  HELP_DIRECTORY,
  OTHER_COUNTRY,
  dialable,
  helpFor,
} from "@/shared/quit-help";
import type { QuitSettingsView } from "@/shared/quit";
import { messageFor } from "@/ui/api/client";
import { longDate } from "@/ui/format";
import { Button, Notice, ScreenTitle, SelectField, TextField } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { saveQuitSettings, useQuitOverview } from "./quit-api";
import styles from "./quit.module.css";

const COUNTRIES = COUNTRY_HELP.toSorted((a, b) => a.name.localeCompare(b.name));

/** Works even when nothing can be loaded or saved: the country can be picked on the spot. */
export function HelpScreen() {
  const overview = useQuitOverview();
  const settings = overview.data?.settings;
  const [picked, setPicked] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const code = picked ?? settings?.country ?? "";
  const help = helpFor(code);

  async function pick(country: string) {
    setPicked(country);
    setProblem(null);
    try {
      await saveQuitSettings({ country: country || null });
    } catch {
      setProblem("Your country could not be saved, but the numbers below are right for it.");
    }
  }

  return (
    <div className={styles.help}>
      <Link href="/quit" className={styles.back}>
        Back to Quit
      </Link>
      <ScreenTitle title="Urgent help" />
      <p className={styles.lead}>
        If you or someone else may be in danger, or you feel very unwell after stopping, call your
        local emergency number now.
      </p>

      <SelectField
        label="Your country"
        value={code}
        onChange={(event) => void pick(event.target.value)}
        data-testid="help-country"
      >
        <option value="">Choose your country</option>
        {COUNTRIES.map((country) => (
          <option key={country.code} value={country.code}>
            {country.name}
          </option>
        ))}
        <option value={OTHER_COUNTRY}>Another country</option>
      </SelectField>
      {problem ? <Notice>{problem}</Notice> : null}

      {settings?.contactPhone ? <CallContact settings={settings} /> : null}

      {help ? (
        <section aria-labelledby="lines-title">
          <h2 id="lines-title">{help.name}</h2>
          <ul className={styles.lines} data-testid="help-lines">
            <li>
              <div>
                <strong>Emergency</strong>
                <span>Danger to life, seizures, confusion or collapse</span>
              </div>
              <div className="fz-row">
                {help.emergency.map((number) => (
                  <a key={number} href={`tel:${number}`} className="fz-button">
                    {number}
                  </a>
                ))}
              </div>
            </li>
            {help.lines.map((line) => (
              <li key={line.name}>
                <div>
                  <strong>{line.name}</strong>
                  <span>{line.about}</span>
                  <a href={line.source} target="_blank" rel="noreferrer">
                    Official page<span className="fz-visually-hidden"> for {line.name}</span>
                  </a>
                </div>
                <a href={`tel:${dialable(line.number)}`} className="fz-button fz-button--line">
                  {line.number}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="directory-title">
        <h2 id="directory-title">{help?.lines.length ? "More lines" : "Find a line near you"}</h2>
        <p>
          <a href={HELP_DIRECTORY.url} target="_blank" rel="noreferrer">
            {HELP_DIRECTORY.name}
          </a>{" "}
          lists helplines in most countries.
        </p>
        <p className="fz-muted">
          Numbers were checked on {longDate(HELP_CHECKED_ON)} {HELP_CHECKED_ON.slice(0, 4)}. If one
          does not work, use the directory.
        </p>
      </section>

      <section aria-labelledby="doctor-title">
        <h2 id="doctor-title">See a doctor before you stop</h2>
        <p>
          Stopping alcohol, benzodiazepines or opioids suddenly can be dangerous. A doctor can help
          you stop safely. FlowZone is support, not medical treatment.
        </p>
      </section>

      {settings ? (
        <ContactForm key={`${settings.contactName}${settings.contactPhone}`} settings={settings} />
      ) : null}
    </div>
  );
}

export function CallContact({
  settings,
}: {
  settings: Pick<QuitSettingsView, "contactName" | "contactPhone">;
}) {
  if (!settings.contactPhone) return null;
  const name = settings.contactName || "someone you trust";
  const number = dialable(settings.contactPhone);
  return (
    <div className="fz-row" data-testid="call-contact">
      <a href={`tel:${number}`} className="fz-button fz-button--line">
        Call {name}
      </a>
      <a href={`sms:${number}`} className="fz-button fz-button--quiet">
        Text {name}
      </a>
    </div>
  );
}

function ContactForm({ settings }: { settings: QuitSettingsView }) {
  const toast = useToast();
  const [name, setName] = useState(settings.contactName ?? "");
  const [phone, setPhone] = useState(settings.contactPhone ?? "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await saveQuitSettings({
        contactName: name.trim() || null,
        contactPhone: phone.trim() || null,
      });
      toast.show("Saved.");
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="contact-title">
      <h2 id="contact-title">Someone you trust</h2>
      <p className="fz-muted">
        Their number shows up when an urge comes. FlowZone never contacts them. Only you can.
      </p>
      <form className="fz-stack" onSubmit={save}>
        <div className="fz-two">
          <TextField
            label="Name"
            maxLength={60}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <TextField
            label="Phone number"
            type="tel"
            maxLength={30}
            autoComplete="off"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </div>
        {problem ? <Notice role="alert">{problem}</Notice> : null}
        <div>
          <Button type="submit" variant="line" disabled={busy}>
            Save contact
          </Button>
        </div>
      </form>
    </section>
  );
}
