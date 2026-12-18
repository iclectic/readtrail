import React, { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { DURATION, EASE_OUT, useTheme } from "../../theme";

type Props = {
  percent: number;
  accessibilityLabel?: string;
  tone?: "accent" | "gilt" | "night";
  thickness?: number;
  /** Animate from 0 on first render (hero visualisations only). */
  animateOnMount?: boolean;
};

/**
 * Progress bar whose fill glides between values.
 *
 * The fill is a full-width bar translated left by the unfilled amount —
 * transform only, no width/layout animation, so it stays on the UI thread
 * and the rounded leading edge is preserved. On first render it appears at
 * its value (a list of fifty bars all animating in is noise); later changes
 * — the page you just logged — animate, which is what makes progress felt.
 */
export function ProgressBar({
  percent,
  accessibilityLabel,
  tone = "accent",
  thickness = 6,
  animateOnMount = false,
}: Props) {
  const { colors, reduceMotion } = useTheme();
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const width = useSharedValue(0);
  const progress = useSharedValue(animateOnMount && !reduceMotion ? 0 : clamped / 100);
  const mounted = useRef(false);

  useEffect(() => {
    const target = clamped / 100;
    if (!mounted.current) {
      mounted.current = true;
      if (!(animateOnMount && !reduceMotion)) return;
    }
    progress.set(
      reduceMotion
        ? target
        : withTiming(target, { duration: DURATION.progress, easing: EASE_OUT })
    );
  }, [clamped, animateOnMount, reduceMotion, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: width.get(),
    transform: [{ translateX: (progress.get() - 1) * width.get() }],
  }));

  const track =
    tone === "night" ? colors.nightLine : tone === "gilt" ? colors.giltSoft : colors.line;
  const fill =
    tone === "night" ? colors.nightGilt : tone === "gilt" ? colors.gilt : colors.accent;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? `Progress ${Math.round(clamped)} percent`}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      onLayout={(e) => width.set(e.nativeEvent.layout.width)}
      style={[styles.track, { height: thickness, borderRadius: thickness, backgroundColor: track }]}
    >
      <Animated.View
        style={[styles.fill, { borderRadius: thickness, backgroundColor: fill }, fillStyle]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: "100%", overflow: "hidden" },
  fill: { position: "absolute", top: 0, bottom: 0, left: 0 },
});
