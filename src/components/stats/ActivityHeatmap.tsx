import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { activityGrid } from "../../domain/streaks";
import { EASE_OUT, useTheme } from "../../theme";
import { AppText } from "../ui/AppText";

type Props = {
  timestamps: string[];
  weeks?: number;
  tone?: "paper" | "night";
  /** Play the left-to-right reveal (first view only). */
  animate?: boolean;
};

const NIGHT_HEAT = ["#1D4038", "#2E6253", "#4B8C72", "#A6C98F", "#E6B65C"];
const DAY_LABELS = ["M", "", "W", "", "F", "", "S"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * The reading trail: one square per day, Monday→Sunday down each column,
 * oldest week on the left. On the night surface the busiest days glow gilt.
 *
 * Entrance: the columns reveal left→right as one wave (opacity only, delays
 * eased so the gaps shrink, whole wave ≤ 300ms) — time flowing forward. It
 * plays once per mount and not under reduced motion. Cells aren't individual
 * accessibility elements (126 stops would be noise); the grid has a summary.
 */
export function ActivityHeatmap({ timestamps, weeks = 18, tone = "paper", animate = true }: Props) {
  const { colors, reduceMotion } = useTheme();
  const grid = useMemo(() => activityGrid(timestamps, weeks), [timestamps, weeks]);
  const heat = tone === "night" ? NIGHT_HEAT : colors.heat;
  const labelTone = tone === "night" ? "nightMuted" : "subtle";

  const { activeDays, busiest } = useMemo(() => {
    let active = 0;
    let best: { key: string; count: number } | null = null;
    for (const col of grid) {
      for (const d of col) {
        if (d.count > 0) active += 1;
        if (d.count > 0 && (!best || d.count > best.count)) best = { key: d.key, count: d.count };
      }
    }
    return { activeDays: active, busiest: best };
  }, [grid]);

  const monthLabels = grid.map((col, i) => {
    const first = col.find((d) => d.key.endsWith("-01"));
    if (first) return MONTHS[Number(first.key.slice(5, 7)) - 1];
    if (i !== 0) return "";
    // Only label the leading partial month if the next label is far enough away not to collide.
    const nextLabelled = grid.findIndex((c) => c.some((d) => d.key.endsWith("-01")));
    return nextLabelled === -1 || nextLabelled > 2 ? MONTHS[Number(col[0]!.key.slice(5, 7)) - 1] : "";
  });

  const summary = `Reading activity, last ${weeks} weeks: ${activeDays} active day${activeDays === 1 ? "" : "s"}${
    busiest ? `. Busiest day ${busiest.key} with ${busiest.count} entries` : ""
  }.`;

  const play = animate && !reduceMotion;
  const n = grid.length;

  return (
    <View accessible accessibilityRole="summary" accessibilityLabel={summary} style={{ gap: 6 }}>
      <View style={styles.row}>
        <View style={styles.dayCol} />
        {monthLabels.map((m, i) => (
          <View key={i} style={styles.col}>
            <AppText variant="caption" tone={labelTone} style={styles.month}>
              {m}
            </AppText>
          </View>
        ))}
      </View>
      <View style={styles.row}>
        <View style={styles.dayCol}>
          {DAY_LABELS.map((d, i) => (
            <View key={i} style={styles.dayCell}>
              <AppText variant="caption" tone={labelTone} style={styles.dayLabel}>
                {d}
              </AppText>
            </View>
          ))}
        </View>
        {grid.map((col, i) => (
          <Animated.View
            key={col[0]!.key}
            entering={
              play
                ? FadeIn.duration(220)
                    .easing(EASE_OUT)
                    .delay(Math.round(260 * Math.pow(i / Math.max(1, n - 1), 0.7)))
                : undefined
            }
            style={styles.col}
          >
            {col.map((day) => (
              <View key={day.key} style={styles.cellWrap}>
                <View
                  style={[
                    styles.cell,
                    {
                      backgroundColor: heat[day.level],
                      opacity: day.inRange ? 1 : 0,
                    },
                  ]}
                />
              </View>
            ))}
          </Animated.View>
        ))}
      </View>
      <View style={[styles.legend]}>
        <AppText variant="caption" tone={labelTone}>
          Less
        </AppText>
        {heat.map((c) => (
          <View key={c} style={[styles.legendCell, { backgroundColor: c }]} />
        ))}
        <AppText variant="caption" tone={labelTone}>
          More
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  dayCol: { width: 16 },
  dayCell: { aspectRatio: 1, justifyContent: "center" },
  dayLabel: { fontSize: 9, lineHeight: 11 },
  col: { flex: 1, height: 12 },
  // Absolutely placed so a label may run across the narrow columns after it.
  month: { position: "absolute", left: 0, fontSize: 10, lineHeight: 12, width: 48 },
  cellWrap: { aspectRatio: 1, padding: 1.5 },
  cell: { flex: 1, borderRadius: 3 },
  legend: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-end" },
  legendCell: { width: 10, height: 10, borderRadius: 2 },
});
