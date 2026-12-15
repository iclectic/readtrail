# ReadTrail design system — "Paper & Ink"

ReadTrail should feel like a well-made book: warm paper, sharp ink, one deep
green for action and a touch of gilt for things worth celebrating. Motion is
quiet and physical; nothing moves unless it explains something.

![Light](./redesign-light.png)
![Dark](./redesign-dark.png)

## Tokens (`src/theme/tokens.ts`)

| Group | Notes |
| --- | --- |
| Colour | `ink / inkMuted / inkSubtle` on `paper / paperElevated / paperSunken`; `accent` (+ `accentSoft`, `accentInk`); `gilt` (+ `giltSoft`) reserved for streaks, finishing and milestones; `night*` for the dark feature cards; `heat[0..4]` for activity. Light and dark palettes share every key. |
| Covers | `coverBindings` (8 cloth colours, picked by hashing the title) and `coverFoil` for the stamped title. |
| Type | Instrument Serif for `hero / display / headline / numeral / quote`; system sans for everything else. Serif falls back to Georgia / serif until fonts load. Dynamic Type is capped by `MAX_FONT_SIZE_MULTIPLIER`. |
| Space | `xxxs 2 · xxs 4 · xs 8 · sm 12 · md 16 · lg 24 · xl 32 · xxl 48 · xxxl 64`; screens use `md + 4` gutters. |
| Radii | `xs 4 · sm 8 · md 12 · lg 18 · xl 24 · pill`. Covers use `xs` — books are not pills. |
| Elevation | `elevation(0–3)` from the theme; only covers, floating bars and the toast use shadow. |
| Touch | 44 pt minimum; icon buttons extend with `hitSlop`. |

Contrast for every text/surface pair in both schemes is asserted in
`__tests__/utils/accessibility.test.ts`.

## Motion (`src/theme/motion.ts`)

| Token | Value | Use |
| --- | --- | --- |
| `press` | 120 ms, scale 0.97 | every Touchable |
| `quick` | 180 ms | chip colour, fades |
| `base` | 240 ms ease-in-out | list reflow, segmented pill |
| `progress` | 520 ms ease-out | bars and rings changing value |
| `SPRING.settle` | 400 ms, damping 1 | cover flight landing |
| `SPRING.delight` | 500 ms, damping 0.62 | finished-book check only |

Rules we hold to:

- **Frequency first.** Tab switches have no animation; actions repeated many
  times a day get under 150 ms or none. Celebration is kept for rare moments.
- **Ease-out in, faster out.** Nothing enters with ease-in; exits are ~20% shorter.
- **Never from nothing.** Scale starts at 0.9 or above, paired with opacity.
- **One entrance per container.** Virtualised rows never get `entering`; lists use
  `itemLayoutAnimation={REFLOW}` so they reflow on filter, sort and delete.
- **Transform and opacity only**, on the UI thread (Reanimated / CSS transitions).
- **Reduce motion** (app setting OR system) swaps movement for nothing or a fade,
  stops the skeleton pulse, timer sweep and scan line, and skips the cover flight.
- **Figures don't count up.** Numbers people read stay still; rings and bars carry the change.

## Signature interactions

1. **Cover flight.** `CoverFlightProvider` measures the tapped cover, draws it in
   an overlay and springs it onto the details hero once that has laid out. The
   details screen draws title, author and cover from the route `preview`
   immediately, so there is always a landing spot.
2. **Reading activity.** Night "trail" card: gilt streak numeral, 17-week heatmap
   revealing left to right, a plain-language reader insight, monthly rings.
3. **Tactile library.** Generated cloth covers; "Continue reading" shelf with a
   seated log button; rows reflow as filters change; selection mode raises a
   floating action bar.
4. **Fluid progress.** Bars and rings animate between values. Crossing 25/50/75%
   or finishing triggers a celebration card (`domain/milestones.ts`) from both
   progress logging and reading sessions.
5. **Editorial discovery.** Magazine masthead, a featured "Next up" card, and
   numbered recommendations.
