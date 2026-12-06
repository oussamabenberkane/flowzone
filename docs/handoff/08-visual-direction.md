# FlowZone visual direction

## Direction

Keep the River identity: warm paper, deep teal, Newsreader headlines, and the existing
accessible Atkinson interface font. Use an original, quiet waterline illustration to give the
signed-out front door a stronger sense of place. On wide screens, let Today open into a plan
region and a smaller eddy/reflection region; below that breakpoint, retain the same single
column and reading order. Keep the existing one-time stream entrance and action feedback. No
ambient loop or 3D scene is needed for a task-planning interface.

## Research and attribution

- [User-provided shared chat](https://chatgpt.com/share/6b151e87-7e90-83e9-9a5f-c80982f9e0dd): the current browser retrieval exposes only a “Check out this chat” link, not the conversation. Its contents and suggested references could not be independently confirmed in this pass. FlowZone's task stream remains semantic HTML rather than a 3D scene.
- [First water-view image](https://chatgpt.com/s/i_6b15246c14408191a29989b9bbf0c5c0) and [second water-view image](https://chatgpt.com/s/i_6b15244ea5e48191874f7350cfd2688a): both shared links returned a title page without the image. The Water view therefore follows the request and FlowZone's existing River theme rather than copying unseen details.
- [Motion's `animate` API](https://motion.dev/docs/animate) documents `motion/mini`, which animates HTML/SVG styles with the Web Animations API. [Motion's accessibility guide](https://motion.dev/docs/react-accessibility) recommends adapting or disabling movement for reduced-motion users. The completion count animation checks both the device preference and FlowZone's Less motion setting.
- [Motion's MIT license](https://github.com/motiondivision/motion/blob/main/LICENSE.md) and [package metadata](https://github.com/motiondivision/motion/blob/main/packages/motion/package.json) were checked before installation.
- [three.js documentation](https://threejs.org/docs/) and [MIT license](https://github.com/mrdoob/three.js/blob/dev/LICENSE): independently checked as the 3D option. It is MIT-licensed, but no Three.js package or asset was added. A WebGL scene would add runtime and GPU work without improving the core planning task.
- [Wensity's liquid loader](https://ui.wensity.com/components/liquid-loading-animation) was supplied as a motion reference. Its page describes a React/Tailwind SVG with indeterminate and progress modes, off-screen pausing, and reduced-motion support. The component is marked Pro; [Wensity's commercial license](https://ui.wensity.com/license) restricts redistribution of proprietary source. We did not install or copy it. FlowZone's shared loading line now uses an original three-line SVG ripple with a visible text status, CSS-only opacity animation, and a static state under reduced motion or Less motion.
- [MDN's reduced-motion guide](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) supports removing or reducing nonessential motion. The ripple CSS runs only with `no-preference` and without FlowZone's Less motion setting.

## Assets and cost

The sign-in waterline is original SVG authored in the app, decorative to assistive technology,
and uses River theme tokens. Provider logos are self-hosted copies of official marks:
[Google's G asset](https://developers.google.com/static/identity/images/g-logo.png) and
[OpenAI's favicon SVG](https://openai.com/favicon.svg), used in the corresponding provider
buttons. Follow [Google's sign-in button branding rules](https://developers.google.com/identity/branding-guidelines)
and [OpenAI's mark guidelines](https://openai.com/brand/); neither mark is modified or implies
endorsement. These files add no runtime dependency and are not hotlinked.

Today's stream uses an original static SVG path and the existing leaf controls. Exactly one
animation library was added: `motion@15.0.1`. A minified esbuild browser bundle of the actual
`motion/mini` `animate` import measured **8,591 bytes raw / 3,293 bytes gzip** (React excluded;
this is an isolated import measurement, not a Next.js route chunk). The full React `motion` plus
`useReducedMotion` import measured 154,259 bytes raw / 55,216 bytes gzip by the same method, so
the mini import suits this single state cue. The npm package reports 1,100,032 unpacked bytes;
its bundled client cost is smaller because unused exports are removed.

## Implementation and checks

- Updated the sign-in page with a responsive story-and-entry composition and an original river
  contour motif.
- Added an original, dependency-free ripple to shared loading states. Its text remains visible
  and announced; the ripple is decorative and stays still when motion is reduced.
- Added provider marks, removed the explanatory ChatGPT paragraph, and moved the “Coming soon”
  status into a hover/focus tooltip with an accessible name.
- Water is the default view; List remains in the switch. Water shows the plan in order, each
  task's state, progress, and the existing completion, reorder, remove, and focus controls. A
  short opacity cue follows completion only when motion is allowed.
- Widened the Today canvas on desktop and set its supporting sections beside the plan;
  narrow layouts retain their existing vertical order.
- Widened the Inbox, Projects, Notes, and Settings overview canvases on desktop. Inbox keeps
  its task list readable beside a short Today/Projects guide; Projects and Notes use two-column
  link cards when there is room. Detail editors and Focus retain a shorter reading line. The
  shared page heading has a subtle separator, and small screens remain single-column.
- Read the installed Next.js 16.4.6 App Router CSS, layouts/pages, and Server/Client Components
  guides before editing. Reviewed the existing responsive and visual/accessibility coverage;
  the repository has responsive and accessibility Playwright specs but no screenshot-based
  visual tests.
- Verified the changed Today components with ESLint and Prettier and checked the diff for
  whitespace errors. Type checking currently stops at an unrelated existing `chatgpt` union
  mismatch in `src/server/env.ts:266`.
- Inspected a temporary representative Today layout using the app's CSS at 390px and 1280px.
  The 390px view did not overflow horizontally; desktop cards use the wider plan region.
  Checked light and dark themes at both widths and the Less motion setting in dark mode.
  Switch and task controls measured at least 44px in the preview. Text contrast against the
  task surface measured 14.51:1 / 7.52:1 (light ink / soft ink) and 13.12:1 / 7.88:1 (dark).
  A 320px light view at the largest text setting also stayed within the viewport after
  tightening the stream inset and letting task controls wrap.
  The local Today route redirects to sign-in, so this preview did not exercise live task actions.
