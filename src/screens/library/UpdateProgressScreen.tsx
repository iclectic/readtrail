import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { LibraryStackParamList } from "../../types/navigation";
import type { Book } from "../../domain/types";
import { getBookById } from "../../db";
import { recordProgress } from "../../services/progressService";
import { milestoneCrossed } from "../../domain/milestones";
import { progressPercent } from "../../domain/progress";
import {
  AppText,
  BookCover,
  Button,
  Chip,
  ProgressBar,
  Skeleton,
  TextField,
  useFeedback,
} from "../../components";
import { useTheme } from "../../theme";
import { selectionHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

type Props = NativeStackScreenProps<LibraryStackParamList, "UpdateProgress">;

const NUDGES = [-10, -1, 1, 10] as const;

export function UpdateProgressScreen({ navigation, route }: Props) {
  const { bookId } = route.params;
  const { colors, typography, spacing, radii, maxFontSizeMultiplier } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast, celebrate } = useFeedback();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState("");
  const [note, setNote] = useState("");
  const [book, setBook] = useState<Book | null>(null);
  const pageInput = useRef<TextInput>(null);
  const totalPages = book?.totalPages ?? 0;

  const pageNumber = useMemo(() => {
    if (!page) return NaN;
    return Number(page);
  }, [page]);

  const pageError = useMemo(() => {
    if (!page) return "Page is required.";
    if (!Number.isInteger(pageNumber) || pageNumber < 0) {
      return "Page must be a whole number.";
    }
    if (totalPages > 0 && pageNumber > totalPages) {
      return `Page cannot exceed the total of ${totalPages} pages.`;
    }
    return null;
  }, [page, pageNumber, totalPages]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const found = await getBookById(bookId);
        if (!mounted) return;
        if (!found) {
          Alert.alert("Not found", "That book no longer exists.", [
            { text: "OK", onPress: () => navigation.goBack() },
          ]);
          return;
        }
        setBook(found);
        if (found.currentPage > 0) setPage(String(found.currentPage));
      } catch (e) {
        logger.error("[progress] failed to load book", e);
        if (mounted) Alert.alert("Error", "Could not load this book.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [bookId, navigation]);

  function nudge(delta: number) {
    const base = Number.isInteger(pageNumber) ? pageNumber : book?.currentPage ?? 0;
    let next = Math.max(0, base + delta);
    if (totalPages > 0) next = Math.min(totalPages, next);
    selectionHaptic();
    setPage(String(next));
  }

  async function onSave() {
    if (pageError) {
      Alert.alert("Invalid page", pageError);
      return;
    }
    setSaving(true);
    try {
      const result = await recordProgress({
        bookId,
        page: pageNumber,
        note: note.trim(),
      });
      const milestone = book ? milestoneCrossed(book, result.book) : null;
      if (milestone) {
        const delta = book ? result.book.currentPage - book.currentPage : 0;
        celebrate(
          milestone,
          result.book.title,
          delta > 0 ? `${delta} page${delta === 1 ? "" : "s"} today` : undefined
        );
      } else {
        toast(`Saved · page ${result.book.currentPage}`);
      }
      navigation.goBack();
    } catch (e) {
      logger.error("[progress] save failed", e);
      Alert.alert("Error", e instanceof Error ? e.message : "Could not save progress.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !book) {
    return (
      <View
        style={[styles.flex, { backgroundColor: colors.paper, padding: spacing.lg, gap: spacing.md }]}
        accessibilityRole="progressbar"
        accessibilityLabel="Loading progress form"
      >
        <Skeleton height={56} radius={radii.md} />
        <Skeleton height={120} radius={radii.lg} />
        <Skeleton height={44} radius={radii.pill} />
      </View>
    );
  }

  const previewPercent =
    Number.isInteger(pageNumber) && !pageError ? progressPercent(pageNumber, totalPages) : null;
  const delta = Number.isInteger(pageNumber) ? pageNumber - book.currentPage : 0;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.paper }]}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      <ScrollView
        contentContainerStyle={{
          padding: spacing.md + 4,
          paddingBottom: insets.bottom + spacing.lg,
          gap: spacing.lg,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.bookLine, { gap: spacing.sm }]}>
          <BookCover uri={book.coverUri} title={book.title} author={book.author} size="sm" />
          <View style={styles.flex}>
            <AppText variant="subtitle" numberOfLines={2}>
              {book.title}
            </AppText>
            <AppText variant="caption" tone="subtle">
              Last logged at page {book.currentPage}
              {totalPages > 0 ? ` of ${totalPages}` : ""}
            </AppText>
          </View>
        </View>

        {/* The figure itself is the input. */}
        <View
          style={[
            styles.figureCard,
            {
              backgroundColor: colors.paperElevated,
              borderColor: pageError && page ? colors.danger : colors.line,
              borderRadius: radii.xl,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <AppText variant="eyebrow" tone="subtle" onPress={() => pageInput.current?.focus()}>
            I'm on page
          </AppText>
          <View style={styles.figureRow}>
            <TextInput
              ref={pageInput}
              value={page}
              onChangeText={(v) => setPage(v.replace(/[^0-9]/g, ""))}
              keyboardType={Platform.select({ ios: "number-pad", android: "numeric" })}
              accessibilityLabel="Current page"
              accessibilityHint={totalPages > 0 ? `Between 0 and ${totalPages}` : undefined}
              maxFontSizeMultiplier={maxFontSizeMultiplier}
              selectTextOnFocus
              placeholder="0"
              placeholderTextColor={colors.inkSubtle}
              style={[typography.hero, styles.figure, { color: colors.ink }]}
            />
            {totalPages > 0 ? (
              <AppText variant="title" tone="subtle" style={styles.of}>
                / {totalPages}
              </AppText>
            ) : null}
          </View>

          <View style={styles.nudges}>
            {NUDGES.map((n) => (
              <Chip
                key={n}
                label={n > 0 ? `+${n}` : `−${Math.abs(n)}`}
                accessibilityHint={`${n > 0 ? "Adds" : "Subtracts"} ${Math.abs(n)} page${Math.abs(n) === 1 ? "" : "s"}`}
                onPress={() => nudge(n)}
              />
            ))}
            {totalPages > 0 && pageNumber !== totalPages ? (
              <Chip label="Finished" icon="checkmark" onPress={() => {
                selectionHaptic();
                setPage(String(totalPages));
              }} />
            ) : null}
          </View>

          {previewPercent != null ? (
            <View style={{ gap: 6 }}>
              <ProgressBar
                percent={previewPercent}
                tone={previewPercent >= 100 ? "gilt" : "accent"}
                accessibilityLabel={`Will be ${previewPercent}% complete`}
              />
              <View style={styles.previewLine}>
                <AppText variant="caption" tone="muted" tabular>
                  {previewPercent}% read
                </AppText>
                {delta !== 0 ? (
                  <AppText variant="caption" tone={delta > 0 ? "accent" : "warning"} tabular>
                    {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`} page{Math.abs(delta) === 1 ? "" : "s"}
                  </AppText>
                ) : null}
              </View>
            </View>
          ) : null}

          {pageError && page ? (
            <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite" accessibilityRole="alert">
              {pageError}
            </AppText>
          ) : null}
        </View>

        <TextField
          label="Note (optional)"
          value={note}
          onChangeText={setNote}
          placeholder="What stood out?"
          multiline
          style={{ minHeight: 96, textAlignVertical: "top" }}
        />

        <Button
          label={saving ? "Saving…" : "Save progress"}
          size="lg"
          icon="bookmark"
          loading={saving}
          disabled={Boolean(pageError)}
          onPress={onSave}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bookLine: { flexDirection: "row", alignItems: "center" },
  figureCard: { borderWidth: 1 },
  figureRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  figure: { minWidth: 80, padding: 0, flexShrink: 1, fontVariant: ["tabular-nums"] },
  of: { flexShrink: 0 },
  nudges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  previewLine: { flexDirection: "row", justifyContent: "space-between" },
});
