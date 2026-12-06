# FlowZone implementation brief: ChatGPT plan connection

You are the authentication integration specialist. Investigate and implement a second sign-in/connection option for ChatGPT alongside Google on FlowZone's welcome/sign-in page, based on the supplied screenshot.

## User goal
The screenshot shows “Use your ChatGPT plan”, explains that FlowZone can use plan usage for its AI features without seeing ChatGPT chats or requiring an API key, and has a “Continue with ChatGPT” approval flow. The reference shows an error state (“FlowZone couldn’t finish connecting to ChatGPT. Try again.”). The user wants this as an option next to Google.

## Start with investigation
- Read the relevant project guidance and existing auth, AI, setup, env, and sign-in code before changing anything.
- Check current official OpenAI documentation and available supported OAuth/product interfaces. Confirm whether the screenshot represents an official supported integration, what scopes/consent are possible, what credentials and redirect URLs are needed, whether a ChatGPT plan connection API is available to third-party apps, and what account/region/plan limitations apply.
- Do not infer that ChatGPT subscription access grants API access. Distinguish ChatGPT account OAuth, OpenAI API key/platform billing, and any supported first-party connector clearly.
- Inspect current Better Auth support and FlowZone's closed allow-list behavior. Preserve invite-only account creation and user-data boundaries.
- If the exact flow is unsupported, do not fake a working OAuth button or imply API access. Implement only a truthful disabled/coming-soon or informational state if appropriate, and document the concrete blocker and viable alternatives. Ask in ordinary chat if a product decision is genuinely blocking; do not use a question tool.

## UI / UX requirements
- Use the `ui-ux-pro-max` skill for all visual, interaction, responsive, and accessibility decisions. Read its skill file and run the relevant focused searches.
- Keep the existing Google option. Present both options clearly, with each provider's actual purpose explained. Reflect the screenshot's calm FlowZone styling and precise consent language.
- Include loading, retryable error, cancellation, unauthorized/invite-only, and keyboard/screen-reader states where the supported flow requires them.
- Do not promise “FlowZone won't see your ChatGPT chats” or “No API key needed” unless the implemented and documented protocol supports those exact claims.
- Respect reduced motion and mobile-first layout.

## Technical guardrails
- This is Next.js 16.4.6 and this repository has explicit instructions that this Next version has breaking changes. Before writing code, read relevant guides under `node_modules/next/dist/docs/` (resolved from repository root), especially auth, layouts/pages, route handlers, cookies, and environment configuration as applicable. Heed deprecations.
- Use the existing Better Auth configuration patterns unless the official supported integration requires a different architecture. Avoid leaking tokens, secrets, or provider data to the client/logs.
- Update env examples/setup documentation and tests only as needed for the chosen real implementation. Preserve existing sign-in redirect and allow-list semantics.
- Ask blocking questions in a normal chat message, without using a question tool. Otherwise proceed with a reasonable, documented choice.

## Deliverables
1. A concise feasibility finding with authoritative source links and exact prerequisites.
2. A working, honest sign-in option if officially supported; otherwise a truthful product state and documented next step.
3. Updated setup/env docs and relevant coverage.
4. A summary of changed files, verification performed, and any unresolved external prerequisites.
