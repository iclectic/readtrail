import React, { useCallback, useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import type { LibraryStackParamList } from "../../types/navigation";
import type { Book, ReadingSession } from "../../domain/types";
import { getActiveSessionForBook, getBookById } from "../../db";
import {
  completeReadingSession,
  startReadingSession,
} from "../../services/sessionService";
import { formatDuration } from "../../domain/analytics";
import { milestoneCrossed } from "../../domain/milestones";
import {
  AppText,
  BookCover,
  Button,
  ProgressRing,
  TextField,
  useFeedback,
} from "../../components";
import { ENTER_RISE, useTheme } from "../../theme";
import { successHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

type Props = NativeStackScreenProps<LibraryStackParamList, "ReadingSession">;

export function ReadingSessionScreen({ navigation, route }: Props) {
  const { bookId } = route.params;
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast, celebrate } = useFeedback();
  const [book, setBook] = useState<Book | null>(null);
  const [session, setSession] = useState<ReadingSession | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [endPage, setEndPage] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const b = await getBookById(bookId);
    setBook(b);
    if (b) setEndPage(String(b.currentPage));
    const active = await getActiveSessionForBook(bookId);
    setSession(active);
  }, [bookId]);

  useEffect(() => {
    void load().catch((e) => logger.error("[session] load failed", e));
  }, [load]);

  useEffect(() => {
    if (!session || session.endedAt) return;
    const tick = () => {
      const seconds = Math.max(
        0,
        Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)
      );
      setElapsed(seconds);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [session]);

  async function onStart() {
    setBusy(true);
    try {
      const started = await startReadingSession(bookId);
      setSession(started);
      successHaptic();
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not start session.");
    } finally {
      setBusy(false);
    }
  }

  async function onEnd() {
    if (!session) return;
    setBusy(true);
    try {
      const pageValue = endPage.trim() ? Number(endPage) : undefined;
      if (pageValue != null && (!Number.isInteger(pageValue) || pageValue < 0)) {
        Alert.alert("Invalid page", "End page must be a whole number.");
        return;
      }
      await completeReadingSession({
        sessionId: session.id,
        endPage: pageValue,
        notes: notes.trim(),
      });
      const after = book ? await getBookById(bookId) : null;
      const milestone = book && after ? milestoneCrossed(book, after) : null;
      if (milestone && after) {
        celebrate(milestone, after.title, `${formatDuration(elapsed)} this sitting`);
      } else {
        successHaptic();
        toast(`Session saved · ${formatDuration(elapsed)}`);
      }
      navigation.goBack();
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not end session.");
    } finally {
      setBusy(false);
    }
  }

  const running = Boolean(session && !session.endedAt);
  const minute = Math.floor(elapsed / 60);
  const secondsInMinute = elapsed % 60;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: running ? colors.night : colors.paper }]}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      <ScrollView
        contentContainerStyle={{
          padding: spacing.md + 4,
          paddingBottom: insets.bottom + spacing.lg,
          gap: spacing.lg,
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.bookLine, { gap: spacing.sm }]}>
          {book ? (
            <BookCover uri={book.coverUri} title={book.title} author={book.author} size="sm" />
          ) : null}
          <View style={styles.flex}>
            <AppText variant="eyebrow" tone={running ? "nightGilt" : "subtle"}>
              {running ? "Reading now" : "Reading session"}
            </AppText>
            <AppText variant="title" tone={running ? "night" : "ink"} accessibilityRole="header" numberOfLines={2}>
              {book?.title ?? "Reading session"}
            </AppText>
          </View>
        </View>

        {running && session ? (
          <Animated.View entering={reduceMotion ? undefined : ENTER_RISE} style={{ gap: spacing.lg }}>
            <View style={styles.timerWrap}>
              <ProgressRing
                key={reduceMotion ? "static" : `m${minute}`}
                percent={reduceMotion ? 100 : (secondsInMinute / 60) * 100}
                size={232}
                stroke={6}
                tone="nightGilt"
                accessibilityLabel="Session timer"
              >
                <View
                  accessible
                  accessibilityRole="timer"
                  accessibilityLabel={`Elapsed ${formatDuration(elapsed)}`}
                  style={{ alignItems: "center" }}
                >
                  <AppText variant="hero" tone="night" tabular>
                    {formatDuration(elapsed)}
                  </AppText>
                  <AppText variant="caption" tone="nightMuted">
                    since{" "}
                    {new Date(session.startedAt).toLocaleTimeString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </AppText>
                </View>
              </ProgressRing>
            </View>

            <View
              style={[
                styles.form,
                { backgroundColor: colors.paperElevated, borderRadius: radii.xl, padding: spacing.md, gap: spacing.sm },
              ]}
            >
              <TextField
                label="Page reached"
                value={endPage}
                onChangeText={setEndPage}
                keyboardType="number-pad"
                hint={book && book.totalPages > 0 ? `of ${book.totalPages}` : undefined}
              />
              <TextField
                label="Session notes"
                value={notes}
                onChangeText={setNotes}
                multiline
                style={{ minHeight: 80, textAlignVertical: "top" }}
              />
              <Button label="End session" icon="stop-circle-outline" size="lg" loading={busy} onPress={onEnd} />
            </View>
          </Animated.View>
        ) : (
          <View style={[styles.idle, { gap: spacing.md }]}>
            <View style={[styles.idleDial, { borderColor: colors.line }]}>
              <AppText variant="hero" tone="subtle" tabular>
                0:00
              </AppText>
            </View>
            <AppText variant="body" tone="muted" align="center" style={{ maxWidth: 300 }}>
              Start a timed session, then record the page you reached when you finish.
            </AppText>
            <Button label="Start session" icon="play" size="lg" loading={busy} onPress={onStart} />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bookLine: { flexDirection: "row", alignItems: "center" },
  timerWrap: { alignItems: "center", paddingVertical: 8 },
  form: {},
  idle: { flex: 1, alignItems: "center", justifyContent: "center" },
  idleDial: {
    width: 232,
    height: 232,
    borderRadius: 116,
    borderWidth: 6,
    alignItems: "center",
    justifyContent: "center",
  },
});
