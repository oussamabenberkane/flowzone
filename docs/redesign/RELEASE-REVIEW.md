# Release review — 11 December 2026

**Recommendation: hold release.** The combined tree builds and focused logic checks pass, but the core preservation, privacy and keyboard journeys have not been validated in the final composition. No deployment, production migration or account operation was performed.

## Integration changes

- The single companion host on Today now reads account preferences, uses the saved form and visibility, and opens the existing assistant sheet. Decorative mode displays a noninteractive figure, including when AI is off. Hide saves through the existing preference adapter; failure is announced. No scene path can confirm an AI action.
- The existing SVG river remains the Today hero and uses the canonical Today query. The complete DOM task list and conventional action controls remain. The frozen `src/ui/workspace/contracts.ts` was not changed.
- Updated [testing guidance](../testing.md) to remove instructions for the absent E2E suite. No E2E dependency, script or test was added.
- Existing Agents 04–06 work and shared uncommitted changes were preserved. Cross-feature edits by 07: `src/ui/shell/app-shell.tsx` (preference/companion composition), `src/ui/world/companion-anchor.tsx` (decorative semantics), `src/ui/ai/assistant.tsx` (one-sheet open event), `src/ui/settings/companion-settings.tsx` (accurate copy), and this documentation.

The frontend-design critique kept the river as the distinct visual moment and the companion compact beside it, without another card grid. The ui-ux-pro-max review led to a native, labelled Hide action and removed a dead Ask button in decorative mode. This is a code-level critique, not a rendered screenshot review.

## Validation

### Follow-up validation on 11 December 2026

Docker was available during this follow-up. The named disposable `flowzone-agent04-check` container was running on `127.0.0.1:55439`; a separate Postgres listener on 54329 and an app listener on 3000 were also present. Neither listener was treated as an authorized test account or used for authenticated journeys. The isolated `scripts/check-workspace.ts` command passed against the named fixture: additive migration preservation, safe defaults and consent, daily reward dedup, focus timing and opt-out, server approval tiers, writing suppression and suggestion cap, cross-user access, lifecycle, and scheduler guards. This is service-level fixture evidence, not a final UI walkthrough. No push or provider call was made.

`scripts/check-platform.ts` stopped at `snapshots()` with `Cannot read properties of undefined (reading 'today')`. The script expects the baseline `HEAD` snapshot loader to leak across accounts, but that comparison yielded `undefined` in this checkout. Its remaining assertions did not run; the platform script is **not a pass**. Guarded `npm run typecheck` passed, and `npm run lint` passed with the same three warnings listed below. `git diff --check` and scoped Prettier checks passed before this addendum.

The `frontend-design` and `ui-ux-pro-max` review still favors the existing river as the one visual focus, with a conventional task list and labelled companion control. No rendered screenshot or manual accessibility review of the final composition was made in this follow-up.

| Check                              | Result                                   | Limit                                                                                                   |
| ---------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                | Passed                                   | Next 16.4.6 type generation and TypeScript.                                                             |
| `npm run lint`                     | Passed, 0 errors                         | Three warnings: two existing provider navigation calls and query fetcher dependency.                    |
| Focused `node --import tsx --test` | 20/20 passed                             | Timer, audio, search, contrast, planning, paging, note request key. No authenticated UI mutation.       |
| Guarded `npm run build`            | Passed; 55 static pages generated        | `NODE_OPTIONS=--import=./scripts/check-env.mjs`; existing Atkinson fallback font warning. No migration. |
| `git diff --check`                 | Passed before documentation finalization | Formatting and final diff must be rechecked.                                                            |
| Runtime                            | No listeners on 3000, 3004, 54329        | Authenticated browser and disposable DB checks unavailable.                                             |

