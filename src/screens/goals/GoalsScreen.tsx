import React, { useCallback, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Goal, GoalType, ProgressEntry, ReadingSession, Book } from "../../domain/types";
import { GOAL_TYPES } from "../../domain/types";
import {
  createId,
  defaultTargetForType,
  goalProgress,
  goalTypeLabel,
  periodBoundsForType,
  pagesReadDelta,
} from "../../domain";
import {
  createGoal,
  deleteGoal,
  getActiveGoals,
  getAllBooks,
  getAllProgressEntries,
  getAllSessions,
  updateGoal,
} from "../../db";
import {
  AppText,
  Button,
  Chip,
  EmptyState,
  IconButton,
  ProgressRing,
  ScreenHeader,
  Stepper,
  useFeedback,
} from "../../components";
import { EXIT_FADE, REFLOW, staggerDelay, useTheme } from "../../theme";
import { successHaptic, warningHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

export function GoalsScreen() {
  const insets = useSafeAreaInsets();
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const { toast } = useFeedback();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [sessions, setSessions] = useState<ReadingSession[]>([]);
  const [type, setType] = useState<GoalType>("yearly_books");
  const [target, setTarget] = useState(String(defaultTargetForType("yearly_books")));
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [g, b, e, s] = await Promise.all([
        getActiveGoals(),
        getAllBooks(),
        getAllProgressEntries(),
        getAllSessions(),
      ]);
      setGoals(g);
      setBooks(b);
      setEntries(e);
      setSessions(s);
    } catch (err) {
      logger.error("[goals] load failed", err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const metrics = useMemo(() => {
    const now = Date.now();
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const weekStart = new Date(dayStart);
    const day = weekStart.getDay();
    weekStart.setDate(weekStart.getDate() + (day === 0 ? -6 : 1 - day));
    const monthStart = new Date(dayStart.getFullYear(), dayStart.getMonth(), 1);
    const yearStart = new Date(dayStart.getFullYear(), 0, 1);

    const entriesIn = (from: Date) =>
      entries.filter((e) => new Date(e.createdAt).getTime() >= from.getTime());
    const sessionsIn = (from: Date) =>
      sessions.filter((s) => new Date(s.startedAt).getTime() >= from.getTime());
    const minutes = (list: ReadingSession[]) =>
      Math.round(
        list.reduce((sum, s) => sum + (s.durationSeconds ?? 0), 0) / 60
      );
    const finishedSince = (from: Date) =>
      books.filter(
        (b) =>
          b.status === "finished" &&
          b.finishedAt &&
          new Date(b.finishedAt).getTime() >= from.getTime()
      ).length;

    return {
      daily_pages: pagesReadDelta(entriesIn(dayStart)),
      weekly_pages: pagesReadDelta(entriesIn(weekStart)),
      daily_minutes: minutes(sessionsIn(dayStart)),
      weekly_minutes: minutes(sessionsIn(weekStart)),
      monthly_books: finishedSince(monthStart),
      yearly_books: finishedSince(yearStart),
      now,
    };
  }, [books, entries, sessions]);

  async function onCreate() {
    const value = Number(target);
    if (!Number.isInteger(value) || value <= 0) {
      Alert.alert("Invalid target", "Enter a whole number greater than zero.");
      return;
    }
    setSaving(true);
    try {
      const bounds = periodBoundsForType(type);
      await createGoal({
        id: createId("goal"),
        type,
        targetValue: value,
        periodStart: bounds.periodStart,
        periodEnd: bounds.periodEnd,
      });
      successHaptic();
      toast(`Goal set: ${goalTypeLabel(type).toLowerCase()}`);
      await load();
    } catch {
      Alert.alert("Error", "Could not create goal.");
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(goal: Goal) {
    warningHaptic();
    Alert.alert("Remove goal", `Stop tracking “${goalTypeLabel(goal.type)}”?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          await updateGoal(goal.id, { isActive: false });
          await deleteGoal(goal.id);
          successHaptic();
          await load();
        },
      },
    ]);
  }

  function currentFor(goal: Goal) {
    switch (goal.type) {
      case "daily_pages":
        return metrics.daily_pages;
      case "weekly_pages":
        return metrics.weekly_pages;
      case "daily_minutes":
        return metrics.daily_minutes;
      case "weekly_minutes":
        return metrics.weekly_minutes;
      case "monthly_books":
        return metrics.monthly_books;
      default:
        return metrics.yearly_books;
    }
  }

  const completeCount = goals.filter((g) => {
    const c = currentFor(g);
    return goalProgress(g, { pagesRead: c, minutesRead: c, booksFinished: c }).complete;
  }).length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingHorizontal: spacing.md + 4,
        paddingBottom: insets.bottom + spacing.xxl,
        gap: spacing.lg,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        inset
        eyebrow={goals.length ? `${completeCount} of ${goals.length} met` : "Gentle targets"}
        title="Goals"
        subtitle="Targets you control. Streaks and reminders can be turned off in Settings."
      />

      {goals.length === 0 ? (
        <EmptyState inline art="flag-outline" title="No active goals" body="Set a target for pages, time or books finished." />
      ) : (
        <View style={{ gap: spacing.sm }}>
          {goals.map((item, index) => {
            const current = currentFor(item);
            const progress = goalProgress(item, {
              pagesRead: current,
              minutesRead: current,
              booksFinished: current,
            });
            const summary = `${goalTypeLabel(item.type)}: ${progress.current} of ${progress.target}${
              progress.complete ? ", complete" : ""
            }`;
            return (
              <Animated.View
                key={item.id}
                layout={reduceMotion ? undefined : REFLOW}
                exiting={reduceMotion ? undefined : EXIT_FADE}
                style={[
                  styles.card,
                  {
                    borderColor: progress.complete ? colors.giltSoft : colors.line,
                    backgroundColor: progress.complete ? colors.giltSoft : colors.paperElevated,
                    borderRadius: radii.xl,
                    padding: spacing.md,
                    gap: spacing.md,
                  },
                ]}
              >
                <ProgressRing
                  percent={progress.percent}
                  size={72}
                  stroke={6}
                  tone={progress.complete ? "gilt" : "accent"}
                  animateOnMount
                  delay={staggerDelay(index)}
                  accessibilityLabel={summary}
                >
                  {progress.complete ? (
                    <Ionicons name="checkmark" size={26} color={colors.gilt} />
                  ) : (
                    <AppText variant="label" tabular>
                      {Math.round(progress.percent)}%
                    </AppText>
                  )}
                </ProgressRing>
                <View style={{ flex: 1, gap: 2 }} accessible accessibilityLabel={summary}>
                  <AppText variant="eyebrow" tone={progress.complete ? "gilt" : "subtle"}>
                    {progress.complete ? "Goal met" : PERIOD[item.type]}
                  </AppText>
                  <AppText variant="subtitle">{goalTypeLabel(item.type)}</AppText>
                  <AppText variant="headline" tabular>
                    {progress.current}
                    <AppText variant="callout" tone="subtle">
                      {" "}
                      / {progress.target} {UNIT[item.type]}
                    </AppText>
                  </AppText>
                </View>
                <IconButton
                  icon="close"
                  label={`Remove ${goalTypeLabel(item.type)} goal`}
                  onPress={() => confirmDelete(item)}
                />
              </Animated.View>
            );
          })}
        </View>
      )}

      <View
        style={[
          styles.composer,
          { backgroundColor: colors.paperSunken, borderRadius: radii.xl, padding: spacing.md, gap: spacing.md },
        ]}
      >
        <AppText variant="headline" accessibilityRole="header">
          New goal
        </AppText>
        <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Goal type">
          {GOAL_TYPES.map((goalType) => (
            <Chip
              key={goalType}
              label={goalTypeLabel(goalType)}
              accessibilityRole="radio"
              selected={type === goalType}
              onPress={() => {
                setType(goalType);
                setTarget(String(defaultTargetForType(goalType)));
              }}
            />
          ))}
        </View>
        <Stepper
          label="Target"
          value={Number(target) || 0}
          onChange={(v) => setTarget(String(v))}
          min={1}
          max={10000}
          step={type.endsWith("books") ? 1 : 5}
          suffix={UNIT[type]}
        />
        <Button label="Create goal" icon="flag" loading={saving} onPress={onCreate} />
      </View>
    </ScrollView>
  );
}

const UNIT: Record<GoalType, string> = {
  daily_pages: "pages",
  weekly_pages: "pages",
  daily_minutes: "min",
  weekly_minutes: "min",
  monthly_books: "books",
  yearly_books: "books",
};

const PERIOD: Record<GoalType, string> = {
  daily_pages: "Today",
  weekly_pages: "This week",
  daily_minutes: "Today",
  weekly_minutes: "This week",
  monthly_books: "This month",
  yearly_books: "This year",
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { borderWidth: StyleSheet.hairlineWidth, flexDirection: "row", alignItems: "center" },
  composer: {},
});
