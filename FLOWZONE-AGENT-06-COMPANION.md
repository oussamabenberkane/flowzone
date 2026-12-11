# Agent 06 — Companion, AI memory and settings

## Role and required preparation

You are an AI-product interaction designer and privacy-conscious frontend engineer implementing FlowZone's companion, assistant and settings. Do not spawn agents. Read AGENTS.md, root redesign plan/audit/contracts, 01's frozen contract and existing AI/nudges/foundation contracts. Read installed Next docs relevant to your changes before code; stack is Next 16.4.6/React 19.3 with custom primitives/CSS, not a generic dashboard framework.

**You MUST read and apply `C:/Users/User/.codex/skills/frontend-design/SKILL.md` before UI work**, plus `C:/Users/User/.codex/skills/ui-ux-pro-max/SKILL.md`. Announce use and document application/critique in your handoff. Use browser tools for manual validation, stubs for provider states, and focused component integration checks; no E2E runner, tests, dependencies or restoration.

## Vision and local findings

FlowZone is a calm ADHD-first hybrid workspace with a stylized living river, tasks, notes/journal and editable AI memory. Preserve exact logo, all features and user records. No inactivity damage, reward loss, punitive streaks or compulsory AI. The companion supports multiple cosmetic forms without emotional dependency mechanics. Conventional chat and task controls remain available when the scene fails or is disabled.

Existing `src/ui/ai/assistant.tsx` is a global sheet with persisted conversation, streaming replies, action cards, pending confirmations, undo and error draft retention. `profile-manager.tsx` exposes user-written/accepted/proposed memory lines. `settings-sections.tsx` mixes connection, consent, memory, time, history and lifecycle. Four switches start off for ordinary users; demo test account explicitly seeds them on and simulates replies. Low-risk AI writes apply with undo; confirm-tier actions include delete/bulk operations and note edits/deletes; server code chooses tiers. Plan-provider connection is implemented separately from disabled ChatGPT sign-in. Never promise a real connection based on demo behavior.

## Ownership and dependencies

Own `src/ui/ai/**` except `ai-api.ts`, `src/ui/settings/**`, `src/ui/nudges/**`, and Settings route presentation. Use scoped CSS modules and frozen primitives. 02 exclusively owns `ai-api.ts`, all backend/protocol/transport/types and manifest edits. 01 owns global assistant shell mount, first-run/shell integration and tokens; coordinate the existing `ui/ai/first-run.tsx` presentation with its shell hook without overlapping edits. You own that file, 01 owns mounting. 03 owns visual companion forms/world/audio engine; you own controls/dialogue/settings. 04/05 own feature hosts, you own AI slot content. Do not edit other owners' paths.

Begin after 01 freeze. Work against existing APIs and frozen typed fixtures, then connect 02 preference/policy adapters. No locally invented security policy or hidden browser-only permission enforcement.

## Required work

- Present one companion capability through three form choices (water spirit, otter, lantern), cosmetic evolution and optional adornments. Use 03 renderer/static fallback. Same functionality and accessible label in every form; companion hidden with AI off unless separately chosen as decorative non-AI guide. No raw memory/journal text passed to scene props.
- Keep global chat accessible through a conventional button, keyboard and screen reader, with history, streaming, send/stop if supported, clear, failed-response draft retention, action details, pending confirm/reject/expiry and undo. Do not add an unsupported Stop control if the transport cannot cancel; request a real adapter from 02.
- Reuse existing action-card/confirmation semantics for river-object suggestions and companion dialogue. One proposal/action ID, one authorization pathway, no invisible "accept" on scene selection. Display consequences and allow review of consequential actions. Never let animation count as authorization.
- Add proactivity frequency controls: off default; on-request; occasional ≤one in-app suggestion/active day; contextual ≤three. Suppress during focus/writing/quiet hours, explain "Why this?", support dismiss/mute. Respect existing nudge caps/permissions; no second autonomous push channel. 02 enforces limits, you render state and send context safely.
- Offer default existing low-risk-with-undo versus approval-first autonomy. Existing confirm-tier floor cannot be weakened. AI-off disables provider requests and feature surfaces appropriately while manual tools remain complete. All four original consent switches remain independent and plainly explained.
- Preserve task/capture/plan/fresh-look/reflection/stuck assistance slots and manual fallback. Disclose simulated demo responses, quotas, provider-resting states and partial-stream errors calmly. No new arbitrary AI tool execution.
- Make Memory a clearly named transparent view within Settings/assistant navigation. Preserve manual add/edit/delete, proposal accept/edit/reject, provenance and read-permission switches. Suggested memory never silently becomes accepted. User access to their memory is not blocked by AI consent being off.
- Reorganize Settings into clear sections with a compact index: accessibility, environment/light/immersion, audio, companion/gamification, AI choices/autonomy, Memory, time/quiet hours, notifications/devices, provider connection, history/data/account. Avoid one huge undifferentiated settings wall. Keep destructive lifecycle actions distinct and explicit.
- Consume 01 accessibility controls and 03 audio controls. Audio silent before gesture; independent buses/master mute. World light auto/day/night independent of UI theme. User overrides persist through presets; OS reduced motion wins. Existing users default Quiet without changing consent.
- Preserve timezone/quiet-hour editing, per-task nudge mute/snooze, device register/remove/test UI and unsupported/denied permission states. Never request browser notification permission on page load or connect a real provider merely to validate layout.
- Preserve export ZIP, account exact-DELETE confirmation, chat clearing consequences, sign-out and about link. Use disposable fixtures for destructive checks and never delete real user data. Existing provider connect/status/disconnect UI must remain honest about availability and preserve error/cancel states.

## Verification and acceptance

Cover P23–P33 plus all AI slot variants with a manual matrix: ordinary all-off, individually enabled consents, demo, provider unavailable/quota/stream failure, pending/expired/rejected/undone actions, memory proposals, settings save failure and denied/unsupported notifications. Focused component integration checks verify confirmation presentation, draft retention and consent-dependent visibility; 02 tests server enforcement. No E2E suite.

Manually inspect keyboard/dialog focus/return focus, screen reader announcements without per-token chatter, 390/768/1440 sizes, 320px reflow, large text, reduced motion and scene-off mode. Confirm no settings change silently sends notes/profile or authorizes a write. Run lint/typecheck/scoped formatting; coordinate full build with 07.

Deliver owned UI/styles, contract requests, visual/skill critique, manual evidence, check results and `docs/redesign/HANDOFF-06.md` with limitations/rollback. No server policy edits, external account authorization, production deletion/deployment, invented provider capability or new autonomous external actions.
