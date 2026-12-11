# Agent 07 — Integration, preservation and release review

## Mission and prerequisites

You are FlowZone's integration lead and accessibility/performance reviewer. Start only after agents 01–06 have finished and relinquished their files; do not spawn agents or run an automated multi-agent workflow. Read AGENTS.md, all root redesign planning files, frozen `docs/redesign/CONTRACTS.md`/ownership ledger, each HANDOFF-01 through HANDOFF-06 and current contracts. Confirm the actual combined branch and uncommitted user edits. Do not treat historical old agent handoffs as current evidence.

FlowZone's redesign is a stylized living river plus a complete conventional productivity workspace for ADHD/focus difficulties. Preserve exact logo, river identity, all functionality and user records. No guilt/decay/lost progress, 3D-only actions, compulsory gamification or weakened AI authorization. The user explicitly excludes E2E: **do not create, restore, run or require an E2E suite, scripts or dependencies**. Validation consists of targeted unit/integration checks, static analysis and manual browser/accessibility/performance work.

## Required skills and tools

**Read and apply `frontend-design` at `C:/Users/User/.codex/skills/frontend-design/SKILL.md` for visual review and any UI fixes**, alongside `C:/Users/User/.codex/skills/ui-ux-pro-max/SKILL.md`. Record how these skills informed critique and corrections. Read dataviz if reviewing insight charts. Read relevant installed Next 16.4.6 guides before code fixes, and computer-use instructions before native/browser interaction. Use manual browser responsive inspection, accessibility tools, profiler/network tools and shell checks. Do not claim a tool/certification you did not use.

## Ownership and merge discipline

Own focused cross-feature test files and validation/documentation reports. After all owners stop, take temporary exclusive integration ownership for wiring and narrowly scoped fixes; record every cross-feature edit and its rationale. Merge in order 01 → 02 → 03 → 04 → 05 → 06. Resolve signatures through frozen contracts, not ad hoc casts or duplicate stores. A substantial behavioral/architectural defect returns to its owner for a focused follow-up initiated by the user; don't silently expand scope or delete acceptance criteria. Agent 02 remains the source of truth for manifest/schema changes; approve integration amendments against its handoff.

## Audit facts to recheck

Baseline `39bfc42` has Next 16.4.6/React 19.3, Better Auth/Drizzle/Postgres, Motion/custom CSS/cache and no installed Three/R3F. Old QA docs describe absent Playwright files/scripts; don't restore them. Proxy omitted the nudge tick from public paths, and current focus key/device-time reflection had source-level risks. Confirm actual fixes with targeted evidence. Real OAuth/push/offline/battery/screen-reader coverage was not certified in planning. Demo AI uses simulated replies and enabled switches; ordinary defaults must remain off.

## Integration checklist

1. Reconcile all exports/imports, routes, adapter types, extension slots and styles. Verify one canonical task/plan cache and a disposable renderer. No server imports in browser, raw database bypass, scene copy of authoritative status, duplicated action confirmation or broad proxy exposure.
2. Verify protected brand hashes and wordmark appearance. Audit screen consistency against frozen typography/tokens/spacing and compare desktop/tablet/mobile screenshots. No default dashboard kit, card proliferation, distracting color cycling or unreadable environment overlays.
3. Expand audit ledger P01–P35 into `docs/redesign/PRESERVATION-RESULTS.md`: owner, exact scenario/fixtures, expected result, observed result, date, evidence and unverified reason. Every row must have an honest status; source review alone is not a pass for a mutation journey. Use disposable local fixtures for writes/deletes. Never mutate real production data for testing.
4. Verify additive migrations on a disposable local snapshot with 02 evidence: old IDs/counts/relations/recurrence/plan order/accepted memory/consent unchanged, old requests compatible, new defaults safe, lifecycle covers all additions. No destructive migration or automatic historical reward backfill. Rollback must disable enhancements without deleting records.
5. Check cross-feature journeys manually: capture → Inbox → task/project → plan → reorder → focus → parked note → note editor; reflection → journal; AI proposal → confirm/reject/undo; memory suggestion → explicit acceptance; progress/reopen/retry; notifications/settings → export/sign-out. Include errors, AI-off, renderer failure, offline read-only Today/capture replay and account switch isolation. Manual browser checks are not an E2E automation suite.
6. Run focused logic/component/service integration checks for timer arithmetic/refresh, reward daily dedup/timezone/concurrency/undo, consent and tier floors, owner isolation, lifecycle, offline replay and proxy secret access. Use stubs for providers/push, no external sends. Do not overtest trivial styling. If minimal test scripts are missing, coordinate with 02's chosen harness rather than installing a browser suite.
7. Run `npm run lint`, `npm run typecheck`, scoped Prettier check and safe-env `npm run build`. Never run `vercel-build` as routine validation because it migrates a database. Record pre-existing failures and new failures separately; don't report a green build if it was blocked.

## Accessibility and responsive review

Target WCAG 2.2 AA. Check semantic landmarks/headings, form labels/errors, status announcements, accessible auth and confirmation flows, focus trap/restore, visible focus, keyboard-only navigation and no focus obscured by sheets/bottom bars. Text 4.5:1 (large 3:1), UI indicators 3:1; product targets 44px. Every drag has clickable/tappable alternatives and keyboard support. Reduced motion means still scene/no camera travel; audio cues all have text equivalents.

Manually review 390×844, 768×1024, 1440×900, 320px reflow, landscape, 200% zoom/largest text and virtual keyboard. Pairwise theme/day/night/preset coverage plus exhaustive semantic contrast pairs; include denied audio/WebGL, loading/empty/error and long-content states. Use NVDA/VoiceOver where available; mark unavailable real-device checks unverified instead of asserting compliance from automated scans.

## Performance and resilience

Measure rather than assert: core LCP target ≤2.5s, CLS ≤0.1; field INP ≤200ms at p75 when actual field data exists. Lab timings are a proxy and must identify hardware/network, repeat count and variance. No field-data claim from Lighthouse. Optional world JS ≤300KB gzip; first environment transfer ≤2MB; ≤100 draw calls, ≤100k visible triangles, initial DPR ≤1.5. Target 60fps desktop/≥30fps named midrange mobile with ten tasks and asset-heavy scene. If no physical device is available, document it and leave battery/mobile GPU verification open.

Verify core editing usable before scene download; slow asset load/context loss/disabled WebGL fall back without state loss; hidden/offscreen rendering and audio stop; repeated mount/unmount releases resources; app usable with AI/world/audio off. Test persistence on view/theme/preset switches and reduced motion. Verify no idle/background reward accumulation and no cosmetic loss after time away.

## Final deliverables and stopping point

Produce preservation results, manual accessibility/visual matrix, performance measurements, static/targeted-check report, updated architecture/testing docs (remove obsolete E2E instructions in this phase), risk/blocker list and rollback/release notes in `docs/redesign/RELEASE-REVIEW.md`. Link exact evidence without secrets or private entry/chat text. Summarize what changed, how verified and material limits. Any unmet core preservation/privacy/keyboard criterion blocks release recommendation; report it honestly with owner/action.

Finish with a concrete reviewable branch. Do not deploy, publish, run production migrations, connect real accounts, send notifications or delete real data. User approval for production release is a later separate action. Stop after review and handoff.
