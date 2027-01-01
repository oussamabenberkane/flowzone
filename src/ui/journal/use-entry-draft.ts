"use client";

/**
 * A journal entry that saves itself a moment after the last key. The first save creates it and
 * every later one updates it. What is still unsaved when the writer leaves goes along, and with no
 * connection a new entry waits on the device. Words are never thrown away without asking.
 */
import { useEffect, useRef, useState } from "react";
import type { Mood } from "@/shared/mood";
import type { EntryView } from "@/shared/views";
import { isNetworkError, messageFor } from "@/ui/api/client";
import { createEntry, updateEntry, type UpdateEntryInput } from "@/ui/api/resources";
import { invalidate, setQueryData } from "@/ui/data/query";
import { saveCapture } from "@/ui/offline/capture-queue";
import { useOnline } from "@/ui/offline/connection";
import { useToast } from "@/ui/toast";
import { EntryRequestKey } from "./request-key";

const SAVE_AFTER_MS = 900;
const KEPT_HERE = "Saved on this device. It will arrive when you're back online.";

export interface EntryStart {
  taskId?: string | null;
  projectId?: string | null;
  quitPlanId?: string | null;
  entryDate?: string | null;
}

export interface EntryFields {
  title: string;
  body: string;
  mood: Mood | null;
  /** "" lets the server use the person's today. */
  entryDate: string;
  taskId: string;
  projectId: string;
}

const fieldsOf = (entry: EntryView): EntryFields => ({
  title: entry.title ?? "",
  body: entry.body,
  mood: entry.mood,
  entryDate: entry.entryDate,
  taskId: entry.taskId ?? "",
  projectId: entry.projectId ?? "",
});

const KEYS = ["title", "body", "mood", "entryDate", "taskId", "projectId"] as const;
const hasContent = ({ title, body, mood }: EntryFields) =>
  title.trim() !== "" || body.trim() !== "" || mood !== null;
const changedKeys = (from: EntryFields, to: EntryFields) =>
  KEYS.filter((key) => from[key] !== to[key]);

function wire(fields: EntryFields) {
  return {
    title: fields.title.trim() || null,
    body: fields.body,
    mood: fields.mood,
    entryDate: fields.entryDate || undefined,
    taskId: fields.taskId || null,
    projectId: fields.projectId || null,
  } satisfies UpdateEntryInput;
}

/**
 * What counts as saved after an answer: the words as they were sent, unless the server holds
 * something else (a retried creation returns the first version), which then still has to be sent.
 */
function confirmed(sent: EntryFields, answer: EntryView): EntryFields {
  const stored = fieldsOf(answer);
  const same = (key: (typeof KEYS)[number]) =>
    (key === "entryDate" && sent.entryDate === "") ||
    (sent[key] ?? "").trim() === (stored[key] ?? "").trim();
  return Object.fromEntries(
    KEYS.map((key) => [key, same(key) ? sent[key] : stored[key]]),
  ) as unknown as EntryFields;
}

