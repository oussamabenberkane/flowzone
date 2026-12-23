# Testing

The current checkout has focused unit and service integration checks plus manual browser review. It has no Playwright suite or `test:e2e` script. Historical QA files under `docs/qa/` describe an earlier checkout and are not current run instructions.

## Static and build checks

```powershell
npm run lint
npm run typecheck
npx prettier --check src/ui docs/redesign
$env:NODE_OPTIONS='--import=./scripts/check-env.mjs'
npm run build
Remove-Item Env:NODE_OPTIONS
```

The guarded preload supplies fixture configuration and blocks project `.env*` reads for build validation. It is not for deployment. Never use `vercel-build` as a routine check; it applies a database migration.

## Focused logic checks

```powershell
node --import tsx --test src/ui/world/audio.test.ts src/ui/workspace/search-request.test.ts src/ui/workspace/contrast.test.ts src/ui/today/planning.test.ts src/ui/tasks/page-request.test.ts src/ui/journal/request-key.test.ts src/shared/quit.test.ts src/shared/progress.test.ts src/ui/focus/session.test.ts
```

The scripted assistant replies are server-only code, so their tests need one more flag:

```powershell
node --conditions=react-server --import tsx --test src/server/ai/provider/standin.test.ts
```

The disposable database checks in `scripts/check-workspace.ts` (migrations, including moving notes to the journal and back), `scripts/check-quitting.ts` (quitting support, journal, sharing with the assistant) and `scripts/check-platform.ts` require an isolated local fixture configured as described in [Agent 02's handoff](redesign/HANDOFF-02.md). Do not point them at real account data. The live focus check is likewise fixture only.

Manual responsive, keyboard, screen-reader, offline and account journeys belong in a separate evidence log. An unauthenticated page view or source inspection is not a pass for a saved mutation. See [release review](redesign/RELEASE-REVIEW.md) for the current gaps.
