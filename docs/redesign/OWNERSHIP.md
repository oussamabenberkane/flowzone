# Path ownership and integration map

**Instruction for every owner 02–07:** user requires dim backgrounds. Default dark; alternate day surfaces stay dim teal. Never introduce a bright dashboard, editor, settings, loading fallback or modal. World light is independent. Read VISUAL-SYSTEM.md amendment before visual work.

**Instruction for 03/04/07:** user also requires the river as the interactive hero. 01 now owns the SVG/DOM `ui/workspace/river-hero.*` fallback and its temporary Today shell mount. 03's 3D enhancement stays in `ui/world/**`; 04's task screens remain untouched. Do not duplicate heroes: 07 migrates the mount and CSS hook in one final composition change. No server or task API is called by RiverHero.

Freeze v1, 8 December 2026. New roster only; historical numbered agents in docs/contracts are unrelated.

| Owner | Paths                                                                                                                                                                     | Integration                                                                                                                |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 01    | globals.css; root/app layouts; public/auth presentation; ui/primitives, icons, leaf, toast, shell, a11y, extensions; ui/workspace/**; docs/redesign shared specifications | Sole global CSS owner until 07. Exact presentation type path is ui/workspace/contracts.ts                                  |
| 02    | server/**, services/**, shared/**, app/api/**, drizzle/**, ui/api/**, query/offline/PWA, manifests/dependencies                                                           | Deliver SearchAdapter, WorkspacePreferencesAdapter and additive focus/progress wire models; do not edit presentation types |
| 03    | ui/world/**, public/world/**, ui/focus/**, focus page adapters and CSS modules                                                                                            | Implement WorldSurfaceProps; scene fallback and focus monotonic policy; no shared CSS edits                                |
| 04    | ui/today/**, inbox/**, tasks/**, projects/**, fresh-look/** and page adapters                                                                                             | Compose WorkspaceFrame scene + ordered work; own shared task-command implementation and direct detail routes               |
| 05    | ui/notes/** and notes page adapters                                                                                                                                       | WorkspaceFrame writing mode, preserve drafts/deep links; own scoped editor CSS                                             |
| 06    | ui/ai/**, settings/**, nudges/** and settings page adapter                                                                                                                | CompanionAnchor + existing assistant; PreferenceSection and WorkspacePreferencesAdapter; no ai-api transport edits (02)    |
| 07    | Focused checks, reports and final exclusive integration                                                                                                                   | Wire adapters and composition after owner handoffs; no silent scope/contract redesign                                      |

## Existing slots stay compatible

| Slot                  | Owner                   | Manual fallback                                                |
| --------------------- | ----------------------- | -------------------------------------------------------------- |
| global-assistant      | 06, shell host 01       | No AI entry when consent off; navigation/capture/search remain |
| plan-day-proposal     | 04 host / 06 filler     | Rules plan                                                     |
| task-assist           | 03/04 hosts / 06 filler | Manual task/steps/actions                                      |
| quick-add-assist      | 01 host / 06 filler     | Deterministic parse, review/correction                         |
| fresh-look-assist     | 04 host / 06 filler     | All conventional reschedule/snooze/drop/breakdown              |
| reflection-prompt     | 04 host / 06 filler     | Plain skippable reflection                                     |
| settings-sections     | 06                      | Existing settings and accessibility controls                   |
| notifications-section | 06                      | Existing notification status/controls                          |
| task-detail-mute      | 04 host / 06 filler     | Conventional task actions                                      |

Today world is a **new typed composition point**, not an AI slot: 04 imports WorkspaceFrame and passes 03's WorldSurface with an immediate fallback. Settings preferences stay in settings-sections using owned reusable controls. Companion form/scene placement is a **new CompanionAnchorProps point** in 03's scene, delegating to 06's conventional assistant/pending proposal UI; global-assistant stays reachable with scene off. No new mandatory AI dependency.

01 mounts one SVG/DOM river hero in the shell while preserving WaterScene's task DOM below it. The old decorative current is visually suppressed while the hero exists. The composition foundation is ready for 03/04; 07 performs final wiring without duplicate scenes. Owner 02 supplies persistence before account choices can claim to save. All cross-owner dependencies are recorded, not implemented opportunistically.
