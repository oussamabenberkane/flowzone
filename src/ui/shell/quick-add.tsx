"use client";

/**
 * Add: type anything, then tap where it goes. That tap saves it.
 *
 * - Today puts the task on the river, Later keeps it in Tasks, and Journal makes it an entry. A
 *   later date in the words takes the place of Today and Later.
 * - Opened while looking at one project, the task joins that project unless the words say another.
 * - Enter uses the filled button: Today on the Today screen, Later everywhere else.
 * - The text is read by the server's deterministic parser (POST /api/quick-add/parse). Everything
 *   it understood can be corrected under Details.
 * - Saving uses a client request id, so a retry cannot make a second one.
 * - Offline, it is kept on this device and sent later (ui/offline/capture-queue.ts).
 * - "Today" is never decided here: dates come from the parser, which uses the person's time zone.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type { QuickAddView, TaskPriority } from "@/shared/views";
import { isNetworkError, messageFor } from "@/ui/api/client";
import {
  createEntry,
  createProject,
  createTask,
  listProjects,
  parseQuickAdd,
} from "@/ui/api/resources";
import { invalidate, useQuery } from "@/ui/data/query";
import { saveCapture } from "@/ui/offline/capture-queue";
import { useOnline } from "@/ui/offline/connection";
import { dayLabel, timeLabel } from "@/ui/format";
import { IconDown } from "@/ui/icons";
import { Button, ChoiceGroup, Notice, SelectField, Sheet, TextField } from "@/ui/primitives";
import { useToast } from "@/ui/toast";
import { NO_PROJECT } from "@/ui/tasks/project-filter";
import { addToToday, RIVER_FULL } from "@/ui/today/add-to-today";

const NEW_PROJECT_PREFIX = "__new__:";
const OFFLINE_SAVED = "Saved on this device. It will arrive when you're back online.";

/** Where a tap sends it. "dated" is a task whose own date says when. */
type Place = "today" | "later" | "dated" | "journal";

interface QuickAddApi {
  open: (initialText?: string) => void;
}

const QuickAddContext = createContext<QuickAddApi | null>(null);

