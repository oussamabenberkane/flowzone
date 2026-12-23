# A working riverbank

> **Colours replaced 23 December 2026.** The owner chose the dusk palette. The colour values below are history; the current ones are in [the design system contract](../contracts/design-system.md). The layout, type and accessibility rules still apply.

## Interactive hero amendment (v1.2)

User direction now explicitly makes the river the page hero. The foundation ships a broad S-bend landscape in carved color planes: staggered cut banks, shallow water bands, sparse reeds, stones and conifers, with muted moonlight. Task leaves select an adjacent solid inspector; focus/open are explicit buttons. The previous thin decorative current is visually suppressed while the hero is present, keeping its canonical DOM rows. Mobile stacks compact scene then next action; scene hide retains inspector and list. Scene buttons toggle local daylight and optional movement. No sound, reward loop or automatic motion. Ten objects maximum desktop; first three on phones, with every task retained in the full list.

Critique: the initial calm shell alone did not fulfill the user's stronger landscape direction. The new hero spends visual emphasis in the river, keeping navigation and text quiet. It is an original SVG fallback, not a recreated logo or substitute 3D engine. 03 develops the lazy renderer against this direction; 07 combines it with 04's work pane without two competing scenes.

## Binding user amendment: dim backgrounds (v1.1)

Default to dark `#0f1a1c` page / `#162527` surface. The alternate day UI also remains dim: `#213335` page / `#293f40` surface, with `#f0f5f1` ink, `#c4d4ce` secondary ink, `#a3d8d0` action / `#102022` action text, `#345151` selection and `#b9dcff` focus. No light/cream page, card, editor or modal. Missions 02–07 inherit this requirement. World day/night remains independent of UI; no automatic brightening.

Design plan and critique, freeze v1. Apply frontend-design and ui-ux-pro-max to this existing Next app. The latter's design-system search (`ADHD productivity calm workspace`) returned Flat Design, short onboarding, visible focus and low-cost effects: useful for the work pane. Its generic Jakarta typeface, orange CTA and landing-page template were rejected because they erase the established river identity. Keep the diorama as the single expressive element; quiet everything around it.

## Direction board

| Material / reference within FlowZone                            | Design decision                                                                                                                      |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Existing winding SVG stream, task leaves and completion pebbles | Carved low-poly rounded banks, broad water planes; fixed elevated camera. Distance means selected order, never time/deadline urgency |
| Draft the project brief; Fix the bathroom tap                   | Left-aligned next action and ordered work on an opaque surface beside the scene; no text floating on water                           |
| Home and Work projects                                          | Sparse bank markers filter flat projects; conventional routes/search hold the full collection                                        |
| Brief outline; Journal                                          | Editor takes the width; scene becomes a quiet collapsible strip, no suggestions while writing                                        |
| Existing FlowZone wordmark and river icon                       | Preserve exact bytes/artwork and heading styling, no regenerated logos                                                               |

Core palette: Deep water #17292b, River #1f6266, Foam #f8fbf8, Shallows #edf2ee, Reed #3f7046, Moonwater #7fc4c1. Newsreader 500 headings (2.25/1.75/1.4rem), Atkinson interface (1.0625rem, 1.55), optional Lexend (1.7). Prose max 65–75ch. 4px rhythm. 10px fields, 16px work surface, 24px scene/sheet: hierarchy rather than identical cards. No extra display fonts, gradient trim, all-caps labels or repeating card dashboard.

## Wireframes with real content

```text
1440 × 900
┌───────────────┬────────────────────────────────────────────────────────┐
│ FlowZone      │ Search  Commands                      Ask     Capture │
│ Today         ├────────────────────────────────────────────────────────┤
│ Inbox         │ Today · Tuesday 8 December                             │
│ Projects      ├───────────────────────────────┬────────────────────────┤
│ Notes         │ Working riverbank             │ Next: Draft the brief  │
│ Settings      │ stable elevated landscape     │ Focus / inspect        │
│               │ two leaves → pebbles          │ 1 Draft project brief  │
│ Account       │ Still / scene visibility      │ 2 Fix bathroom tap     │
│               ├───────────────────────────────┴────────────────────────┤
│               │ Fresh look: Sort the winter clothes · Look at this     │
└───────────────┴────────────────────────────────────────────────────────┘
768 × 1024
┌────────────────────────────────────────────────┐
│ FlowZone       Search  Commands  Ask   Capture  │
│ Today · Tuesday 8 December                     │
│ [River scene ▾] collapsible shallow strip      │
│ Next: Draft the project brief · Focus          │
│ 1 Draft the project brief                      │
│ 2 Fix the bathroom tap                         │
│ Fresh look: Sort the winter clothes            │
│ Today    Inbox    Projects    Notes   Settings │
└────────────────────────────────────────────────┘
390 × 844 (320 reflows without hiding actions)
┌─────────────────────────────┐
│ FlowZone            Capture │
│ Search   Commands      Ask  │
│ Today                       │
│ [River scene ▾]             │
│ Next: Draft the brief       │
│ Focus / open details        │
│ Ordered tasks + buttons     │
│ Today Inbox Projects Notes  │
│                   Settings  │
│ safe-area clearance         │
└─────────────────────────────┘
```

Navigation stays one five-link structure. Below 960px bottom nav; wrapping labels grow it at large text with matching content clearance. Top actions wrap instead of hiding Search/Commands/Capture. Dialog uses full mobile height, scrollable body and persistent labelled Close. Desktop composition uses minmax(0, 1.5fr) / minmax(18rem, 1fr); below 1100px a single work pane with optional collapsed scene. DOM work precedes optional scene in accessibility order. Notes/writing always prioritizes editor. No renderer is imported by the shell.

## Paired semantic tokens

| Role                           | Day UI            | Night UI          |
| ------------------------------ | ----------------- | ----------------- |
| page / text                    | #213335 / #f0f5f1 | #0f1a1c / #e3ece8 |
| solid surface / secondary text | #293f40 / #c4d4ce | #162527 / #a9bbb6 |
| action / action text           | #a3d8d0 / #102022 | #7fc4c1 / #0c1718 |
| selected surface / text        | #345151 / #a3d8d0 | #22393b / #7fc4c1 |
| focus on surface               | #b9dcff           | #9fd8ff           |
| control boundary               | #819b95           | #738e89           |

UI colors are independent of woodland/moonlit and day/night world lighting: the four environment/light combinations use identical semantic UI pairs. Measured ratios are recorded in VALIDATION-01.md. `--line` is a decorative divider; `--control-line` carries field/control boundaries. Focus hierarchy: primary next task in content, Capture persistent, Search and Commands visible, optional assistant quiet. Scene controls never cover DOM focus.

## Motion, sound, states

Quiet is still with optional progress and unsolicited AI off. Balanced/Expressive are previews until account adapter saves explicit settings. Functional transitions 160–220ms; completion max 520ms, local only, undo and polite status. OS reduce overrides manual modes. Sound independent, initially off, gesture required, mute survives all scene/light changes. No background reward loop, no arrival delay gate. See CONTRACTS.md state matrix.

Critique before build: a second decorative river in the shell would duplicate WaterScene and reduce useful width, so ship a composition component for 03/04 instead. Remove translucent topbar blur: text belongs on solid surfaces. Do not change protected wordmark styling. Keep conventional navigation names; no nautical aliases to learn. Repeated pills for every setting are unnecessary; use fieldsets, readable descriptions and native inputs.