export function useEntryDraft(entry: EntryView | null, start: EntryStart) {
  const toast = useToast();
  const online = useOnline();
  const [id, setId] = useState(entry?.id ?? null);
  const [fields, setFields] = useState<EntryFields>(() =>
    entry
      ? fieldsOf(entry)
      : {
          title: "",
          body: "",
          mood: null,
          entryDate: start.entryDate ?? "",
          taskId: start.taskId ?? "",
          projectId: start.projectId ?? "",
        },
  );
  const [baseline, setBaseline] = useState(fields);
  const [seen, setSeen] = useState(entry);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [requestKey] = useState(() => new EntryRequestKey());
  // The newest values, for a save that runs between two renders or after leaving the page.
  const latest = useRef({ id, fields, baseline });
  const inFlight = useRef<Promise<boolean> | null>(null);
  const stopped = useRef(false);
  /** Whether the last failure was the connection, rather than the server saying no. */
  const unreachable = useRef(false);

  const dirty = changedKeys(baseline, fields).length > 0;
  const worthSaving = dirty && hasContent(fields);

  // Changed somewhere else, for example by the assistant, with nothing unsaved here: show that.
  if (entry && entry !== seen) {
    setSeen(entry);
    if (!dirty && !saving && changedKeys(fieldsOf(entry), fields).length > 0) {
      setFields(fieldsOf(entry));
      setBaseline(fieldsOf(entry));
    }
  }
  useEffect(() => {
    latest.current = { id, fields, baseline };
  }, [id, fields, baseline]);

  function set<K extends keyof EntryFields>(key: K, value: EntryFields[K]) {
    const next = { ...latest.current.fields, [key]: value };
    latest.current = { ...latest.current, fields: next };
    setFields(next);
  }

  /** Sends what changed, one request at a time. True when everything written is safe. */
  async function save(): Promise<boolean> {
    while (inFlight.current) await inFlight.current;
    const { id: saved, fields: sent, baseline: before } = latest.current;
    const keys = changedKeys(before, sent);
    if (keys.length === 0 || stopped.current) return true;
    if (!hasContent(sent)) {
      if (saved === null) return true;
      setProblem("An empty entry can't be saved. Write something, or delete it.");
      return false;
    }
    const run = (async () => {
      setSaving(true);
      setProblem(null);
      try {
        const values = wire(sent);
        const answer = saved
          ? await updateEntry(saved, Object.fromEntries(keys.map((key) => [key, values[key]])))
          : await createEntry({
              ...values,
              quitPlanId: start.quitPlanId ?? null,
              clientRequestId: requestKey.get(),
            });
        const next = confirmed(sent, answer);
        latest.current = { ...latest.current, id: answer.id, baseline: next };
        setId(answer.id);
        setBaseline(next);
        setQueryData<EntryView>(`entry:${answer.id}`, () => answer);
        if (!saved) void invalidate("entries", "task:");
        return true;
      } catch (error) {
        unreachable.current = isNetworkError(error);
        setProblem(messageFor(error));
        return false;
      } finally {
        inFlight.current = null;
        setSaving(false);
      }
    })();
    inFlight.current = run;
    const done = await run;
    // A creation the server already had: send what it was missing.
    if (done && changedKeys(latest.current.baseline, sent).length > 0) return save();
    return done;
  }

  /** Everything safe, on the server or else on this device. Call it before leaving. */
  async function finish(): Promise<boolean> {
    if (navigator.onLine) {
      if (await save()) {
        await invalidate("entries", "task:");
        return true;
      }
      if (!unreachable.current) return false;
    }
    const { id: saved, fields: now, baseline: before } = latest.current;
    if (changedKeys(before, now).length === 0) return true;
    if (!hasContent(now)) return saved === null;
    // A new entry does not need the server to be safe: the queue sends it, with the same key.
    if (saved !== null) {
      setProblem("Changing an entry needs a connection. Your words are still here.");
      return false;
    }
    try {
      await saveCapture({
        entry: { ...wire(now), quitPlanId: start.quitPlanId ?? null },
        clientRequestId: requestKey.get(),
      });
      requestKey.release();
      latest.current = { ...latest.current, baseline: now };
      setBaseline(now);
      setProblem(null);
      toast.show(KEPT_HERE);
      return true;
    } catch (error) {
      setProblem(messageFor(error));
      return false;
    }
  }

  const actions = useRef({ save, finish });
  useEffect(() => {
    actions.current = { save, finish };
  });

  // A failed save waits for the next change, or for the connection to come back.
  useEffect(() => {
    if (!worthSaving || !online) return;
    const timer = window.setTimeout(() => void actions.current.save(), SAVE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [fields, baseline, worthSaving, online]);

  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState === "hidden" && navigator.onLine) void actions.current.save();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      const { fields: now, baseline: before } = latest.current;
      if (changedKeys(before, now).length > 0 && hasContent(now)) void actions.current.finish();
    };
  }, []);

  useEffect(() => {
    if (!worthSaving) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [worthSaving]);

  return {
    id,
    fields,
    set,
    finish,
    problem,
    /** After deleting: nothing that is left here may be saved again. */
    stop() {
      stopped.current = true;
      latest.current = { ...latest.current, baseline: latest.current.fields };
    },
    /** Edits that could be lost by leaving now: a saved entry, changed without a connection. */
    atRisk: worthSaving && id !== null && !online,
    status: saving
      ? "Saving…"
      : worthSaving
        ? online
          ? ""
          : "Not saved yet. You're offline."
        : id !== null
          ? "Saved"
          : "",
  };
}
