import {
  cubicBezier,
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  LinearTransition,
  ReduceMotion,
} from "react-native-reanimated";
import { motionTokens } from "./tokens";

const b = motionTokens.bezier;

/** Strong ease-out — entering, exiting, default UI. Never use ease-in on UI. */
export const EASE_OUT = Easing.bezier(b.out[0], b.out[1], b.out[2], b.out[3]);
/** Strong ease-in-out — elements moving across the screen (pills, morphs). */
export const EASE_IN_OUT = Easing.bezier(b.inOut[0], b.inOut[1], b.inOut[2], b.inOut[3]);
/** iOS sheet curve — steep start, gentle settle. */
export const EASE_SHEET = Easing.bezier(b.sheet[0], b.sheet[1], b.sheet[2], b.sheet[3]);

/** Timing functions for Reanimated CSS transitions (UI thread). */
export const CSS_EASE_OUT = cubicBezier(b.out[0], b.out[1], b.out[2], b.out[3]);
export const CSS_EASE_IN_OUT = cubicBezier(b.inOut[0], b.inOut[1], b.inOut[2], b.inOut[3]);

export const DURATION = motionTokens.duration;

/** Spring configs in Apple's duration + dampingRatio form. */
export const SPRING = {
  settle: { ...motionTokens.spring.settle, reduceMotion: ReduceMotion.System },
  snap: { ...motionTokens.spring.snap, reduceMotion: ReduceMotion.System },
  sheet: { ...motionTokens.spring.sheet, reduceMotion: ReduceMotion.System },
  delight: { ...motionTokens.spring.delight, reduceMotion: ReduceMotion.System },
} as const;

/*
 * Layout-animation builders live at module scope: building them inline in JSX
 * rebuilds the builder on every render (Reanimated docs / animate-expo).
 */

/** Content the user asked for appearing in place: fade + 8px rise. */
export const ENTER_RISE = FadeInDown.duration(DURATION.base).easing(EASE_OUT);
/** Plain crossfade entrance, used when movement would be noise. */
export const ENTER_FADE = FadeIn.duration(DURATION.quick).easing(EASE_OUT);
/** Exits are ~20% faster than entrances and leave the way they came. */
export const EXIT_FADE = FadeOut.duration(150).easing(EASE_OUT);
export const EXIT_SINK = FadeOutDown.duration(200).easing(EASE_OUT);
/** List reflow when items are filtered, sorted, added or removed. */
export const REFLOW = LinearTransition.duration(DURATION.base).easing(EASE_IN_OUT);

/** Non-uniform stagger: gaps shrink as the group goes on (reads as a wave). */
export function staggerDelay(index: number, base: number = motionTokens.stagger): number {
  if (index <= 0) return 0;
  // 40, 74, 103, 128, 149… capped so item N never waits N × base.
  return Math.round(Math.min(base * (1 - Math.pow(0.85, index)) / 0.15, 260));
}

/** Entrance for the i-th member of a small group (first-run / rare moments). */
export function enterStaggered(index: number) {
  return FadeInDown.duration(DURATION.slow).delay(staggerDelay(index)).easing(EASE_OUT);
}
