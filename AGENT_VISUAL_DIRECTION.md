# FlowZone implementation brief: bold visual direction, motion and 3D research

You are the visual direction and motion specialist. Make FlowZone feel more intentional, distinctive, and polished while keeping it calm, usable, mobile-first, and efficient on desktop.

## Goals
- Research online animation and 3D techniques/assets that can support FlowZone's existing river/water/eddy theme. Be bold and decisive: recommend a coherent art direction and apply it, rather than presenting a menu of vague options.
- Use desktop space neatly (stronger composition and useful breathing room) while preserving mobile-first behavior and avoiding wasted empty space.
- Keep the app's calm, non-shaming product principles; visual energy must not become distracting.
- Use licensed/attributable assets, or create original code-native SVG/CSS/canvas visuals. Verify licensing and source links before adopting remote assets or dependencies. Avoid hotlinking fragile assets.

## Research reference provided by the user
Use this shared ChatGPT conversation as a starting point and research aid: https://chatgpt.com/share/6b151e87-7e90-83e9-9a5f-c80982f9e0dd

- Open and review the shared conversation before making visual recommendations. Treat its ideas, links, and asset suggestions as leads, not verified facts or binding direction.
- Extract concrete design ideas and any named examples, libraries, assets, or references that fit FlowZone. Verify important claims and current availability against primary sources, official docs, demos, and license pages before relying on them.
- If the share is inaccessible or does not expose its contents, say so in your handoff and continue with independent research. Do not invent what the chat contained.
- Cite the share and any independently verified references in a concise research note or implementation handoff, including why each selected reference fits.

## Mandatory skill and research
- Use the `ui-ux-pro-max` skill for the full design and interaction task. Read its `SKILL.md`; use its design-system search for the product-wide direction and focused UX/animation/Next.js searches as relevant.
- Search current online references for motion/3D examples and asset licensing. Prefer primary source docs and actual license pages. Record the chosen sources and why they fit.
- The repository uses Next.js 16.4.6 with explicit breaking-change guidance. Before writing any code, read the applicable guides from `node_modules/next/dist/docs/`.

## Implementation expectations
- Inspect the current River design system, screens, shared components, responsive breakpoints, reduced-motion behavior, and visual tests before editing.
- Establish a consistent direction across welcome/sign-in and app screens. Do not add decorative effects that reduce readability, contrast, performance, or task clarity.
- Make desktop layouts deliberately use available width (e.g. considered rail/content/secondary regions where they help) and use a mobile-first single-column flow on smaller screens. Do not just stretch mobile content to enormous widths.
- Animations must explain state or create purposeful atmosphere, use appropriate timing, and honor `prefers-reduced-motion` plus the app's less-motion setting. Keep rendering light and avoid large client-only bundles.
- Do not introduce image/3D dependencies or external assets without demonstrating a concrete benefit and documenting the cost/license.
- Preserve semantic controls, visible focus, touch targets, contrast, and accessibility.

## Questions and handoff
Ask genuinely blocking questions in ordinary chat, without using a question tool. For non-blocking choices, make a clear design decision and state it.

## Deliverables
- Implement the selected visual direction and desktop/mobile refinements.
- Include concise source/license notes for any adopted reference or asset, including whether it was suggested by the shared chat or found independently.
- Summarize key decisions, changed files, and verification performed.

### Liquid loading reference
The user also suggested this liquid loading animation: https://ui.wensity.com/components/liquid-loading-animation

Review it as a candidate motion reference for FlowZone's themed loading state. Verify how it is implemented, its dependencies, performance, reduced-motion/accessibility behavior, and the component's license before copying or adapting code. It is a visual suggestion, not an instruction to adopt it unchanged; adapt the idea to FlowZone's river/eddy direction and keep loading status clear.
