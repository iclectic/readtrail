import React, { useCallback, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import type { LibraryStackParamList } from "../../types/navigation";
import type { ReviewQuality } from "../../domain/memory";
import {
  loadMemoryQueue,
  reviewMemoryNote,
  type MemoryCard,
} from "../../services/memoryService";
import {
  AppText,
  Button,
  EmptyState,
  ProgressBar,
  Skeleton,
  Touchable,
} from "../../components";
import { ENTER_FADE, ENTER_RISE, useTheme } from "../../theme";
import { successHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

type Props = NativeStackScreenProps<LibraryStackParamList, "ReadingMemory">;

const QUALITIES: { label: string; value: ReviewQuality; hint: string }[] = [
  { label: "Forgot", value: 1, hint: "Could not recall" },
  { label: "Hard", value: 3, hint: "Recalled with effort" },
  { label: "Good", value: 4, hint: "Recalled comfortably" },
  { label: "Easy", value: 5, hint: "Knew it immediately" },
];

export function ReadingMemoryScreen({}: Props) {
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const [due, setDue] = useState<MemoryCard[]>([]);
  const [upcomingCount, setUpcomingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  const load = useCallback(async () => {
    try {
      const queue = await loadMemoryQueue();
      setDue(queue.due);
      setUpcomingCount(queue.upcoming.length);
      setRevealed(false);
    } catch (e) {
      logger.error("[memory] load failed", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const current = due[0] ?? null;

  async function onReview(quality: ReviewQuality) {
    if (!current) return;
    setBusy(true);
    try {
      await reviewMemoryNote(current.note.id, quality);
      successHaptic();
      setReviewed((n) => n + 1);
      await load();
    } catch (e) {
      Alert.alert("Error", "Could not save this review.");
      logger.error("[memory] review failed", e);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <View
        style={[styles.flex, { backgroundColor: colors.paper, padding: spacing.lg, gap: spacing.md }]}
        accessibilityLabel="Preparing your reading memory"
      >
        <Skeleton width={140} height={14} />
        <Skeleton height={220} radius={radii.xl} />
      </View>
    );
  }

  if (!current) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.paper, padding: spacing.md }]}>
        <EmptyState
          title={reviewed > 0 ? "All caught up" : "Nothing due today"}
          art="sparkles-outline"
          body={
            upcomingCount > 0
              ? `You have ${upcomingCount} idea${upcomingCount === 1 ? "" : "s"} scheduled for later. Favourite quotations and reflections appear here using gentle spaced repetition.`
              : "Favourite a quotation or reflection from a finished book to revisit meaningful ideas over time. ReadTrail never invents quotations."
          }
        />
      </View>
    );
  }

  const total = due.length + reviewed;
  const isQuote = current.note.kind === "quote";

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.paper }]}
      contentContainerStyle={{ padding: spacing.md + 4, paddingBottom: insets.bottom + spacing.xl, gap: spacing.lg }}
    >
      <View style={{ gap: spacing.xs }}>
        <View style={styles.between}>
          <AppText variant="eyebrow" tone="subtle">
            Reading memory
          </AppText>
          <AppText
            variant="caption"
            tone="muted"
            tabular
            accessibilityRole="summary"
            accessibilityLabel={`${due.length} due, ${upcomingCount} upcoming`}
          >
            {due.length} due · {upcomingCount} upcoming
          </AppText>
        </View>
        <ProgressBar percent={total ? (reviewed / total) * 100 : 0} thickness={3} accessibilityLabel={`${reviewed} of ${total} reviewed`} />
      </View>

      {/* Keyed by note so each card enters on its own. */}
      <Animated.View
        key={current.note.id}
        entering={reduceMotion ? undefined : ENTER_RISE}
        style={[
          styles.card,
          {
            backgroundColor: colors.night,
            borderRadius: radii.xl,
            padding: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        <View style={{ gap: 2 }}>
          <AppText variant="eyebrow" tone="nightGilt">
            {isQuote ? "Quotation" : current.note.kind === "reflection" ? "Reflection" : "Note"}
            {current.note.page != null ? ` · p. ${current.note.page}` : ""}
          </AppText>
          <AppText variant="headline" tone="night" accessibilityRole="header">
            {current.book?.title ?? "Your note"}
          </AppText>
          {current.book?.author ? (
            <AppText variant="caption" tone="nightMuted">
              {current.book.author}
            </AppText>
          ) : null}
        </View>

        <View style={[styles.reveal, { borderTopColor: colors.nightLine, paddingTop: spacing.md }]}>
          {revealed ? (
            <Animated.View entering={reduceMotion ? undefined : ENTER_FADE}>
              <AppText variant={isQuote ? "quote" : "body"} tone="night">
                {isQuote ? `“${current.note.body}”` : current.note.body}
              </AppText>
            </Animated.View>
          ) : (
            <Touchable
              accessibilityRole="button"
              accessibilityLabel="Reveal note"
              accessibilityHint="Shows the saved note"
              onPress={() => setRevealed(true)}
              pressedScale={0.99}
              style={[styles.hidden, { borderColor: colors.nightLine, borderRadius: radii.lg }]}
            >
              <AppText variant="body" tone="nightMuted" align="center">
                Try to recall this idea, then tap to reveal it.
              </AppText>
            </Touchable>
          )}
        </View>
      </Animated.View>

      {!revealed ? (
        <Button label="Reveal note" icon="eye-outline" size="lg" onPress={() => setRevealed(true)} />
      ) : (
        <Animated.View entering={reduceMotion ? undefined : ENTER_FADE} style={{ gap: spacing.sm }}>
          <AppText variant="label" tone="muted" align="center">
            How well did you recall it?
          </AppText>
          <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Recall quality">
            {QUALITIES.map((q) => (
              <Touchable
                key={q.value}
                accessibilityRole="button"
                accessibilityLabel={`${q.label}: ${q.hint}`}
                disabled={busy}
                onPress={() => void onReview(q.value)}
                style={[
                  styles.quality,
                  {
                    backgroundColor: q.value >= 4 ? colors.accentSoft : colors.paperElevated,
                    borderColor: q.value >= 4 ? colors.accentSoft : colors.line,
                    borderRadius: radii.lg,
                    padding: spacing.sm,
                  },
                ]}
              >
                <AppText variant="bodyStrong" tone={q.value >= 4 ? "accent" : "ink"}>
                  {q.label}
                </AppText>
                <AppText variant="caption" tone="subtle">
                  {q.hint}
                </AppText>
              </Touchable>
            ))}
          </View>
        </Animated.View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  card: { minHeight: 260 },
  reveal: { borderTopWidth: StyleSheet.hairlineWidth, flex: 1, justifyContent: "center" },
  hidden: {
    borderWidth: 1,
    borderStyle: "dashed",
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quality: { flexBasis: "48%", flexGrow: 1, borderWidth: 1, gap: 2, minHeight: 64 },
});
