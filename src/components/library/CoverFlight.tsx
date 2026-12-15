import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { EASE_OUT, SPRING, useTheme } from "../../theme";
// BookCover imports this module for the hidden-style hook; the overlay renders
// a cover lazily via the render prop below to keep the import graph acyclic.

type Rect = { x: number; y: number; width: number; height: number };
type Snapshot = { uri?: string | null; title: string; author?: string };
type Flight = { id: string; source: Rect; cover: Snapshot };

type CoverFlightValue = {
  flyingId: SharedValue<string>;
  /** Called on press, before navigating: lifts the cover off the list. */
  launch: (id: string, node: View | null, cover: Snapshot) => void;
  /** Called by the destination once its hero cover has laid out. */
  arrive: (id: string, node: View | null) => void;
};

const noop = () => undefined;
const CoverFlightContext = createContext<CoverFlightValue | null>(null);

const TARGET_TIMEOUT_MS = 700;

/**
 * Signature interaction: the cover flight.
 *
 * Tapping a book lifts its cover out of the list and carries it to the hero
 * position on the details screen while the screen itself crossfades
 * underneath (native-stack `fade`, so the destination doesn't move while we
 * measure it). Both real covers are hidden while the flying copy is in the
 * air, then revealed in the same frame it lands, so the eye sees one object
 * travel.
 *
 * - Transforms only (translate + scale), driven on the UI thread.
 * - Spring with dampingRatio 1: it's a reposition, no momentum, no bounce.
 * - Measured once at each end, never per frame.
 * - Skipped entirely under reduced motion: the screen just fades.
 * - If the destination never reports in (error, slow load), the copy fades
 *   out after 700ms instead of hanging.
 */
export function CoverFlightProvider({
  children,
  renderCover,
}: {
  children: React.ReactNode;
  renderCover: (cover: Snapshot, width: number, height: number) => React.ReactNode;
}) {
  const { reduceMotion } = useTheme();
  const flyingId = useSharedValue("");
  const [flight, setFlight] = useState<Flight | null>(null);
  const flightRef = useRef<Flight | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);
  // The overlay renders at the *destination* size and is scaled down to the
  // source; we don't know the destination yet at launch, so use a fixed box.
  const box = useRef({ width: 148, height: 222 });

  const finish = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = null;
    flightRef.current = null;
    flyingId.set("");
    opacity.set(0);
    setFlight(null);
  }, [flyingId, opacity]);

  const place = useCallback(
    (rect: Rect) => {
      const { width: W, height: H } = box.current;
      const s = rect.width / W;
      return {
        s,
        x: rect.x - W / 2 + (s * W) / 2,
        y: rect.y - H / 2 + (s * H) / 2,
        h: rect.height / H,
      };
    },
    []
  );

  const launch = useCallback(
    (id: string, node: View | null, cover: Snapshot) => {
      if (reduceMotion || !node) return;
      node.measureInWindow((x, y, width, height) => {
        if (!width || !height) return;
        const source = { x, y, width, height };
        const next = { id, source, cover };
        flightRef.current = next;
        const p = place(source);
        tx.set(p.x);
        ty.set(p.y);
        scale.set(p.s);
        opacity.set(1);
        flyingId.set(id);
        setFlight(next);
        if (timeout.current) clearTimeout(timeout.current);
        timeout.current = setTimeout(() => {
          opacity.set(
            withTiming(0, { duration: 150, easing: EASE_OUT }, (done) => {
              if (done) scheduleOnRN(finish);
            })
          );
        }, TARGET_TIMEOUT_MS);
      });
    },
    [reduceMotion, place, tx, ty, scale, opacity, flyingId, finish]
  );

  const arrive = useCallback(
    (id: string, node: View | null) => {
      const current = flightRef.current;
      if (!current || current.id !== id || !node) return;
      node.measureInWindow((x, y, width, height) => {
        if (!flightRef.current || flightRef.current.id !== id || !width) return;
        if (timeout.current) clearTimeout(timeout.current);
        timeout.current = null;
        box.current = { width, height };
        // Re-seat the copy at the source for the true destination box size,
        // then fly. Both writes happen before the next frame.
        const from = place(current.source);
        tx.set(from.x);
        ty.set(from.y);
        scale.set(from.s);
        setFlight({ ...current });
        tx.set(withSpring(x, SPRING.settle));
        ty.set(withSpring(y, SPRING.settle));
        scale.set(
          withSpring(1, SPRING.settle, (done) => {
            if (done) scheduleOnRN(finish);
          })
        );
      });
    },
    [place, tx, ty, scale, finish]
  );

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateX: tx.get() }, { translateY: ty.get() }, { scale: scale.get() }],
  }));

  const value = useMemo(() => ({ flyingId, launch, arrive }), [flyingId, launch, arrive]);

  return (
    <CoverFlightContext.Provider value={value}>
      {children}
      {flight ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden>
          <Animated.View
            style={[
              styles.overlay,
              { width: box.current.width, height: box.current.height },
              overlayStyle,
            ]}
          >
            {renderCover(flight.cover, box.current.width, box.current.height)}
          </Animated.View>
        </View>
      ) : null}
    </CoverFlightContext.Provider>
  );
}

export function useCoverFlight(): CoverFlightValue {
  const ctx = useContext(CoverFlightContext);
  const fallback = useSharedValue("");
  return ctx ?? { flyingId: fallback, launch: noop, arrive: noop };
}

/** Hides a cover while its copy is in flight. No-op without a transitionId. */
export function useCoverFlightHiddenStyle(transitionId?: string) {
  const { flyingId } = useCoverFlight();
  const id = transitionId ?? "";
  return useAnimatedStyle(() => ({
    opacity: id !== "" && flyingId.get() === id ? 0 : 1,
  }));
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", left: 0, top: 0 },
});