export function QuickAddProvider({
  children,
  today,
}: {
  children: ReactNode;
  today: string | null;
}) {
  const [state, setState] = useState({ open: false, initialText: "", home: "", key: 0 });
  const onTasks = usePathname() === "/tasks";

  const open = useCallback(
    (initialText = "") => {
      const shown = onTasks ? new URLSearchParams(window.location.search).get("project") : null;
      const home = shown && shown !== NO_PROJECT ? shown : "";
      setState((current) => ({ open: true, initialText, home, key: current.key + 1 }));
    },
    [onTasks],
  );
  const close = useCallback(() => setState((current) => ({ ...current, open: false })), []);
  const api = useMemo(() => ({ open }), [open]);

  return (
    <QuickAddContext.Provider value={api}>
      {children}
      <Sheet open={state.open} onClose={close} title="Add" testId="quick-add-sheet">
        <QuickAddForm
          key={state.key}
          initialText={state.initialText}
          home={state.home}
          today={today}
          onDone={close}
        />
      </Sheet>
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd(): QuickAddApi {
  const api = useContext(QuickAddContext);
  if (!api) throw new Error("useQuickAdd must be used inside QuickAddProvider");
  return api;
}

/** What the person changed by hand. Anything not changed follows the parser. */
interface Overrides {
  title?: string;
  dueDate?: string;
  dueTime?: string;
  priority?: TaskPriority;
  project?: string;
}

function QuickAddForm({
  initialText,
  home,
  today,
  onDone,
}: {
  initialText: string;
  /** The project on screen when Add was opened, or "". */
  home: string;
  today: string | null;
  onDone: () => void;
}) {
  const online = useOnline();
  const toast = useToast();
  const router = useRouter();
  const onTodayScreen = usePathname() === "/today";
  const projects = useQuery("projects", listProjects);
  const [text, setText] = useState(initialText);
  const [parsed, setParsed] = useState<QuickAddView | null>(null);
  const [overrides, setOverrides] = useState<Overrides>({});
  const [showDetails, setShowDetails] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // One id per thing added. Retries reuse it, so a repeated tap cannot create a second task.
  const [requestId] = useState(() => crypto.randomUUID());

  // Ask the parser, a moment after the person stops typing. Only when a connection exists.
  useEffect(() => {
    if (!text.trim() || !online) return;
    let current = true;
    const timer = window.setTimeout(() => {
      parseQuickAdd({ text: text.trim() })
        .then((result) => {
          if (!current) return;
          setParsed(result);
        })
        .catch(() => {
          if (current) setParsed(null);
        });
    }, 300);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [text, online]);

  const hasText = text.trim().length > 0;
  // The parser's answer only counts while it matches the text on screen and a connection exists.
  const live = hasText && online ? parsed : null;
  const title = overrides.title ?? (live?.title || text.trim());
  const dueDate = overrides.dueDate ?? live?.dueDate ?? "";
  const dueTime = overrides.dueTime ?? live?.dueTime ?? "";
  const priority: TaskPriority = overrides.priority ?? live?.priority ?? "normal";

  const projectList = projects.data?.projects ?? [];
  const suggestedProject = live?.projectId
    ? live.projectId
    : live?.projectName
      ? `${NEW_PROJECT_PREFIX}${live.projectName}`
      : home;
  const projectChoice = overrides.project ?? suggestedProject;
  const creatingProject = projectChoice.startsWith(NEW_PROJECT_PREFIX);
  const projectName = creatingProject
    ? projectChoice.slice(NEW_PROJECT_PREFIX.length)
    : (projectList.find((p) => p.id === projectChoice)?.name ?? null);

  const canSave = hasText && title.trim().length > 0 && !busy;

  // A date after today is its own answer to "where", so it takes the place of Today and Later.
  const dated = dueDate !== "" && today !== null && dueDate !== today;
  const places: { place: Place; label: string }[] = !online
    ? [
        { place: "later", label: "Task" },
        { place: "journal", label: "Journal" },
      ]
    : dated
      ? [
          { place: "dated", label: whenText(dueDate, dueTime, today) },
          { place: "journal", label: "Journal" },
        ]
      : [
          { place: "today", label: dueTime ? `Today ${timeLabel(dueTime)}` : "Today" },
          ...(dueDate ? [] : [{ place: "later" as const, label: "Later" }]),
          { place: "journal", label: "Journal" },
        ];
  const usual: Place =
    places.find(({ place }) => place === (onTodayScreen ? "today" : "later"))?.place ??
    places[0].place;

  async function save(place: Place) {
    if (!canSave) return;
    setProblem(null);
    setBusy(true);
    try {
      if (place === "journal") await saveEntry();
      else await saveTask(place);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveEntry() {
    // The words as they were typed: an entry has no date or project to read out of them.
    const body = text.trim();
    try {
      if (!online) {
        await saveCapture({ entry: { body } });
        toast.show(OFFLINE_SAVED);
      } else {
        const entry = await createEntry({ body, clientRequestId: requestId });
        await invalidate("entries");
        toast.show("Saved in your journal.", {
          actionLabel: "Open",
          onAction: () => router.push(`/journal/${entry.id}`),
        });
      }
    } catch (error) {
      if (!isNetworkError(error)) throw error;
      await saveCapture({ entry: { body }, clientRequestId: requestId });
      toast.show(OFFLINE_SAVED);
    }
    onDone();
  }

  async function saveTask(place: Exclude<Place, "journal">) {
    const untouched = Object.keys(overrides).length === 0;
    if (!online) {
      // Plain typed text with no corrections is read by the server when it syncs.
      await saveCapture(
        untouched && !home
          ? { text: text.trim() }
          : {
              fields: {
                title: title.trim(),
                dueDate: dueDate || null,
                dueTime: dueTime || null,
                priority,
                projectId: creatingProject ? null : projectChoice || null,
              },
            },
      );
      toast.show(OFFLINE_SAVED);
      onDone();
      return;
    }

    let fields = {
      title: title.trim(),
      dueDate: dueDate || null,
      dueTime: dueTime || null,
      priority,
    };
    let projectId: string | null = creatingProject ? null : projectChoice || null;
    let newProject = creatingProject ? projectName : null;
    let named = projectName;
    try {
      // Someone quick can tap before the words were read. Read them now rather than lose a date.
      if (!live && untouched) {
        const read = await parseQuickAdd({ text: text.trim() });
        fields = {
          title: read.title || fields.title,
          dueDate: read.dueDate ?? null,
          dueTime: read.dueTime ?? null,
          priority: read.priority ?? "normal",
        };
        newProject = read.projectId ? null : (read.projectName ?? null);
        projectId = read.projectId ?? (newProject ? null : home || null);
        named = projectList.find((item) => item.id === projectId)?.name ?? newProject;
      }
      if (newProject !== null) {
        const project = await createProject({
          name: newProject,
          clientRequestId: `${requestId}-project`,
        });
        projectId = project.id;
      }
      const task = await createTask({ ...fields, projectId, clientRequestId: requestId });

      const later = fields.dueDate !== null && today !== null && fields.dueDate !== today;
      const kept = named ? `In ${named}.` : "In your tasks.";
      let message =
        later && fields.dueDate
          ? `Added for ${whenText(fields.dueDate, fields.dueTime ?? "", today).replace("Tomorrow", "tomorrow")}.`
          : kept;
      if (place === "today" && !later) {
        // The task is safe by now, so a plan that cannot take it is not a failed save.
        const added = await addToToday(task.id).catch(() => "busy" as const);
        message =
          added === "added"
            ? "On today's river."
            : added === "full"
              ? `${RIVER_FULL} ${kept}`
              : `${kept} Today couldn't be changed just now.`;
      }
      await invalidate("today", "tasks", "fresh-look", "projects");
      toast.show(message);
    } catch (error) {
      if (!isNetworkError(error)) throw error;
      // The connection dropped mid-save. Keep the task on this device rather than lose it.
      // The same request id as the attempt: if the server did get it, the queued copy finds that task.
      await saveCapture({ fields: { ...fields, projectId }, clientRequestId: requestId });
      toast.show(OFFLINE_SAVED);
    }
    onDone();
  }

  // What the buttons do not already say.
  const chips = [
    ...(projectName ? [projectName] : []),
    ...(priority === "normal" ? [] : [priority === "high" ? "Important" : "Can wait"]),
  ];

  return (
    <form
      className="fz-sheet-body"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void save(usual);
      }}
      data-testid="quick-add-form"
    >
      <TextField
        label="What's on your mind?"
        placeholder="Call Sam tomorrow at 5pm"
        hint="Dates, times, #project and !high in your words are understood."
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setParsed(null);
          setOverrides({});
          setShowDetails(false);
        }}
        autoFocus
        autoComplete="off"
        maxLength={500}
        data-testid="quick-add-input"
      />

      {!online ? (
        <Notice>You&apos;re offline. It waits on this device until you&apos;re back.</Notice>
      ) : null}

      <fieldset className="fz-places" disabled={!canSave}>
        <legend>Where does it go?</legend>
        {places.map(({ place, label }) => (
          <Button
            key={place}
            // Enter presses the one submit button, which is the filled one.
            type={place === usual ? "submit" : "button"}
            variant={place === usual ? "primary" : "line"}
            onClick={place === usual ? undefined : () => void save(place)}
            data-testid={place === usual ? "quick-add-save" : `quick-add-${place}`}
          >
            {label}
          </Button>
        ))}
      </fieldset>

      {hasText ? (
        <>
          <button
            type="button"
            className="fz-chips"
            aria-expanded={showDetails}
            aria-controls="quick-add-details"
            onClick={() => setShowDetails((value) => !value)}
            data-testid="quick-add-details-toggle"
          >
            Details
            {chips.map((chip) => (
              <span key={chip}>{chip}</span>
            ))}
            <IconDown width={20} height={20} aria-hidden="true" />
          </button>
          <div id="quick-add-details" className="fz-stack" hidden={!showDetails}>
            <div className="fz-two">
              <TextField
                label="Title"
                value={title}
                maxLength={500}
                onChange={(event) => setOverrides((o) => ({ ...o, title: event.target.value }))}
                data-testid="quick-add-title"
              />
              <SelectField
                label="Project"
                value={projectChoice}
                onChange={(event) => setOverrides((o) => ({ ...o, project: event.target.value }))}
                data-testid="quick-add-project"
              >
                <option value="">No project</option>
                {projectList.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
                {creatingProject ? (
                  <option value={projectChoice}>New project: {projectName}</option>
                ) : null}
              </SelectField>
              <TextField
                label="Date"
                type="date"
                value={dueDate}
                onChange={(event) => setOverrides((o) => ({ ...o, dueDate: event.target.value }))}
                data-testid="quick-add-date"
              />
              <TextField
                label="Time"
                type="time"
                value={dueTime}
                disabled={!dueDate}
                hint={dueDate ? undefined : "Choose a date first."}
                onChange={(event) => setOverrides((o) => ({ ...o, dueTime: event.target.value }))}
                data-testid="quick-add-time"
              />
            </div>
            <ChoiceGroup<TaskPriority>
              legend="Priority"
              name="quick-add-priority"
              value={priority}
              testId="quick-add-priority"
              options={[
                { value: "low", label: "Can wait" },
                { value: "normal", label: "Normal" },
                { value: "high", label: "Important" },
              ]}
              onChange={(value) => setOverrides((o) => ({ ...o, priority: value }))}
            />
          </div>
        </>
      ) : null}

      {problem ? <Notice role="alert">{problem}</Notice> : null}
    </form>
  );
}

function whenText(date: string, time: string, today: string | null): string {
  const day = today ? dayLabel(date, today) : date;
  return time ? `${day} ${timeLabel(time)}` : day;
}
