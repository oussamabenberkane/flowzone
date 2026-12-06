# FlowZone implementation brief: logo, team and purpose page, and connection loading moment

You are the brand and onboarding specialist. Create a distinctive FlowZone logo, a separate page introducing the team and purpose, and a themed 3D-feeling loading state for the connection flow.

## Required content and behavior
- The separate team/purpose page must credit exactly: “Developed by Oussama Benberkane and Samy Barrache” "oussamabenberkane.pro@gmail.com,samxbareche@gmail.com". Explain FlowZone's purpose in language consistent with the repository's product principles: calm productivity support for people with ADHD or focus struggles; no guilt or shaming.
- Add a suitable way to discover this page from the welcome/sign-in experience (and app navigation if appropriate) without cluttering core task flows.
- Design a logo suited to the river/eddy/flow theme and usable at small sizes, on light/dark themes, and as the site/app icon where practical.
- For a real connection attempt, add a 3-second themed loading moment before the connecting action proceeds. Be honest that the delay is an intentional presentation timer; do not claim the connection is complete during it. Provide clear cancel/error feedback, prevent duplicate submissions, and support keyboard/screen readers.
- If the external provider flow has to redirect immediately or protocol rules make a 3-second pre-connection delay inappropriate, preserve a coherent loading/transition moment without falsely suggesting authentication has started or completed.
- Respect reduced-motion preferences and the app's less-motion setting. Keep the interaction lightweight and mobile-first.

## Mandatory skill and technical rules
- Use the `ui-ux-pro-max` skill for the design, navigation, responsive, animation, and accessibility work. Read `SKILL.md` and run focused searches.
- This repository uses Next.js 16.4.6 and has explicit instructions that this version has breaking changes. Read applicable docs under `node_modules/next/dist/docs/` before writing code.
- Inspect existing design tokens, icons, welcome page, auth flow, route conventions, metadata, and tests. Preserve the existing invite-only sign-in rules.
- Use original SVG/CSS/code-native artwork or properly licensed assets. If researching external 3D assets, verify source and licensing; prefer a performant CSS/SVG treatment if true 3D adds cost without value.

## Working style
Ask blocking questions in ordinary chat, without using any question tool. For choices that do not block progress, decide and record the rationale.

## Deliverables
- A usable logo asset and its use in relevant places.
- A separate, linked team and purpose page.
- A connection loading experience matching the theme, with the timing semantics explained in code and user-facing state kept truthful.
- A summary of key design decisions, changed files, and verification performed.
