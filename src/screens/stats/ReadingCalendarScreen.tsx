import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeInLeft, FadeInRight } from "react-native-reanimated";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getAllProgressEntries, getAllSessions } from "../../db";
import { readingCalendar } from "../../domain/streaks";
import { AppText, IconButton, ScreenHeader, StatTile } from "../../components";
import { EASE_OUT, useTheme } from "../../theme";
import { logger } from "../../utils/logger";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function mondayBasedWeekday(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
}

export function ReadingCalendarScreen() {
  const insets = useSafeAreaInsets();
  const { colors, spacing, radii, scheme, reduceMotion } = useTheme();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [direction, setDirection] = useState(1);
  const [counts, setCounts] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    try {
      const [entries, sessions] = await Promise.all([
        getAllProgressEntries(),
        getAllSessions(),
      ]);
      const stamps = [
        ...entries.map((e) => e.createdAt),
        ...sessions.map((s) => s.startedAt),
      ];
      setCounts(readingCalendar(stamps, year, month));
    } catch (e) {
      logger.error("[calendar] load failed", e);
    }
  }, [year, month]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const cells = useMemo(() => {
    const total = daysInMonth(year, month);
    const first = new Date(year, month - 1, 1);
    const offset = mondayBasedWeekday(first);
    const items: { key: string; label: string; count: number; empty?: boolean }[] = [];
    for (let i = 0; i < offset; i++) {
      items.push({ key: `e-${i}`, label: "", count: 0, empty: true });
    }
    for (let day = 1; day <= total; day++) {
      const key = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      items.push({ key, label: String(day), count: counts[key] ?? 0 });
    }
    return items;
  }, [year, month, counts]);

  const title = new Date(year, month - 1, 1).toLocaleString("en-GB", {
    month: "long",
    year: "numeric",
  });

  function shiftMonth(delta: number) {
    setDirection(delta);
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  }

  const activeDays = Object.values(counts).filter((n) => n > 0).length;
  const totalActivity = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  // Light cells take ink text; the two deepest take the contrasting tone.
  const deepText = scheme === "dark" ? colors.accentInk : "#FFFFFF";
  const enter = direction > 0 ? MONTH_IN_NEXT : MONTH_IN_PREV;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingTop: spacing.sm,
        paddingBottom: insets.bottom + spacing.xl,
        paddingHorizontal: spacing.md + 4,
        gap: spacing.lg,
      }}
    >
      <ScreenHeader
        compact
        eyebrow="Calendar"
        title={title}
        subtitle="Days with progress updates or reading sessions."
        actions={
          <>
            <IconButton icon="chevron-back" label="Previous month" variant="outline" onPress={() => shiftMonth(-1)} />
            <IconButton
              icon="chevron-forward"
              label="Next month"
              variant="outline"
              disabled={isCurrentMonth}
              onPress={() => shiftMonth(1)}
            />
          </>
        }
      />

      <View style={styles.tiles}>
        <StatTile label="Active days" value={String(activeDays)} icon="flame-outline" />
        <StatTile label="Updates & sessions" value={String(totalActivity)} icon="pulse-outline" />
      </View>

      <View style={{ gap: spacing.xs }}>
        <View style={styles.weekRow} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {WEEKDAYS.map((d) => (
            <AppText key={d} variant="caption" tone="subtle" align="center" style={styles.weekLabel}>
              {d}
            </AppText>
          ))}
        </View>

        <Animated.View key={`${year}-${month}`} entering={reduceMotion ? undefined : enter} style={styles.grid}>
          {cells.map((cell) => {
            if (cell.empty) {
              return <View key={cell.key} style={styles.cell} />;
            }
            const level = Math.min(4, cell.count);
            const isToday = cell.key === todayKey;
            return (
              <View key={cell.key} style={styles.cell}>
                <View
                  accessible
                  accessibilityLabel={`${cell.label} ${title}${isToday ? ", today" : ""}: ${cell.count} reading activit${cell.count === 1 ? "y" : "ies"}`}
                  style={[
                    styles.day,
                    {
                      backgroundColor: colors.heat[level],
                      borderRadius: radii.sm,
                      borderWidth: isToday ? 2 : 0,
                      borderColor: colors.gilt,
                    },
                  ]}
                >
                  <AppText
                    variant="label"
                    tabular
                    style={{ color: level >= 3 ? deepText : colors.ink }}
                  >
                    {cell.label}
                  </AppText>
                </View>
              </View>
            );
          })}
        </Animated.View>

        <View style={styles.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <AppText variant="caption" tone="subtle">
            Less
          </AppText>
          {colors.heat.map((c) => (
            <View key={c} style={[styles.swatch, { backgroundColor: c, borderRadius: 3 }]} />
          ))}
          <AppText variant="caption" tone="subtle">
            More
          </AppText>
        </View>
      </View>
    </ScrollView>
  );
}

const MONTH_IN_NEXT = FadeInRight.duration(240).easing(EASE_OUT);
const MONTH_IN_PREV = FadeInLeft.duration(240).easing(EASE_OUT);

const styles = StyleSheet.create({
  tiles: { flexDirection: "row", gap: 10 },
  weekRow: { flexDirection: "row" },
  weekLabel: { width: `${100 / 7}%` },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 2 },
  day: { flex: 1, alignItems: "center", justifyContent: "center" },
  legend: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 4, marginTop: 8 },
  swatch: { width: 12, height: 12 },
});
