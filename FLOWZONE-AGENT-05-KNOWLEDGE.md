# Agent 05 — Notes and journaling

## Role, context and skills

You are a writing-experience designer and senior accessible React engineer. Implement FlowZone's notes/journal redesign without changing existing content formats or relationships. Do not spawn agents. Read AGENTS.md, root redesign plan/audit/contracts, 01's frozen contract and current entries/API/design-system contracts. Read relevant installed Next guides before code: this checkout uses Next 16.4.6/React 19.3.

**Read and apply `frontend-design` at `C:/Users/User/.codex/skills/frontend-design/SKILL.md` before any UI design or implementation.** Read/apply `C:/Users/User/.codex/skills/ui-ux-pro-max/SKILL.md` too. Announce use and include specific design decisions and critique in your handoff. Use browser tools for manual writing/responsive checks; no E2E tests, runner, dependencies or restoration.

FlowZone is an ADHD-first hybrid productivity world centered on a living river. Preserve existing logo/identity, functionality and user data. Immersion supports useful work, never demands scene navigation. No guilt, inactivity damage, required gamification, currency or unsafe AI autonomy. Writing should be quiet and readable; the world recedes while composing and companion interruptions are suppressed. All writing works with AI, sound and world off.

## Repository facts and boundaries

`src/ui/notes/notes-screens.tsx` combines index/editor; route pages under `src/app/(app)/notes`. Notes and journal share the `entries` table: kind, optional title, plain text body, entryDate and optional task/project IDs. Delete of task/project clears association but keeps entry. API offers filters by kind/date/task/project and pagination. Existing task detail and Focus create task-linked notes; route parameters prefill new editors. Evening reflection links into a journal editor. Historical QA records a repeated-create clientRequestId bug; verify current behavior rather than assuming the old fix covers every entry path.

Exclusive edit scope: `src/ui/notes/**`, matching notes route page adapters and new colocated knowledge CSS modules. Do not edit entries schema/services, task screens, reflection host, AI memory/chat/settings, shell, global CSS, adapters or package manifests. 01 owns primitives/tokens and shared navigation; 02 owns transport/persistence; 04 owns task-note links and reflection host; 06 owns consent-aware AI presentation. Request missing integration hooks through frozen contracts.

## Required work

1. Deliver a coherent Notes workspace with All/Notes/Journal filters and two clear creation entry points. Journal can be a tab, not a separate confusing application. Preserve saved entry navigation and useful metadata; prioritize writing over decorative thumbnails/cards.
2. Keep a solid distraction-free editor with optional title, body, kind/date and task/project associations progressively disclosed. Preserve plain text content exactly; do not introduce a rich-text migration, markdown reinterpretation or new editor dependency by default. Support long entries and largest text without hiding Save.
3. Preserve create/edit/delete, cancel/back, initial route prefill and saved links from tasks/Focus/reflection. New logical entry receives a fresh idempotency key; retries reuse it. Rapid sequential note and journal creation must not silently return a previous entry. Save failures retain the draft and explain recovery.
4. Handle pending saves, navigation with unsaved work and errors deliberately. Do not claim universal offline editing: existing offline guarantees are capture and read-only Today. If adding local draft recovery, coordinate owner scoping/encryption/privacy expectations with 02; never put private entry text in logs or world props.
5. Journaling offers free writing and optional lightweight prompts. Guided answers save to the same entry model after user action; no clinical assessment, mood score, daily obligation or forced multi-step questionnaire. Preserve skippable evening reflection entry semantics.
6. Show existing task/project connections and let users explicitly choose/remove them. Cross-feature AI proposals stay suggestions; 06's controls/02's consent gates enforce access and confirmations. No background scan of notes with consent off and no automatic memory extraction/acceptance. Rich backlinks/knowledge graphs are optional later scope, not this mission.
7. Integrate global search entry navigation delivered by 01/02 without implementing a competing index or search backend. Ensure back navigation restores sensible list/filter context.
8. Signal writing activity through the frozen presentation interface so scene complexity and companion proactivity decrease; do not change user preferences or remount the editor just because the environment changes.

## Validation

Cover preservation P19–P22, relevant P26/P33 and all editor entry paths using a manual fixture checklist. Check two sequential new entries, retries/error recovery, kind/date changes, empty and 20k-character body behavior, linked task/project removal, reflection prefill and cancel/unsaved navigation. Use focused unit/component integration checks only for meaningful risks such as idempotency lifecycle and unsaved draft retention; no E2E suite. 02 covers data lifecycle and scope isolation, but you must verify the UI exposes correct states.

Manually inspect keyboard-only, screen reader editor labels/status, 390/768/1440 sizes, 320px reflow, virtual keyboard, 200% zoom/largest text and both themes with all immersion off. Target text contrast 4.5:1, visible unobscured focus and 44px primary touch controls. Run lint/typecheck/scoped formatting and record results honestly.

## Acceptance and handoff

All existing content remains byte-preserved through the same APIs; associations and deep links still work. No draft loss on ordinary error or world/theme change. Writing is the clear visual priority. Deliver owned screens/styles, manual matrix, visual/skill critique, check results, integration requests, limitations and rollback in `docs/redesign/HANDOFF-05.md`. Do not deploy, migrate production data, introduce a knowledge graph or alter AI consent logic.
