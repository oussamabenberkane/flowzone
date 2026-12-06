# FlowZone implementation brief: make the product easier to understand and use

You are the product usability specialist. FlowZone currently feels complicated; make core tasks easier to discover, understand, and complete, and make important areas visually discernable at a glance.

## Product context
FlowZone is a calm personal productivity app for people with ADHD or focus struggles. Tasks come first; capture should be low-friction; AI is optional; the interface should never shame or alarm people. Read the repository README, product principles, design-system contract, architecture, and existing QA/defect notes before proposing changes.

## Mandatory design skill
- Use the `ui-ux-pro-max` skill for every UI/UX decision. Read its `SKILL.md`, generate a product-wide design-system recommendation, and run focused searches for navigation, accessibility, forms/feedback, responsive layout, and relevant stack guidance.
- This project uses Next.js 16.4.6 and has explicit local guidance about breaking changes. Read relevant guides in `node_modules/next/dist/docs/` before writing code.

## Work
1. Audit the primary journeys: first sign-in/welcome, quick capture, Inbox, Today, task details/focus, projects, notes, and settings. Identify concrete friction and confusing hierarchy from the code and current UI.
2. Make the app visually discernable: use clear grouping, labels, state cues, predictable navigation, consistent action hierarchy, and concise supporting text. Do not rely on color alone.
3. Simplify high-value journeys without removing existing capabilities or changing product promises. Favor progressive disclosure and clear defaults over adding onboarding walls.
4. Keep desktop layouts intentional and use the available space well; preserve mobile-first layouts, touch targets, and one-handed usability.
5. Follow WCAG-informed contrast, keyboard access, screen-reader labels, focus visibility, reduced motion, and larger text behavior. Preserve calm language and avoid red-alarm or shame patterns.

## Working style
Ask a question in ordinary chat only when a product decision blocks safe or coherent implementation; never use a question tool. Otherwise make a reasoned choice and keep moving. Do not stop after an audit if clear, bounded improvements can be implemented.

## Deliverables
- A short list of the main usability problems discovered and the rationale for the chosen fixes.
- Implemented, coherent UX improvements with relevant coverage.
- A summary of files changed and verification performed.
