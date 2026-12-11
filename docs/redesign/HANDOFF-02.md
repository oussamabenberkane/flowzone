# Mission 02 handoff

Accepts interface freeze v1.2 and the ownership ledger. Data API version 1: [workspace contract](../contracts/workspace.md). No agents, E2E tests/dependencies, runtime packages, UI screens, global CSS, graphic assets, production migrations or deployment.

## Delivered

- Quiet/dark versioned preferences, optional minimal focus summaries, daily habitat ledger/derived cosmetics, honest accessible insight rows and synthetic fixtures.
- Frozen SearchAdapter and WorkspacePreferencesAdapter in `src/ui/api/workspace.ts`; AbortSignal and owner assertions in central transport; narrow preference invalidation.
- Server-issued task/occurrence evidence, AI provenance exclusion, opt-out/reopen dedup markers, bounded focus pulses, owner locks and daily/event uniqueness.
- Approval-first through existing pending actions; read-only proactivity adapter with server context/quiet gates and daily reservations. No new notification channel.
- Complete lifecycle coverage, exact scheduler proxy exemption, capture-readiness error fix, owner-isolated snapshots/cleanup, stale query protection and bounded worker fallback.
- Additive `drizzle/0004_flippant_red_shift.sql` and generated metadata. No existing rows, columns, IDs, consent timestamps, recurrence representation or entry formats changed.

## Integration requests

01/06/07: inject adapters at a client boundary, wait for initial account load before preset selection, and await save. Keep device presentation separate and four consents at their current explicit UI/endpoint. Query keys are in the contract.

03/07: stable session UUID; proposed policy is a 15s pulse, 30s server gap bound, pause on hidden/leave and explicit resume after five minutes without interaction. No content/keystroke recording. Refresh focus/writing suppression leases every 30s while open. No claim that an unwired local timer already persists.

04/07: render insight date/source rows with the coverage explanation, no score. Existing task endpoints issue server evidence automatically; never send arbitrary ProgressEvent awards from the renderer.

06/07: reserve through the additive suggestion endpoint before unsolicited display; wire suppression leases first. Its deterministic suggestions are task references/reasons, not pending AI action cards. Subsequent requested writes use existing AI actions.

07 performs final composition after owners stop. This mission does not alter frozen presentation types or other owners' screens. No graphics dependency was requested or added, and no compatibility claim is made for uninstalled packages.

## Validation results

Focused local Postgres and platform VM checks pass. Safe Next typecheck and optimized production build pass. Full lint is blocked by the pre-existing setState-in-effect error in `src/ui/ai/settings-sections.tsx:59` (outside 02 ownership); the build reports an existing Atkinson Hyperlegible Next fallback-metrics warning. No browser, device, screen-reader or production evidence is claimed.

The database harness creates a fresh database on the disposable localhost `flowzone-data-check` container (127.0.0.1:55439), never loading project env files. Fixtures include task/project/note relations, recurrence records, ordered confirmed plan items, accepted memory, AI action records, consent timestamps and nudge/device metadata with an invalid-domain endpoint. No provider or delivery runs.

Checks cover unchanged existing rows/exports across additive migration; old payloads/defaults/consents; concurrent singleton/day dedup; reopen/AI/subtask/history exclusion; bounded focus/retry/gap/hidden/pause/opt-out/history deletion; timezone midnight/DST; approval-first and mandatory confirm tiers; concurrent suggestion cap/writing suppression; new-resource cross-user reads/writes/deletes; lifecycle completeness; exact tick proxy/secret guards. Platform VM fixtures execute baseline HEAD and changed source to reproduce/fix readiness masking, delayed cross-account capture writes, unscoped snapshots, stale query state and slow-worker asset fallback.

Exact commands, without E2E:

```powershell
docker run --detach --rm --name flowzone-data-check --publish 127.0.0.1:55439:5432 --env POSTGRES_USER=flowzone_test --env POSTGRES_PASSWORD=local_fixture_only --env POSTGRES_DB=flowzone_data_check postgres:17-alpine
node --conditions=react-server --import tsx scripts/check-workspace.ts
node --import tsx scripts/check-platform.ts
$env:NODE_OPTIONS='--import=./scripts/check-env.mjs'
npm run lint
npm run typecheck
npm run build
Remove-Item Env:NODE_OPTIONS
docker stop flowzone-data-check
```

The preload provides fixture-only configuration and blocks `.env*` reads during Next checks; never use it for deployment. `vercel-build` was not run. No package script/lockfile changes need coordination.

## Limits and rollback

UI composition and manual browser validation remain with their owners/07. New-tab/worker-restart offline navigation cannot restore private HTML until identity is known; a running authenticated app retains read-only Today. Visibility is a browser attestation, not proof of attention. Historical completions are not reconstructed; optional recording failures may omit cosmetic credit while task work succeeds.

Backup/forward deployment/application rollback are documented in the workspace contract. Retain additive data on rollback. Existing auth/provider boundaries, recurrence/task IDs, one-level steps, max-ten plans, drop/snooze, note formats and four consents remain intact.
