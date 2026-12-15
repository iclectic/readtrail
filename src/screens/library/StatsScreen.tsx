import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Book, ProgressEntry, ReadingSession } from "../../domain/types";
import type { RootTabParamList } from "../../types/navigation";
import { getAllBooks, getAllProgressEntries, getAllSessions, getSettings } from "../../db";
import { computeReadingAnalytics, formatDuration } from "../../domain/analytics";
import { buildMonthlySeries } from "../../domain/charts";
import { evaluateAchievements } from "../../services/achievementsService";
import {
  ActivityHeatmap,
  AppText,
  BarChart,
  ListRow,
  ProgressRing,
  ScreenHeader,
  SectionHeader,
  Skeleton,
  StatTile,
  Surface,
} from "../../components";
import { ENTER_RISE, staggerDelay, useTheme } from "../../theme";
import { logger } from "../../utils/logger";

export function StatsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const [books, setBooks] = useState<Book[]>([]);
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [sessions, setSessions] = useState<ReadingSession[]>([]);
  const [streakEnabled, setStreakEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [achievements, setAchievements] = useState<string[]>([]);

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      const [booksData, entriesData, sessionsData, settings] = await Promise.all([
        getAllBooks(),
        getAllProgressEntries(),
        getAllSessions(),
        getSettings(),
      ]);
      setBooks(booksData);
      setEntries(entriesData);
      setSessions(sessionsData);
      setStreakEnabled(settings.streakTrackingEnabled);
      const unlocked = await evaluateAchievements({
        books: booksData,
        entries: entriesData,
        sessions: sessionsData,
      });
      setAchievements(unlocked.newlyUnlocked);
    } catch (e) {
      logger.error("[stats] failed to load data", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const stats = useMemo(
    () => computeReadingAnalytics(books, entries, sessions),
    [books, entries, sessions]
  );

  const monthly = useMemo(
    () => buildMonthlySeries(entries, sessions, books, 6),
    [entries, sessions, books]
  );

  const activity = useMemo(
    () => [...entries.map((e) => e.createdAt), ...sessions.map((x) => x.startedAt)],
    [entries, sessions]
  );

  const insight = useMemo(() => readerInsight(activity), [activity]);
  const monthMax = Math.max(1, ...monthly.map((m) => m.pages));

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper, paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.md + 4, gap: spacing.md }}
        accessibilityLabel="Loading insights">
        <Skeleton width={120} height={12} />
        <Skeleton width={180} height={36} />
        <Skeleton height={300} radius={radii.xl} />
        <Skeleton height={120} radius={radii.lg} />
      </View>
    );
  }

  const goTo = (screen: "ReadingMemory" | "AnnualReport" | "ReadingCalendar") =>
    navigation.navigate("LibraryTab", { screen, initial: false });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingBottom: insets.bottom + spacing.xxl,
        paddingHorizontal: spacing.md + 4,
        gap: spacing.lg,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
    >
      <ScreenHeader
        inset
        eyebrow="Calculated on this device"
        title="Insights"
        subtitle={stats.totalBooks === 0 ? "Add books and log progress to unlock richer insights." : undefined}
      />

      {achievements.length > 0 ? (
        <Animated.View
          entering={reduceMotion ? undefined : ENTER_RISE}
          style={[styles.banner, { backgroundColor: colors.giltSoft, borderRadius: radii.lg, padding: spacing.sm }]}
          accessibilityRole="alert"
        >
          <Ionicons name="ribbon" size={22} color={colors.gilt} />
          <View style={{ flex: 1 }}>
            <AppText variant="eyebrow" tone="gilt">
              Milestone unlocked
            </AppText>
            <AppText variant="bodyStrong">{achievements.join(", ")}</AppText>
          </View>
        </Animated.View>
      ) : null}

      {/* The trail: streak + heatmap on a night card. */}
      <View style={[styles.trail, { backgroundColor: colors.night, borderRadius: radii.xl, padding: spacing.lg, gap: spacing.lg }]}>
        <View
          accessible
          accessibilityLabel={
            streakEnabled
              ? `${stats.streakCurrent} day reading streak. Longest ${stats.streakLongest} days.`
              : "Streak tracking is off"
          }
        >
          <AppText variant="eyebrow" tone="nightMuted">
            {streakEnabled ? "Current streak" : "Streak tracking off"}
          </AppText>
          <View style={styles.streakLine}>
            <AppText variant="hero" tone="nightGilt" tabular style={styles.streakNumber}>
              {streakEnabled ? stats.streakCurrent : "—"}
            </AppText>
            <AppText variant="headline" tone="night" style={{ flexShrink: 1 }}>
              {stats.streakCurrent === 1 ? "day" : "days"}
              {"\n"}in a row
            </AppText>
          </View>
          <AppText variant="caption" tone="nightMuted">
            Longest {stats.streakLongest} days · {stats.updatesThisWeek} updates this week
          </AppText>
        </View>
        <ActivityHeatmap timestamps={activity} weeks={17} tone="night" animate={!reduceMotion} />
      </View>

      {insight ? (
        <View style={[styles.insight, { borderLeftColor: colors.gilt, paddingLeft: spacing.md }]}>
          <AppText variant="eyebrow" tone="gilt">
            Reader insight
          </AppText>
          <AppText variant="quote">{insight}</AppText>
        </View>
      ) : null}

      <View style={styles.tiles}>
        <StatTile label="Finished" value={String(stats.booksFinished)} icon="checkmark-done-outline" />
        <StatTile label="Reading" value={String(stats.booksReading)} icon="book-outline" />
        <StatTile label="Pages advanced" value={stats.pagesReadFromHistory.toLocaleString("en-GB")} icon="document-text-outline" />
        <StatTile label="Time reading" value={formatDuration(stats.totalReadingSeconds)} icon="time-outline" />
      </View>

      {/* Six months as rings, each relative to the best month. */}
      <View style={{ gap: spacing.sm }}>
        <SectionHeader title="Last six months" serif />
        <View style={styles.rings} accessibilityRole="summary" accessibilityLabel={monthly.map((m) => `${m.label}: ${m.pages} pages`).join(", ")}>
          {monthly.map((m, i) => (
            <View key={m.label} style={styles.ringCol} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <ProgressRing
                percent={(m.pages / monthMax) * 100}
                size={46}
                stroke={5}
                tone={i === monthly.length - 1 ? "gilt" : "accent"}
                animateOnMount
                delay={staggerDelay(i)}
              />
              <AppText variant="caption" tone="subtle">
                {m.label.split(" ")[0]}
              </AppText>
            </View>
          ))}
        </View>
        <BarChart
          title="Pages advanced"
          items={monthly.map((m) => ({
            label: m.label.split(" ")[0] ?? m.label,
            value: m.pages,
          }))}
          valueSuffix=" pages"
        />
      </View>

      <View style={styles.tiles}>
        <StatTile label="Total books" value={String(stats.totalBooks)} />
        <StatTile label="Want to read" value={String(stats.booksWantToRead)} />
        <StatTile label="Avg session" value={formatDuration(stats.averageSessionSeconds)} />
        <StatTile
          label="Average rating"
          value={stats.averageRating != null ? stats.averageRating.toFixed(1) : "—"}
        />
      </View>

      {Object.keys(stats.formatDistribution).length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <SectionHeader title="Formats" serif />
          <FormatBar distribution={stats.formatDistribution} />
        </View>
      ) : null}

      {stats.authorCounts.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <SectionHeader title="Most-read authors" serif />
          {stats.authorCounts.slice(0, 5).map((row, i) => (
            <View
              key={row.author}
              style={[styles.author, { borderBottomColor: colors.line }]}
              accessible
              accessibilityLabel={`${i + 1}. ${row.author}, ${row.count} book${row.count === 1 ? "" : "s"}`}
            >
              <AppText variant="numeral" tone="gilt" tabular style={{ width: 36 }}>
                {i + 1}
              </AppText>
              <AppText variant="body" style={{ flex: 1 }} numberOfLines={1}>
                {row.author}
              </AppText>
              <AppText variant="label" tone="subtle" tabular>
                {row.count}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}

      <Surface tone="raised" padding={0}>
        <ListRow title="Reading memory" subtitle="Revisit saved ideas" icon="sparkles-outline" iconTone="gilt" onPress={() => goTo("ReadingMemory")} />
        <ListRow title="Annual report" subtitle="Your year in books" icon="ribbon-outline" divider onPress={() => goTo("AnnualReport")} />
        <ListRow title="Calendar" subtitle="Day-by-day activity" icon="calendar-outline" divider onPress={() => goTo("ReadingCalendar")} />
      </Surface>
    </ScrollView>
  );
}

/** One proportional bar split by format, with a legend. */
function FormatBar({ distribution }: { distribution: Record<string, number> }) {
  const { colors, radii } = useTheme();
  const rows = Object.entries(distribution).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((sum, [, n]) => sum + n, 0) || 1;
  const swatches = [colors.accent, colors.gilt, colors.inkSubtle, colors.lineStrong];
  return (
    <View style={{ gap: 10 }} accessible accessibilityLabel={rows.map(([f, n]) => `${f}: ${n}`).join(", ")}>
      <View style={[styles.formatBar, { borderRadius: radii.pill, backgroundColor: colors.paperSunken }]}>
        {rows.map(([format, n], i) => (
          <View key={format} style={{ flex: n / total, backgroundColor: swatches[i % swatches.length] }} />
        ))}
      </View>
      <View style={styles.legend}>
        {rows.map(([format, n], i) => (
          <View key={format} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: swatches[i % swatches.length] }]} />
            <AppText variant="caption" tone="muted">
              {format[0]!.toUpperCase() + format.slice(1)} · {n}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

/** A single plain-language observation from local activity, or null if too little data. */
function readerInsight(timestamps: string[]): string | null {
  if (timestamps.length < 5) return null;
  const days = new Array(7).fill(0) as number[];
  const hours = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  for (const ts of timestamps) {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) continue;
    days[d.getDay()]! += 1;
    const h = d.getHours();
    if (h >= 5 && h < 12) hours.morning += 1;
    else if (h >= 12 && h < 17) hours.afternoon += 1;
    else if (h >= 17 && h < 22) hours.evening += 1;
    else hours.night += 1;
  }
  const best = days.indexOf(Math.max(...days));
  const part = (Object.entries(hours).sort((a, b) => b[1] - a[1])[0] ?? ["evening"])[0];
  const partLabel = part === "night" ? "late at night" : `in the ${part}`;
  return `You read most on ${WEEKDAYS[best]}, usually ${partLabel}.`;
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", alignItems: "center", gap: 12 },
  trail: {},
  streakLine: { flexDirection: "row", alignItems: "center", gap: 12 },
  streakNumber: { fontSize: 72, lineHeight: 80 },
  insight: { borderLeftWidth: 3, gap: 4 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  rings: { flexDirection: "row", justifyContent: "space-between" },
  ringCol: { alignItems: "center", gap: 6 },
  formatBar: { flexDirection: "row", height: 12, overflow: "hidden", gap: 2 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  author: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});
