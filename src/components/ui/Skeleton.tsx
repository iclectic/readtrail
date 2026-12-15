import React from "react";
import { StyleSheet, View, type DimensionValue } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "../../theme";

type Props = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
};

const PULSE = {
  from: { opacity: 1 },
  to: { opacity: 0.45 },
};

/**
 * Loading placeholder. A gentle opacity pulse (CSS animation, UI thread) —
 * no sweeping shimmer, which reads as busy on a calm reading app. Static
 * under reduced motion.
 */
export function Skeleton({ width = "100%", height = 14, radius }: Props) {
  const { colors, radii, reduceMotion } = useTheme();
  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius ?? radii.xs,
          backgroundColor: colors.paperSunken,
        },
        reduceMotion
          ? null
          : {
              animationName: PULSE,
              animationDuration: 850,
              animationIterationCount: "infinite",
              animationDirection: "alternate",
              animationTimingFunction: "ease-in-out",
            },
      ]}
    />
  );
}

/** Placeholder shaped like a library row: cover, two lines, a bar. */
export function SkeletonBookRow() {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { paddingVertical: spacing.sm, gap: spacing.sm }]}>
      <Skeleton width={48} height={72} radius={4} />
      <View style={{ flex: 1, gap: 8, paddingTop: 4 }}>
        <Skeleton width="72%" height={16} />
        <Skeleton width="44%" height={12} />
        <View style={{ height: 10 }} />
        <Skeleton width="100%" height={5} radius={3} />
      </View>
    </View>
  );
}

/** Screen-level loading state: a few rows, announced once. */
export function SkeletonList({ rows = 5, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label}>
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonBookRow key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start" },
});
