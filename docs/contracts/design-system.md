# Design system contract

Owner: the Frontend Core agent (Agent 3). **Read-only for everyone else.** Others read this document and do not change it. If something here blocks you, write the problem in your handoff note.

This is the contract for the River design system: its tokens, themes, components, motion and copy rules, accessibility mechanisms, and the extension points that later features plug into. The code is in `src/app/globals.css` (tokens), `src/ui/` (components) and `public/sw.js` (the service worker). Where the two disagree, that is a bug to report.

Read first: [`api.md`](api.md) for the data, [`foundation.md`](foundation.md) for the conventions.

Contents: [1 Concept](#1-concept) · [2 Tokens](#2-tokens) · [3 Themes and contrast](#3-themes-and-contrast) · [4 Accessibility](#4-accessibility) · [5 Components](#5-components) · [6 Motion](#6-motion) · [7 Copy and tone](#7-copy-and-tone) · [8 Extension points](#8-extension-points) · [9 Test hooks](#9-test-hooks) · [10 Layout and navigation](#10-layout-and-navigation)

---

## 1. Concept

**The River.** A task is a leaf on calm water. Today is the stretch of water in front of you. A task that needs a fresh look drifts into a quiet eddy. Focus narrows to one leaf. A finished task becomes a pebble.

The story lives only in shape, colour, motion and words. It never adds a step, a screen or a counter.

Design choices, and why they are not the defaults:

- **Palette.** A river at dusk: deep plum paper, coral for actions, spring green for living leaves, amber kept for XP and things found. Not cream and terracotta, and not near-black with an acid accent.
- **Type.** Newsreader for headings only. Atkinson Hyperlegible Next for everything else, chosen for legibility. Lexend is the optional dyslexia-friendly body face.
- **Structure.** Tasks are marked by leaves, not bullets or numbers. The eddy is a tinted pocket, not a bordered card. No uppercase eyebrows, no middle-dot strings, no arrows in buttons, no red anywhere.
- **One motion moment.** A completed leaf drifts off the list. Everything else is still, or changes in place.

## 2. Tokens

Tokens are CSS custom properties on `:root` in `src/app/globals.css`. Components use tokens only. A value is never hard-coded in a component (the few exceptions are the Focus leaf and the offline page, which must work before CSS loads).

### 2.1 Colour (dusk, the default)

Chosen by the owner on 23 December 2026, replacing the teal palette. The owner changed its salmon accent to lagoon aqua on 24 December 2026. The values below are what everyone sees; the dimmer-day variant in `:root` uses the same names.

| Token              | Value     | Use                                   |
| ------------------ | --------- | ------------------------------------- |
| `--paper`          | `#1d1528` | page background                       |
| `--surface`        | `#2a1f39` | panels, fields, sheets, navigation    |
| `--eddy`           | `#382950` | the eddy and secondary buttons        |
| `--ink`            | `#f4ecf5` | main text                             |
| `--ink-soft`       | `#c3b3cc` | secondary text                        |
| `--river`          | `#6fe7dc` | primary action, links, selection      |
| `--river-contrast` | `#062b2c` | text on `--river`                     |
| `--river-wash`     | `#25425a` | hover and current-item background     |
| `--moss`           | `#c9e08a` | live leaves                           |
| `--pebble`         | `#f0bd8f` | done pebbles, the task note line      |
| `--glow`           | `#ffc861` | XP, levels and finds only             |
| `--track`          | `#46365a` | the empty part of a progress bar      |
| `--line`           | `#4b3b5c` | hairlines                             |
| `--control-line`   | `#9682a6` | field and control borders             |
| `--focus`          | `#ffffff` | keyboard focus ring                   |
| `--loader-far`     | `#7a6cc4` | the far wave in the loading animation |

**Daylight** is the second palette, added by the owner's request on 23 December 2026: pale sky page, white panels, blue actions, sunny yellow secondary buttons, green meadows and a coral paper boat. It is the one bright theme and overrides the earlier dim-background rule only when someone chooses it. The top bar button (`palette-toggle`) switches it, the choice is kept on the device with the other display preferences, and it is applied as `data-palette="daylight"` on `<html>` before first paint. Its values are in `globals.css` section 2b and `river.module.css`. Use `--glow-text`, never `--glow`, for amber text.

### 2.2 Type

| Token                      | Value                                                     | Use                                   |
| -------------------------- | --------------------------------------------------------- | ------------------------------------- |
| `--font-display`           | Newsreader (`--font-newsreader`)                          | h1, h2 headings and the focus step    |
| `--font-body`              | Atkinson Hyperlegible Next (`--font-atkinson`)            | everything else                       |
| `--font-body` (dyslexia)   | Lexend (`--font-lexend`)                                  | when the dyslexia-friendly font is on |
| `--text-xs` … `--text-3xl` | 0.8125 · 0.9375 · 1.0625 · 1.1875 · 1.4 · 1.75 · 2.25 rem | scale (base body 1.0625 rem)          |
| `--leading-body`           | 1.55 (1.7 in dyslexia mode)                               | body line height                      |
| `--leading-heading`        | 1.2                                                       | headings                              |

All sizes are `rem`, so the browser's text size and the in-app text size scale everything. Headings use the display face at weight 500. Labels are sentence case.

### 2.3 Space, shape, touch, layout

- Spacing on a 4 px base: `--space-1` (4 px) to `--space-12` (48 px). Only these values are used.
- Radius: `--radius-sm` 10 px (fields), `--radius` 16 px (rows, notices), `--radius-lg` 24 px (cards, sheets), `--radius-pill` (buttons, choices, leaves' hit areas).
- `--touch` 44 px: no tap target is smaller.
- Layout: `--content-max` 40 rem for the reading column, `--nav-height` 4.25 rem for the bottom bar, `--rail-width` 15 rem for the wide-screen rail. Wide-screen layout starts at 60 rem.

### 2.4 Motion tokens

`--ease-calm: cubic-bezier(0.2, 0.7, 0.2, 1)`, `--dur-quick: 160ms`, `--dur-drift: 520ms`. Both durations become `0ms` when less motion applies (section 4). See [6 Motion](#6-motion).

## 3. Themes and contrast

- **Light** is the default. **Dark** follows the system setting (`prefers-color-scheme: dark`), with the same token names.
- `:root[data-theme="dark"]` exists as a manual override hook for later use. The app does not expose a theme switch today (the brief asks for system-following).
- The dark values are the table in 2.1.

Contrast is measured by `src/ui/workspace/contrast.test.ts` from the values in `globals.css`. The table below was measured before 23 December 2026, on the first palette.

| Pair                                  | Light | Dark  |
| ------------------------------------- | ----- | ----- |
| ink on paper                          | 13.35 | 14.71 |
| ink-soft on paper                     | 6.92  | 8.84  |
| ink-soft on eddy                      | 6.00  | 7.39  |
| river (link text) on paper            | 6.18  | 8.92  |
| river-contrast on river (button text) | 7.01  | 9.18  |
| river on river-wash (active nav)      | 5.36  | 6.16  |
| pebble (task note) on surface         | 4.55  | 8.52  |
| moss (leaf) on surface                | 5.57  | 8.54  |
| focus ring on paper                   | 7.68  | 11.60 |

Every text pair is at least 4.5:1. Non-text indicators (leaf states, focus ring) are at least 3:1. The lowest text pair is pebble on light surface (4.55:1); do not use pebble for text smaller than the task note line without re-checking.

## 4. Accessibility

Mechanisms, all on this device (localStorage, see `src/ui/a11y/prefs.ts`) and applied as attributes on `<html>` before first paint (inlined boot script in `src/app/layout.tsx`):

| Need                   | Mechanism                                                                                                                      | Attribute / token                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| Reduced motion         | Respects the system setting always (CSS `prefers-reduced-motion`). An in-app "Less motion" control forces the same.            | `data-motion="less"`                   |
| Text size              | Standard, Larger (112.5%), Largest (125%) of the root size. Every size is rem, so it also follows the browser's own text size. | `data-text-size="larger" \| "largest"` |
| Dyslexia-friendly font | Lexend body text, letter and word spacing slightly wider, line height 1.7.                                                     | `data-font="dyslexia"`                 |

Embeddable controls (the Frontend AI agent places them in its Settings; the stub Settings page already shows them): `AccessibilityControls` in `src/ui/a11y/controls.tsx`, which bundles the three choices, or the same three choices can be placed on their own.

Other baseline rules, enforced in code:

- **Keyboard.** Every control is a native button, link, input or dialog. Focus is always visible (`:focus-visible`, 3 px focus ring, 3 px offset). A skip link is the first focusable element. Sheets are native `<dialog>` elements, so focus is trapped and Escape closes them.
- **Screen readers.** Landmarks: the rail or bottom bar is `nav`, the content is `main`, the rail is `aside`. Headings are in order (one h1 per screen). Task checkboxes are `role="checkbox"` with the task title in the label. Dynamic changes are announced in live regions: toasts (`role="status"`, or `alert` for problems), the offline line, the sync line, and the timer's end.
- **Touch.** Every tap target is at least 44 px.
- **Colour.** Meaning is never carried by colour alone: completion is a pebble shape, in-progress is a filled leaf, and text labels say what things are.

## 5. Components

All in `src/ui/`. Client components are marked `"use client"`. Icons are inline SVG (`icons.tsx`), decorative (`aria-hidden`).

| Component                                                           | File                                | Purpose                                                                           |
| ------------------------------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------- |
| `Button` (`primary`, `quiet`, `line`, `soft`; `small`)              | `primitives.tsx`                    | every button                                                                      |
| `IconButton`                                                        | `primitives.tsx`                    | icon-only control, always with an `aria-label`                                    |
| `TextField`, `TextAreaField`, `SelectField`                         | `primitives.tsx`                    | labelled fields; the hint sits behind a "?" beside the label                      |
| `ChoiceGroup`                                                       | `primitives.tsx`                    | a radio group styled as pills (energy, priority, kind)                            |
| `ToggleField`                                                       | `primitives.tsx`                    | a labelled switch; `hint` is behind "?", `note` always shows (consent)            |
| `Sheet`                                                             | `primitives.tsx`                    | a native dialog with a river scene on top and one main button                     |
| `ScreenTitle`, `EmptyState`, `Notice`, `LoadingLine`                | `primitives.tsx`                    | screen furniture                                                                  |
| `ToastProvider`, `useToast`                                         | `toast.tsx`                         | short messages with optional Undo; at the top on Today on a phone, clear of Start |
| `Leaf`, `LeafCheck`                                                 | `leaf.tsx`                          | the leaf drawing, and the ring that finishes a task                               |
| `TaskRow`                                                           | `tasks/task-row.tsx`                | a task in any list: picture, words, "+ Today", ring, and swipes on a touch screen |
| `TaskCardProvider`, `useTaskCard`, `TaskLink`                       | `tasks/task-card.tsx`               | a task opens as a card over the screen; the link still works in a new tab         |
| `TaskPicture`, `HabitPicture`, `HelpedPicture`, `Weather`, `Island` | `art/pictures.tsx`                  | the drawings. `picture-kind.ts` picks a task's picture from its title             |
| `DayPicture`, `EnergyPicture`, `TimePicture`, …                     | `art/tools.tsx`                     | pictures for a task's details                                                     |
| `Bloom`                                                             | `art/bloom.tsx`                     | the flower that opens when something is finished (900 ms, still with less motion) |
| `EntryComposer`                                                     | `journal/entry-composer.tsx`        | the writing box that saves itself                                                 |
| `TidyButton`                                                        | `ai/tidy-button.tsx`                | "Tidy up" and "Bring my text back" under a writing box                            |
| `QuickPlan`                                                         | `quit/quick-plan.tsx`               | a quitting plan in two taps                                                       |
| `RecurrenceEditor`                                                  | `tasks/recurrence-editor.tsx`       | never / every day / every few days / weekdays / monthly                           |
| `FreshLookActions`                                                  | `fresh-look/fresh-look-actions.tsx` | reschedule, break down, snooze, let go                                            |
| `TodayRiver`                                                        | `today/today-river.tsx`             | the whole of Today: leaves, the leaf card, the free place, the boat               |
| `Bank`                                                              | `today/bank.tsx`                    | "Start: {task}" and at most one hint, the most useful next thing                  |
| `OldTasksSheet`                                                     | `today/eddy.tsx`                    | "Old tasks", one at a time                                                        |
| `PlanSheet`                                                         | `today/plan-sheet.tsx`              | picking today's tasks by hand. "Fill my river" is `today/fill-river.ts`           |
| `ReflectionSheet`                                                   | `today/reflection-card.tsx`         | the evening journal invitation                                                    |
| `Tile`                                                              | `primitives.tsx`                    | a large tappable choice inside a sheet                                            |
| `TooltipLayer`, `HelpTip`                                           | `tooltip.tsx`                       | the one tooltip (`data-tip` on any element) and the "?" button                    |
| `QuickAddProvider`, `useQuickAdd`                                   | `shell/quick-add.tsx`               | the Add sheet                                                                     |
| `AppShell`                                                          | `shell/app-shell.tsx`               | top bar, navigation, offline and sync line                                        |
| `AccessibilityControls`                                             | `a11y/controls.tsx`                 | text size, dyslexia font, less motion                                             |
| `SignOutButton`                                                     | `sign-out-button.tsx`               | sign out and clear the device's copies                                            |

**Few words.** Screens show only what is needed to act. An explanation goes behind `HelpTip`, and an icon-only control has a `data-tip`. What someone agrees to share, and medical or urgent help wording, always stays visible.

**Surfaces.** Cards (`.fz-card`) use the surface colour and no border. The eddy (`.fz-eddy`) uses the eddy colour. Lists are plain rows separated by space, not boxes. No drop shadows except the sheet and toast shadow.

## 6. Motion

- **One orchestrated moment:** finishing a task opens a flower where its leaf was and sends out two rings (900 ms), while the change is already being saved. Nothing has to be dismissed. If the change fails, the leaf returns and a calm message appears.
- **Entrance:** each main screen fades in once (`fz-stream-enter`). Nothing animates on every card.
- **Sheets** rise slightly on open (`--dur-quick`).
- **Focus screen:** the boat moves only as far as the time that has passed. The minutes are written below it, and `role="timer"` says them exactly.
- **Rules:** motion answers a person's action or appears once. No looping animation outside the Focus leaf (none in use). Nothing that moves is required to understand the screen. With less motion, every duration is `0ms` and the drift is a plain change.

## 7. Copy and tone

Voice: warm, brief, calm. Plain verbs, sentence case, no exclamation marks in normal copy. Never scolding, never guilt, never the word **overdue** or a day count of lateness. XP, levels and active days use encouraging, neutral copy; gaps never trigger warnings or loss language. River decorations remain understandable without motion.

**Vocabulary (use these, keep them consistent):**

| Situation                              | Words                                                                                                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Task completed                         | "Done." (repeating: "Done for this time.")                                                                                                                                                  |
| Task reopened                          | "Reopened."                                                                                                                                                                                 |
| Saved                                  | "Saved."                                                                                                                                                                                    |
| Task added                             | "In your tasks." or "Added to {project}"                                                                                                                                                    |
| Fresh-look reasons                     | "It was planned for an earlier day." and "It has been quiet for a while."                                                                                                                   |
| Suggestion reasons                     | "Due today" (also used for past dates, never as a failure), "Due soon", "Already in progress", "Important", "Not touched for a while"                                                       |
| Repeating task that keeps being missed | "This one has been quiet for a while. Adjust it or pause it?"                                                                                                                               |
| Offline                                | "You're offline. Today still opens from this device, and anything you add waits here."                                                                                                      |
| Saved on this device                   | "Saved on this device. It will arrive when you're back online."                                                                                                                             |
| Action buttons                         | Plain words for what happens: "Start", "Fill my river", "Plan my day", "Save plan", "Old tasks", "Rewards", "Park it", "Let it go". The river is in the drawings, never in a button's words |

Failure copy comes from the API's calm `message` (see `foundation.md` section 6) or from the offline wording above. Errors are never red and never apologise at length.

Dates are written as "Today", "Tomorrow", "Wed 11 Nov", with the year only when it is not this year. Times are "5:00 pm".

### The river

`src/ui/river` is the one drawing of the river, shared by Today and Focus. `course.ts` holds the geometry (a wide course, and a tall one for narrow or side-by-side layouts), `river-art.tsx` the landscape, `finds.tsx` the fourteen unlockable drawings, used both in the scene and as collection tiles. Its colours are the `--world-*` tokens in `river.module.css`, separate from the interface tokens.

The scene is decoration plus ordinary buttons. Today is one screen, and all of it happens on the river. Each task is a numbered leaf with its title beside it; tapping one opens a small card there (Start, Done, move, Open, take off). `labelSpots` in `course.ts` places the titles so that none covers a leaf or another title. "Choose" in the bar below the river opens the plan sheet (on an empty river, the one button on it does). On a phone that bar stays pinned above the bottom navigation. Titles also keep off the scenery where they can. Under 30 rem, buttons that share a row fill its width. The sun turns moonlight on and off. On Focus the boat's position repeats the timer. `--glow` is reserved for XP and things found.

### The water

Every page sits in one body of water (`src/ui/water`), chosen by the owner on 23 December 2026. It is a WebGL2 canvas behind the content, loaded after the page is usable; without WebGL the page keeps a plain gradient. On Today it also fills the drawn river, and the page goes below the waterline under the scene. Its colours are the `--water-*` tokens (six-digit hex only).

- Content floats in see-through panels: use `--panel`, `--panel-eddy` and `--panel-wash` for cards and lists. Dialogs, fields and menus stay solid with `--surface`.
- It moves by default and ripples under the pointer; completing a task sends out one wide ring (`splash()`). This replaces the "no looping animation" rule in section 6 for the water only. Reduced motion, "Less motion" and the "Moving water" choice each make it a still picture.
- `shoreAt` in `course.ts` and `shore` in `shaders.ts` draw the same line. Change both.

## 8. Extension points

Seven named slots in use (`src/ui/extensions/slots.tsx`) and one service-worker hook. Each has a manual alternative, so the app is complete with nothing plugged in.

**Usage contract.** `<ExtensionSlot name="…" fallback={…}>{enhancement}</ExtensionSlot>`. When children are given they replace the fallback. When not, the fallback (or nothing) shows. The slot's wrapper is `display: contents` and adds no layout. Components that fill a slot receive their own props; the host screen decides where the slot sits.

| Slot name               | Where it renders                                      | Filled by                                               | Manual alternative (fallback)                               |
| ----------------------- | ----------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------- |
| `global-assistant`      | top bar, beside Add (persistent)                      | Frontend AI: chat entry and panel                       | nothing (no entry point)                                    |
| `plan-day-proposal`     | top of the plan sheet                                 | Frontend AI: AI-ranked 3–5 items with reasons           | the rules-based suggestions shown below it                  |
| `task-assist`           | Focus (under the step) and task detail (under Steps)  | Frontend AI: "I'm stuck", break down                    | nothing; the manual steps section and options remain        |
| `fresh-look-assist`     | inside the fresh-look sheet, above the manual options | Frontend AI: AI help options                            | the manual options (reschedule, break down, snooze, let go) |
| `reflection-prompt`     | the reflection card, replacing the plain wording      | Frontend AI: AI-worded prompt                           | "A line or two is plenty. Or skip it. Either is fine."      |
| `notifications-section` | Settings, "Time and alerts"                           | Nudges: notification settings (mute, quiet hours, push) | nothing                                                     |
| `task-detail-mute`      | task detail, near the end                             | Nudges: per-task mute                                   | nothing                                                     |

Notes for the fillers:

- Slots are rendered by the shared screens, so a filler edits the one component that owns the slot and nothing else.

### 8.1 Service worker push hook (`service-worker-push-module`)

`public/sw.js` is the core worker: caching, offline navigation, and the cache clear on sign-out. It does not contain push or notification code.

To add behaviour, the Nudges agent:

1. Puts a classic script in `public/sw/modules/`, for example `push-handler.js`. The script adds its own listeners at top level (`self.addEventListener("push", …)`).
2. Adds the path to the `FLOWZONE_SW_MODULES` array in `public/sw/modules/index.js`.

`sw.js` never changes. The modules run inside the worker, cannot use the DOM, and must not log personal content.

### 8.2 Offline and sync contracts (for other agents)

- **Capture queue** (`src/ui/offline/capture-queue.ts`): `saveCapture({ text } | { fields } | { entry })` keeps a task or a journal entry on the device, tagged with the owner. An optional `clientRequestId` reuses the id of a failed attempt. `flushCaptures()` sends each item with its request id. `setCaptureOwner(id)` is called by the shell.
- **Today snapshot** (`src/ui/offline/snapshot.ts`): the last Today, shown read-only when the network is gone.
- **Sign-out** clears the device's captures, the Today snapshot and the cached pages (`SignOutButton`).

## 9. Test hooks

Use these, and the accessible roles and names, in tests. Stable `data-testid` values:

| Hook                                                                                                                                                                                                                                                                                                                     | Element                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- |
| `quick-add-button` (wide screens), `quick-add-sheet`, `quick-add-form`, `quick-add-input`, `quick-add-title`, `quick-add-project`, `quick-add-date`, `quick-add-time`, `quick-add-priority`, `quick-add-save` (the filled button), `quick-add-today`, `quick-add-later`, `quick-add-journal`, `quick-add-details-toggle` | Add                             |
| `nav-today`, `nav-tasks`, `nav-add` (phones), `nav-journal`, `nav-quit`, `nav-settings` (the gear)                                                                                                                                                                                                                       | navigation                      |
| `offline-line`, `sync-line`, `toasts`                                                                                                                                                                                                                                                                                    | shell status                    |
| `today-plan`, `plan-task`, `leaf-card`, `leaf-done`, `river-fill`, `plan-open`, `plan-sheet`, `plan-option`, `plan-confirm`, `plan-energy`, `plan-more`, `start-next`, `level-meter`                                                                                                                                     | Today and the plan              |
| `eddy`, `fresh-look-actions`                                                                                                                                                                                                                                                                                             | old tasks                       |
| `reflection-card`, `reflection-sheet`                                                                                                                                                                                                                                                                                    | reflection                      |
| `task-list`, `task-row`, `task-row-check`                                                                                                                                                                                                                                                                                | the Tasks screen                |
| `project-new`, `project-name-input`, `project-add`, `project-more`, `project-delete`, `project-delete-confirm`                                                                                                                                                                                                           | projects                        |
| `task-card`, `task-title`, `task-tile-date`, `task-tile-project`, `task-tile-energy`, `task-tile-estimate`, `task-tile-priority`, `task-chooser`, `task-done`, `task-today`, `task-steps`, `step-input`, `step-add`, `step-check`, `task-journal`, `task-delete`, `task-delete-confirm`                                  | task card and page              |
| `repeat-editor`, `repeat-kind`, `repeat-interval`, `repeat-days`, `repeat-day-of-month`, `repeat-paused`                                                                                                                                                                                                                 | repeat settings                 |
| `focus-screen`, `focus-step`, `focus-done`, `focus-next`, `focus-next-task`, `timer-start`, `timer`, `focus-more`, `focus-thought`, `focus-sound`, `park-input`, `park-save`                                                                                                                                             | Focus                           |
| `entry-body`, `mood-sun` (and the others), `entry-done`, `tidy`, `tidy-undo`, `weather`, `journal-list`, `entry-delete`, `entry-delete-confirm`                                                                                                                                                                          | journal                         |
| `quit-type-{type}`, `quit-goal`, `quit-fully`, `quit-reduce`, `quit-limit`, `quit-carried`, `quit-label`, `quit-plan-save`, `quit-plans`, `quit-plan-form`, `quit-reasons`, `quit-check-in`, `quit-free`, `quit-slip`, `quit-moment-sheet`, `quit-total`, `quit-tally`, `quit-patterns`, `quit-today`                    | quitting support                |
| `urge-button`, `urge-clock`, `urge-passed`, `urge-after`, `urge-written`, `helped-{answer}`, `help-country`, `help-lines`, `call-contact`                                                                                                                                                                                | riding out an urge, urgent help |
| `first-run-sheet`, `first-run-task`, `first-run-add`, `first-run-skip`, `first-run-save`                                                                                                                                                                                                                                 | first visit                     |
| `accessibility-controls`, `palette`, `text-size`, `dyslexia-font`, `less-motion`                                                                                                                                                                                                                                         | accessibility controls          |
| `sign-in-google`, `sign-out`, `sign-out-confirm`                                                                                                                                                                                                                                                                         | sign-in and sign-out            |
| `[data-slot="<name>"]` with `data-filled="true                                                                                                                                                                                                                                                                           | false"`                         | every extension slot |

## 10. Layout and navigation

- **Phone (below 60 rem):** sticky top bar (logo, search, the global-assistant slot, a gear for Settings), a single column, and a fixed bottom bar: Today, Tasks, a raised Add in the middle, Journal, Quit. Each has a visible label.
- **Wide screens (60 rem and up):** a left rail with the same four places, and the content in a centred reading column (40 rem). The bottom bar is hidden and Add is in the top bar. The rail holds the one-tap log out button; it asks first only when something has not been sent yet.
- **Add** is always on screen. Type anything, then tap where it goes, and that tap saves it: Today (the river), Later (Tasks, or the project that is open) or Journal. A later date in the words takes the place of Today and Later. Enter uses the filled button: Today on the Today screen, Later elsewhere. The deterministic parser reads the words, and Details corrects them.
- **Start** is the main button of Today. It opens Focus for the next task, and opening Focus starts the timer. On a phone it stays above the bottom bar and must never cover the first leaf: the shorter the phone, the more sky the river gives up (`--into-sky`), and the hint stands in that sky.
- **A task** opens as a card over the screen you are on. `/tasks/{id}` shows the same thing as a page, for links from outside. Each change saves itself, with Undo in the message. Rare actions wait under More.
- **Focus** is not in the navigation. It opens from a task (Start). Done and Pause are its only main buttons; the rest is behind "…".
- **Settings** shows one group at a time: Look, River, Assistant, Time and alerts, Account. The address names the group (`/settings#assistant`) or a section inside it (`/settings#chatgpt-title`).
- **Old addresses** `/inbox` and `/projects` lead to `/tasks`.
- **Alignment:** text is left-aligned and ragged-right. Nothing is justified or centred, except the Focus screen, which is centred by design.
- **Line length:** prose stays within the reading column (40 rem), under about 80 characters.
</content>
