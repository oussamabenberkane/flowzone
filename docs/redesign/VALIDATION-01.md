# Mission 01 validation

11 December 2026 · `main` · foundation commit `3e680f7` · base `39bfc420866143d61bd58bd8aa422432a2cacb91`.

## Separately requested checks

### Dim background

The root layout starts in dark mode (`#0f1a1c` page, `#162527` surface). The alternate day UI is dim teal (`#213335` page, `#293f40` surface). Search, commands, sheets, toasts, editor surfaces and the scene inspector use opaque dim surfaces. World moonlight/daylight is a local scene control and does not switch UI theme. A temporary local About fixture mounted the reusable preview in dim day; it was removed and the About file restored byte-identical.

The focused contrast test reads the actual CSS tokens. Night text/surface is 13.12:1, secondary text/surface 7.88:1, action text/action 9.18:1, focus/surface 10.35:1, control boundary/surface 4.49:1. Dim day equivalents are 10.13:1, 7.27:1, 10.62:1, 7.85:1 and 3.75:1. Scene colors are decorative and these ratios do not certify every rendered state. The root paper luminance is below 0.05 in both themes.

### Interactive river hero

Today displays a broad original SVG landscape with an S-bend river, banks, shallow water, reeds, stones and trees. Real task references from the existing Today query appear as numbered, keyboard-operable leaves. Selecting a leaf changes the adjacent solid next-action inspector; Open task and Focus on this use direct routes. Hide river retains the inspector and conventional task list. Moonlight changes only scene lighting; water movement is opt-in and stops with reduced motion, hidden document or an offscreen scene. No sound, AI execution or task writes occur in the hero. A screenshot of the final desktop build is `evidence/hero-desktop.jpg`. The pre-hero screenshots remain as shell comparison evidence, not final hero evidence.

## Commands and results

| Check                                                                                      | Result                                                                                                                                           |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run typecheck`                                                                        | Pass after final river edit.                                                                                                                     |
| Scoped ESLint on owned TS/TSX                                                              | Pass, zero warnings.                                                                                                                             |
| `npx tsx --test src/ui/workspace/search-request.test.ts src/ui/workspace/contrast.test.ts` | 5 pass, 0 fail. No E2E suite.                                                                                                                    |
| `npm run build`                                                                            | Pass after final river refinement. Font metric fallback warning only.                                                                            |
| Full `npm run lint`                                                                        | Existing baseline: 1 error and 3 warnings in files outside 01 ownership (`ui/ai/settings-sections.tsx`, `ui/data/query.ts`). Scoped lint passes. |

## Manual browser observations

Deployed baseline Today, capture, Inbox, Projects, Notes and Settings were inspected read-only. Local signed-in demo Today and routes were checked before the preview server restarted. Capture opened in one click; `Call Sam tomorrow at 5pm #Work !high` entered parse review with correctable fields, then closed without save. Search grouped a matching task and note; empty long-string state remained readable at 320px with largest text/Lexend. Ctrl+K opened Search, Ctrl+Shift+K Commands, and the Capture command opened one capture sheet. Sheet close/Escape returned focus to the opening control. Arrival routed to Today immediately. Task detail, focus, saved note, project, Inbox and About were inspected without edits. The keyboard leaf selection and scene hide/show were observed on the local demo; no task was completed.

The shell was visually inspected at 1440×900, 768×1024, 390×844 and 320px (largest text and Lexend), with no horizontal content overflow in those observed states. The final hero was captured at 1440×900. A later preview restart rendered cached Today only because session lookup failed against the local data service, so final hero reflow at 768/390/320 and the final reduced-motion toggle could not be rechecked in that run. Earlier shell reflow and source-level reduced-motion behavior are evidence, not substitutes for those final checks. Do not claim mobile hero verification or backend parity from the cached page.

No screen-reader run, real-device safe-area or virtual-keyboard run, 200% zoom audit, production performance measurement, WebGL quality test, offline replay, push/device permission, real OAuth, data deletion or migration was performed. The deployed revision was not exposed, so deployed/local revision parity remains unverified. The browser's temporary demo account was used for read-only checks; no records, consent or account lifecycle state were changed.

## Evidence and protection

Evidence files: `before-deployed-{desktop,mobile}.jpg`, `after-{desktop,tablet,mobile,320}.jpg` (shell before river), `hero-desktop.jpg`, `capture-review-mobile.jpg`, `search-tablet.jpg`, `search-320-largest-still.jpg`, `foundation-dim-day.jpg` (temporary fixture). The six protected icon files match the SHA-256 values in `BRAND-HASHES.json`; no brand file was edited. The river is code-authored SVG with no external asset or licence dependency. Existing About attribution remains intact.

The preservation ledger in `PRESERVATION-01.md` maps every audit row to an owner and remaining scenario. Mission 01's manual checks establish presentation behavior only; service, persistence, security and lifecycle checks remain with their owners and 07.
