# Agent 06 handoff — Companion and AI settings

## Delivered

Settings now has a compact section index, a sound section using Agent 03's independent audio bus controls, and saved companion and AI behavior controls. The companion offers water spirit, otter, and lantern forms through Agent 02's validated workspace preference adapter. Visibility and decorative-only choice are separate. Suggestions can be off, on request, occasional, or contextual; autonomy can retain low-risk writes with Undo or ask before every write. The existing server still enforces confirm-tier floors and suggestion caps. Four original consent switches remain independent. The profile section is clearly named Memory, with its existing add/edit/delete and proposal workflow preserved. The provider return message now initializes without a synchronous effect state update.

Changed only `src/ui/settings/settings-screen.tsx`, new `src/ui/settings/companion-settings.tsx`, new `src/ui/settings/settings.module.css`, and `src/ui/ai/settings-sections.tsx`. Frozen `src/ui/workspace/contracts.ts`, `ai-api.ts`, server policy, shared CSS, feature hosts, and other agents' uncommitted files remain untouched.

## Design and integration

Applied `frontend-design` and `ui-ux-pro-max`: used the existing dim river palette, solid native controls, visible section links and 44px choice targets. The first idea used equal cards for every category; the shipped index is a short row of links so settings keep a clear reading order. No new decorative motion or competing palette was introduced. The browser has not provided a visual critique of the rendered page.

Agent 07 should wire the selected form and visibility through the single global companion host. Agent 03 supplies the static `CompanionAnchor`; its current button callback is not mounted by this mission. The decorative-only condition must keep chat unavailable when AI is off. The UI does not yet provide a river suggestion card, “Why this?”, or dismiss/mute because the existing proposal UI and host integration are still absent. Do not fabricate authorization through a scene click. The conventional global Ask button, existing chat thread/actions, pending confirm/reject/expiry/Undo, draft retention, Memory proposals, notifications, quiet hours, export, delete, and sign-out remain in their existing owners' components. Chat transport has no cancel adapter; no Stop button was added.

## Checks and limits

- `npx eslint src/ui/settings src/ui/ai/settings-sections.tsx`: passed, with two existing internal `window.location.assign` warnings in provider connection.
- `npm run typecheck`: passed.
- Scoped Prettier write and `git diff --check`: passed.
- No listener on ports 3000, 3004, or disposable Postgres 54329. Authenticated browser validation and the P23–P33 manual matrix were blocked. Agent 05 reported the same database blocker. No E2E suite, production migration, provider connection, destructive account operation, secret read, or deployment was performed.

Agent 07 needs disposable authenticated validation at 1440/768/390/320 widths, largest text and OS reduced motion, keyboard/screen reader focus return, scene off and AI off; cover ordinary all-off, individual consent, demo simulation, provider unavailable/quota/partial stream, pending/expired/rejected/undone action, memory proposal, save failure and denied/unsupported notifications. Also inspect server-enforced proactivity and approval-first behavior. The existing audio controls are mounted in Settings and should be checked for the required user-gesture unlock and independent mute buses.

## Rollback

Review the shared diff first. Restore only the two tracked files named above from the integration baseline and remove only the two new settings files and this handoff. Keep Agents 04/05 and shared foundation/world work. No database rollback is required.