Agent 02's isolated additive migration, old-record compatibility, owner isolation, lifecycle and service checks are documented in [HANDOFF-02](HANDOFF-02.md), including its fixture and exact commands. They were not repeated by 07. Agent 03 measured an SVG-only Focus chunk upper bound of 38,795 gzip bytes and no external world assets in [HANDOFF-03](HANDOFF-03.md). There is no final integrated LCP, CLS, INP, fps, GPU or battery measurement.

## Manual accessibility and visual matrix

| Surface / condition                  | Existing evidence                                                       | Final status                                                              |
| ------------------------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Today, 1440 / 390 / 768 / 320        | Agent 04 screenshots and 320 width check in [HANDOFF-04](HANDOFF-04.md) | Final companion composition unreviewed in browser.                        |
| Focus, 1440 / 768 / 390 / 320        | Agent 03 screenshots and width check in [HANDOFF-03](HANDOFF-03.md)     | Owner spot checks; full keyboard and screen reader open.                  |
| Notes, Settings, AI, companion       | Source and handoffs 05/06                                               | Authenticated render and mutation checks blocked by absent fixture.       |
| Semantic contrast                    | Two dim themes, 11 pairs each, focused automated test passed            | Preset/day/night and rendered overlay pairs unmeasured.                   |
| Keyboard / focus restore             | Agent 04 verified planning sheet Enter/Escape spot check                | Full route, dialog, virtual keyboard and obscured-focus audit open.       |
| Reduced motion / audio / WebGL       | Product Less motion and audio unit policy checked by owners             | OS reduced motion, denied audio, real WebGL and screen reader unverified. |
| 200% zoom / largest text / landscape | Agent 04 checked product Largest at 320                                 | Browser 200%, landscape, virtual keyboard and real devices open.          |

No NVDA/VoiceOver session, physical midrange mobile device, profiler/network trace or repeat timing series was available. WCAG 2.2 AA and performance targets are not certified.

## Release blockers and actions

1. Restore a **disposable** authenticated local app/database and walk P01–P35 with the fixture specified in [preservation results](PRESERVATION-RESULTS.md). Include the final companion, Notes, AI actions, memory acceptance, notification failure, export and account lifecycle using disposable accounts only.
2. Validate keyboard-only navigation, focus restoration and obscured focus at 320, 390, 768 and 1440 widths, 200% zoom and landscape; review with a screen reader where available. A missing tool remains unverified rather than passing.
3. The deterministic `/api/workspace/suggestions` adapter is present, but there is no river suggestion review card, Why this, or durable dismiss/mute action. Do not label settings copy as a functioning dismiss/mute flow. Implement against the real server policy and recheck suppression before release.
4. The companion host is currently on Today. If a route-wide companion is required, move the same host to a shared non-writing/non-focus boundary and validate presence suppression; do not duplicate the assistant sheet.
5. Three/R3F is not installed. Validate a prototype, Next runtime compatibility, lazy chunk budget, context loss, lifecycle and device performance before claiming 3D readiness. SVG is the current fallback experience.
6. Measure final LCP/CLS and optional scene transfer/chunk on named hardware/network over repeated runs. Field INP needs actual field data. Do not infer these from a successful build.

Rollback the 07 presentation edits by restoring only the three cross-feature source paths named above after reviewing the shared diff. Disable optional enhancements at the application level; keep additive database rows and user records. Agent 02's [workspace contract](../contracts/workspace.md) describes migration and lifecycle rollback boundaries. Production release requires a separate user decision after these gates are met.

## Update, 23 December 2026

The owner chose to release to `main`. Signed-in screens were exercised in a production build against a disposable local database: Today, Focus, Inbox, Projects, Notes, Settings and task detail, including completing and undoing a task, capture and adding a project. Lint, types, unit, workspace and platform checks passed on the dusk palette.

At the owner's request, the daylight palette, its top-bar toggle and the fix for the empty date on a new note were released after a successful production build only. They have not been checked in a browser, and daylight contrast has not been measured. Reduced motion, keyboard-only use, offline mode, Arrange mode and switching river progress off were not rechecked in this release.
