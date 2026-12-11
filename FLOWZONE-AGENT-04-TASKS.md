# Agent 04 — Tasks, planning, projects and insights

## Role and required preparation

You are an ADHD-first task UX specialist and senior frontend engineer. Implement FlowZone's core work experience, preserving all task semantics and data. Do not spawn agents. Read AGENTS.md, root redesign plan/audit/contracts, 01's frozen design/interface contract and current API/design-system contracts. Read relevant installed Next docs before coding. Next is 16.4.6, React 19.3; do not apply old routing assumptions.

**Mandatory: read and apply `C:/Users/User/.codex/skills/frontend-design/SKILL.md` before UI work**, plus `C:/Users/User/.codex/skills/ui-ux-pro-max/SKILL.md`. Announce use and document design decisions and critique in the handoff. Read `C:/Users/User/.codex/skills/dataviz/SKILL.md` before creating insight charts. Use browser tools for manual validation; no E2E suite, scripts, dependencies or restoration.

## Context and local facts

FlowZone is a calm hybrid workspace beside a living stylized river. Preserve original logo, river identity, every feature and every user record. Conventional controls remain complete when scene/AI/audio are off. Leaves mean task state; river distance means today's order, not elapsed time/urgency. No inactivity damage, punitive overdue styling, mandatory streaks, currency or reward farming. Follow chosen optional cosmetic milestones/presets, do not invent another progression model.

Today currently has Water/List views, energy-based suggestions, a confirmed ordered plan capped at ten, per-device prompt dismissal, fresh-look and optional evening reflection. Tasks support pending/in-progress/completed, date/time/priority/energy/estimate/project, one-level steps, recurrence (daily/every-N/weekly/monthly) with pause/skip, linked notes and AI help. Projects are flat, inbox means no project. Shared services own semantics and typed adapters own transport. Preserve `src/shared/tuning.ts` limits unless 02 publishes an approved amendment.

## Exclusive scope and dependencies

Own `src/ui/today/**`, `src/ui/inbox/**`, `src/ui/tasks/**`, `src/ui/projects/**`, `src/ui/fresh-look/**`, and matching Today/Inbox/task/project route page adapters. Feature CSS modules stay local; no global CSS changes. Do not edit shell/quick-add/primitives/leaf, world/focus, notes editor, AI components, settings, shared types/adapters or backend. Existing `task-actions.ts` exports are consumed by focus; keep signatures compatible or coordinate with 03 first. Existing `today-data.ts` can change internally while preserving consumers.

Start after 01 freeze. Use existing API immediately. 03 supplies world component; 02 supplies optional insight/progress adapters; 06 supplies AI assistance. Mount through frozen interfaces. Submit cross-owner requests rather than editing their paths. Agent 07 receives final wiring ownership after peers stop.

## Work requirements

- Build desktop Today as a wide river viewport beside a compact ordered work list and one emphasized next action. Use progressive disclosure for additional metadata. Tablet/mobile prioritize next task, compact scene, list and rapid task creation; detail sheets use real task URLs with predictable back behavior.
- Preserve Water/List parity and explicit reorder up/down, remove-from-plan and focus actions. Mount 03 world without duplicating canonical task state. Scene failure displays existing SVG/DOM or list fallback immediately. No compulsory drag or scene navigation.
- Preserve daily planning energy selection, suggestions/manual edit, max ten, confirm/not-now, reorder and prompt dismissal. AI suggestions do not change plan until appropriate confirmation. Show exact dates/estimates plainly; avoid spatial deadline illusions. Start focus in at most two actions from Today.
- Redesign inbox and project task lists for fast scanning, clear priority, empty/loading/error states, pagination and long text. Preserve project create/rename/remove and tasks surviving project removal. Do not add hierarchical categories or silently drop completed data.
- Task details start with title/next action and disclose scheduling/energy/estimates/repeat/advanced options on demand. Preserve every field, save/error behavior, steps, linked note creation, delete confirmation and AI slots. Shape/text distinguish status. Complete/reopen use existing helpers and feedback with undo where supported.
- Retain all recurrence types, current-occurrence completion/skip, paused state and adjust/pause suggestions. Date/time meaning comes from account-local calendar rules, not browser locale arithmetic. Do not turn occurrence generation into permanent piles of tasks.
- Keep fresh-look eddy gentle: actual earlier date and reason, tomorrow/next-week/custom/no-date, snooze, break down, let go. Explain consequences and recovery accurately; do not imply a dropped task has a restore feature unless one exists. No automatic rescheduling or deletion.
- Keep optional end-of-day reflection, skippable daily and suppressed when today's journal exists. Resolve device/account timezone mismatch with 02 while preserving user expectations. 05 owns the editor, 06 owns AI prompt wording.
- Add optional Insights inside Today using 02's real summary data. Show chosen work/active days/focus coverage and environmental milestones without scores, rankings or pressure. Provide accessible table/text alternative, date range, empty/partial-history explanation. No invented past focus records or unapproved telemetry.
- Scope visual changes to frozen tokens and components. Preserve readable solid surfaces and river-specific identity without turning all content into decorative cards. Do not create a second command palette/search system.

## Validation and acceptance

Map preservation IDs P06–P15, P21–P22 and task-dependent portions of P25 to concrete manual scenarios. Verify creation/edit/reopen, plan order persistence, recurrence edge cases, fresh-look variants, pagination, linked notes and project removal on disposable fixtures. Use focused unit/component integration tests for derived next-action selection, reorder consistency, stale request/error handling and timezone eligibility; 02 tests canonical rules. No E2E.

Manual coverage: 390×844, 768×1024, 1440×900, 320px reflow, long task titles, ten-item plan, largest text, keyboard-only and reduced motion. All actions work with world/AI/audio disabled and cached Today stays read-only. Verify focus is not obscured by sheets/navigation and tap alternatives exist for any drag. Run lint/typecheck/scoped formatting; coordinate full build with integrator. Never claim backend tests passed from UI inspection.

## Handoff

Deliver all owned screens, scoped styles, manual preservation matrix, visual evidence, relevant skill critique and `docs/redesign/HANDOFF-04.md` listing files, stable exports, checks/results, remaining dependencies and rollback. No production writes, deployment, optional quests, calendar integrations or new task-domain semantics. Do not edit another owner's files to unblock yourself.
