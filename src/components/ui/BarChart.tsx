import React, { useEffect, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { DURATION, EASE_OUT, useTheme } from "../../theme";
import { AppText } from "./AppText";

export type BarChartItem = {
  label: string;
  value: number;
};

type Props = {
  title: string;
  items: BarChartItem[];
  /** Accessible summary of the chart data */
  summary?: string;
  valueSuffix?: string;
  height?: number;
  /** Highlight the last bar (the current period). Default true. */
  highlightLast?: boolean;
};

function Bar({
  fraction,
  index,
  highlight,
  height,
}: {
  fraction: number;
  index: number;
  highlight: boolean;
  height: number;
}) {
  const { colors, reduceMotion } = useTheme();
  const grow = useSharedValue(reduceMotion ? fraction : 0);

  useEffect(() => {
    grow.set(
      reduceMotion
        ? fraction
        : withDelay(index * 35, withTiming(fraction, { duration: DURATION.progress, easing: EASE_OUT }))
    );
  }, [fraction, index, reduceMotion, grow]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - grow.get()) * height }],
  }));

  return (
    <View style={[styles.barTrack, { height }]}>
      <Animated.View
        style={[
          styles.bar,
          { height, backgroundColor: highlight ? colors.accent : colors.lineStrong },
          style,
        ]}
      />
    </View>
  );
}

/**
 * Column chart with no third-party dependency. Bars rise from the baseline
 * (a translate inside a clipped track — transform only), left to right with
 * a 35ms overlap so the series reads as one gesture. Values sit above each
 * bar; the whole chart is one accessible summary.
 */
export function BarChart({
  title,
  items,
  summary,
  valueSuffix = "",
  height = 120,
  highlightLast = true,
}: Props) {
  const max = useMemo(() => Math.max(1, ...items.map((item) => item.value)), [items]);
  const computedSummary =
    summary ?? items.map((item) => `${item.label}: ${item.value}${valueSuffix}`).join("; ");

  return (
    <View
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`${title}. ${computedSummary}`}
      style={{ gap: 10 }}
    >
      <AppText variant="label" tone="muted">
        {title}
      </AppText>
      <View style={styles.columns}>
        {items.map((item, i) => {
          const highlight = highlightLast && i === items.length - 1;
          return (
            <View key={`${item.label}-${i}`} style={styles.column}>
              <AppText
                variant="caption"
                tone={highlight ? "accent" : "subtle"}
                tabular
                numberOfLines={1}
                style={{ fontSize: 11 }}
              >
                {item.value > 0 ? item.value.toLocaleString("en-GB") : "–"}
              </AppText>
              <Bar
                fraction={Math.max(item.value > 0 ? 0.04 : 0, item.value / max)}
                index={i}
                highlight={highlight}
                height={height}
              />
              <AppText variant="caption" tone={highlight ? "ink" : "subtle"} numberOfLines={1}>
                {item.label}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  column: { flex: 1, alignItems: "center", gap: 6 },
  barTrack: { width: "100%", maxWidth: 34, overflow: "hidden", borderRadius: 6 },
  bar: { width: "100%", borderRadius: 6 },
});
