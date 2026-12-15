import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { DURATION, EASE_IN_OUT, useTheme } from "../../theme";
import { selectionHaptic } from "../../utils/haptics";
import { AppText } from "./AppText";

export type Segment<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  tone?: "paper" | "night";
};

/**
 * Segmented control with a sliding selection pill.
 *
 * Measured once with onLayout, then the pill moves with transforms on the UI
 * thread (ease-in-out: it travels across the control, it doesn't enter).
 * Width animation is the sanctioned exception: the pill is absolutely
 * positioned with no children, so nothing else re-lays-out, and its rounded
 * ends survive (scaleX would smear them). The haptic fires on press, not when
 * the pill lands.
 */
export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  accessibilityLabel,
  tone = "paper",
}: Props<T>) {
  const { colors, radii, reduceMotion } = useTheme();
  const [layouts, setLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const ready = useSharedValue(0);

  useEffect(() => {
    const l = layouts[value];
    if (!l) return;
    const first = ready.get() === 0;
    if (first || reduceMotion) {
      x.set(l.x);
      w.set(l.width);
      ready.set(1);
      return;
    }
    x.set(withTiming(l.x, { duration: DURATION.base, easing: EASE_IN_OUT }));
    w.set(withTiming(l.width, { duration: DURATION.base, easing: EASE_IN_OUT }));
  }, [value, layouts, reduceMotion, x, w, ready]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: ready.get(),
    width: w.get(),
    transform: [{ translateX: x.get() }],
  }));

  const night = tone === "night";
  const trackBg = night ? colors.nightRaised : colors.paperSunken;
  const pillBg = night ? colors.nightGilt : colors.paperElevated;

  const onSegmentLayout = (key: string) => (e: LayoutChangeEvent) => {
    const { x: lx, width } = e.nativeEvent.layout;
    setLayouts((prev) =>
      prev[key]?.x === lx && prev[key]?.width === width
        ? prev
        : { ...prev, [key]: { x: lx, width } }
    );
  };

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: trackBg, borderRadius: radii.md }]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pill,
          { backgroundColor: pillBg, borderRadius: radii.md - 3 },
          night ? null : styles.pillShadow,
          pillStyle,
        ]}
      />
      {segments.map((segment) => {
        const selected = segment.value === value;
        const fg = night
          ? selected
            ? colors.night
            : colors.nightMuted
          : selected
            ? colors.ink
            : colors.inkMuted;
        return (
          <Pressable
            key={segment.value}
            onLayout={onSegmentLayout(segment.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={segment.label}
            onPress={() => {
              if (segment.value === value) return;
              selectionHaptic();
              onChange(segment.value);
            }}
            hitSlop={{ top: 4, bottom: 4 }}
            style={styles.segment}
          >
            <AppText variant="label" style={{ color: fg }} numberOfLines={1}>
              {segment.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: "row", padding: 3, minHeight: 40 },
  pill: { position: "absolute", top: 3, bottom: 3, left: 0 },
  pillShadow: {
    shadowColor: "#2A2117",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
});
