# FlowZone

A calm personal productivity app for people with ADHD or focus struggles. Tasks come first. A journal, support for quitting a habit and an optional AI assistant stand beside them. Nothing is ever a red alarm, and nothing shames you for a day that went differently.

FlowZone is an installable, mobile-first web app. It is English only, has light and dark themes, and is open source under the [MIT licence](LICENSE). You can self-host it with your own Google account and database.

## Principles

- **Calm, never guilt-inducing.** No "overdue", red states, or missed-day warnings. XP, levels and river finds celebrate work and never take anything away after a gap. They can be switched off in Settings. A task you have not touched for a while is simply offered again, gently.
- **Low friction.** Type a thought in plain language from anywhere, then tap where it goes: today, later or your journal.
- **Tasks are the foundation.** Everything else is there to help them, not to compete with them.
- **AI is opt-in.** Four switches, all off by default. With everything off, FlowZone is a normal todo app: no AI surface appears at all.
- **Your data is yours.** Sign-in is closed to the addresses you list. Export everything, or delete your account and all data, at any time.
- **Works offline.** Adding works without a connection and is sent exactly once when you are back. Today opens from a saved copy.

## Features

- **Add** from anywhere, with plain-language input (`Call Sam tomorrow at 5pm #Work !high`). Every field can be corrected before saving.
- **Tasks** on one screen, with every **project** drawn as an island that gets greener as its tasks are finished. Tap an island to see only its tasks.
- **Task cards** that open over the list and save themselves: due dates and times, priority, energy, time estimates, steps (one level), repeating schedules (daily, every few days, weekly, monthly, pausable). On a phone, swipe right to finish and left to put a task on today.
- **Today**: a river with a few tasks on it. "Fill my river" picks 3 to 5 in one tap; any of them can be swapped or taken off.
- **Focus mode**: one task and its current step. A boat crossing the river is the timer. "Park a thought" saves a journal entry linked to the task.
- **Falling behind, gently**: "Old tasks" shows one task at a time with simple options (today, tomorrow, next week, no date, into steps, let it go). A repeating task that you skip is not piled up; after a few skips it asks whether to adjust or pause it.
- **Journal**: write right on the screen and it saves itself, with the day's weather as an optional mood. Entries can be linked to a task, a project or a quitting plan. "Tidy up" fixes the structure and spelling of your own text, and one tap brings your words back.
- **Quitting support**: stop something or cut it down, with a total of free days that only goes up, a way through an urge, patterns, reminders you choose, and urgent help by country. It is support, not medical treatment.
- **Nudges** (optional): gentle reminders, at most three a day, quiet at night, and each one says why. You can mute or snooze a task's nudges. Notifications arrive on devices you allow.
- **AI assistant** (optional): a chat that can add and plan tasks, write journal entries and break tasks into steps. Small changes apply at once with undo. Anything bigger (deleting, bulk completion, moving more than three items) waits for your yes. A profile of things that matter to you is only ever changed by you.
- **Settings**: quiet hours, time zone, text size, a dyslexia-friendly font, less motion, export, and account deletion.
- **Accessibility**: keyboard use, visible focus, reduced motion, large text, and automated checks on every screen in both themes.

## Quick start

For a full walkthrough (Google sign-in, database, deployment, keys), read **[docs/setup.md](docs/setup.md)**.

```bash
npm install
cp .env.example .env.local      # then fill in the values (see docs/setup.md)
npm run db:migrate
npm run dev                     # http://localhost:3000
```

Run the tests with a local test database (see [docs/testing.md](docs/testing.md)):

```bash
E2E_DATABASE_URL="postgresql://…/flowzone_test" npm run test:e2e
```

## Documentation

| Document                                               | For                                             |
| ------------------------------------------------------ | ----------------------------------------------- |
| [docs/setup.md](docs/setup.md)                         | setting up, running and deploying your own copy |
| [docs/architecture.md](docs/architecture.md)           | how the parts fit together                      |
| [docs/testing.md](docs/testing.md)                     | running and writing the Playwright suite        |
| [CONTRIBUTING.md](CONTRIBUTING.md)                     | conventions and how to send a change            |
| [docs/qa/coverage.md](docs/qa/coverage.md)             | which requirements the tests cover              |
| [docs/qa/defects.md](docs/qa/defects.md)               | known issues and their owners                   |
| [docs/qa/push-checklist.md](docs/qa/push-checklist.md) | the checks that need a real phone               |
| [docs/contracts/](docs/contracts/)                     | the rules each part is built to                 |

## Status

FlowZone is an early version. Some checks need real devices and real accounts before it is considered finished; they are listed in the defect log and the push checklist, not hidden.

## Licence

MIT. See [LICENSE](LICENSE).
