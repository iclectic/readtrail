import React, { useCallback, useMemo, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import type { Book, ProgressEntry, Tag } from "../../domain/types";
import type { LibraryStackParamList } from "../../types/navigation";
import { deleteBook, getBookById, getProgressEntriesByBookId, getTagsForBook } from "../../db";
import { removeProgressEntry } from "../../services/progressService";
import { progressPercent, statusLabel } from "../../domain/progress";
import {
  AppText,
  BookCover,
  Button,
  Chip,
  EmptyState,
  IconButton,
  ProgressRing,
  Skeleton,
  Touchable,
  useCoverFlight,
  useFeedback,
  useStatusColor,
} from "../../components";
import { ENTER_FADE, EXIT_FADE, REFLOW, useTheme } from "../../theme";
import { formatDate } from "../../utils/formatDate";
import { warningHaptic, successHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

type Props = NativeStackScreenProps<LibraryStackParamList, "BookDetails">;

const HISTORY_PAGE = 20;

export function BookDetailsScreen({ navigation, route }: Props) {
  const { bookId, preview } = route.params;
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast } = useFeedback();
  const { arrive } = useCoverFlight();
  const heroRef = useRef<View>(null);
  const arrived = useRef(false);
  const [book, setBook] = useState<Book | null>(null);
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const statusColor = useStatusColor(book?.status ?? "want_to_read");

  const percent = useMemo(
    () => (book ? progressPercent(book.currentPage, book.totalPages) : null),
    [book]
  );

  const load = useCallback(async () => {
    try {
      setError(null);
      const b = await getBookById(bookId);
      if (!b) {
        setBook(null);
        setEntries([]);
        setError("This book no longer exists.");
        return;
      }
      const [history, bookTags] = await Promise.all([
        getProgressEntriesByBookId(bookId),
        getTagsForBook(bookId),
      ]);
      setBook(b);
      setEntries(history);
      setTags(bookTags);
    } catch (e) {
      logger.error("[book-details] failed to load", e);
      setError("Could not load this book.");
    } finally {
      setLoading(false);
    }
  }, [bookId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function onHeroLayout() {
    if (arrived.current) return;
    arrived.current = true;
    arrive(bookId, heroRef.current);
  }

  function confirmDeleteBook() {
    if (!book) return;
    warningHaptic();
    Alert.alert(
      "Delete book",
      `Are you sure you want to delete “${book.title}”? Progress, notes and sessions for this book will also be removed.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: handleDeleteBook },
      ]
    );
  }

  async function handleDeleteBook() {
    if (!book) return;
    try {
      setDeleting(true);
      await deleteBook(book.id);
      successHaptic();
      toast(`Deleted “${book.title}”`);
      navigation.goBack();
    } catch (e) {
      logger.error("[book-details] failed to delete book", e);
      Alert.alert("Error", "Could not delete this book.");
    } finally {
      setDeleting(false);
    }
  }

  function confirmDeleteEntry(entry: ProgressEntry) {
    warningHaptic();
    Alert.alert("Delete progress entry", `Delete the progress entry for page ${entry.page}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => handleDeleteEntry(entry.id),
      },
    ]);
  }

  async function handleDeleteEntry(entryId: string) {
    try {
      const updated = await removeProgressEntry(entryId, bookId);
      successHaptic();
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
      if (updated) setBook(updated);
      toast("Progress entry removed");
    } catch (e) {
      logger.error("[book-details] failed to delete entry", e);
      Alert.alert("Error", "Could not delete this progress entry.");
    }
  }

  if (error && !book) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.paper }]}>
        <EmptyState
          title={error}
          body="It may have been deleted on this device."
          art="book-outline"
          actionLabel="Back to library"
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  const title = book?.title ?? preview?.title ?? "";
  const author = book ? book.author || "Unknown author" : preview?.author ?? "";
  const coverUri = book ? book.coverUri : preview?.coverUri;
  const visibleEntries = showAll ? entries : entries.slice(0, HISTORY_PAGE);
  const meta = book
    ? [statusLabel(book.status), book.format, book.genre].filter(Boolean).join(" · ")
    : "";

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.paper }]}
      contentContainerStyle={{
        paddingHorizontal: spacing.md + 4,
        paddingBottom: insets.bottom + spacing.xl,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero — the cover lands here from the list. */}
      <View style={[styles.hero, { paddingTop: spacing.md, gap: spacing.md }]}>
        <View style={[styles.heroGround, { backgroundColor: colors.paperSunken, borderRadius: radii.xl }]} />
        <View ref={heroRef} collapsable={false} onLayout={onHeroLayout}>
          <BookCover uri={coverUri} title={title} author={author} size="xl" elevated transitionId={bookId} />
        </View>
        <View style={{ alignItems: "center", gap: 6, paddingHorizontal: spacing.md }}>
          <AppText variant="display" align="center" accessibilityRole="header" numberOfLines={3}>
            {title}
          </AppText>
          <AppText variant="callout" tone="muted" align="center">
            {author}
          </AppText>
        </View>
      </View>

      {book ? (
        <Animated.View entering={reduceMotion ? undefined : ENTER_FADE} style={{ gap: spacing.lg }}>
          {/* Stat row */}
          <View
            style={[
              styles.statRow,
              { borderColor: colors.line, borderRadius: radii.lg, backgroundColor: colors.paperElevated },
            ]}
          >
            <Stat label="Pages" value={book.totalPages > 0 ? String(book.totalPages) : "—"} />
            <View style={[styles.statDivider, { backgroundColor: colors.line }]} />
            <Stat label="On page" value={String(book.currentPage)} />
            <View style={[styles.statDivider, { backgroundColor: colors.line }]} />
            <View style={styles.stat} accessible accessibilityLabel={`Status: ${statusLabel(book.status)}`}>
              <View style={styles.statusLine}>
                <View style={[styles.dot, { backgroundColor: statusColor }]} />
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {statusLabel(book.status)}
                </AppText>
              </View>
              <AppText variant="eyebrow" tone="subtle">
                Status
              </AppText>
            </View>
          </View>

          {/* Progress */}
          <View style={[styles.progressBlock, { gap: spacing.md }]}>
            {percent != null ? (
              <ProgressRing
                percent={percent}
                size={84}
                stroke={7}
                tone={book.status === "finished" ? "gilt" : "accent"}
                accessibilityLabel={`${percent} percent read`}
              >
                <AppText variant="headline" tabular>
                  {percent}
                  <AppText variant="caption" tone="muted">
                    %
                  </AppText>
                </AppText>
              </ProgressRing>
            ) : null}
            <View style={{ flex: 1, gap: spacing.xs }}>
              <AppText variant="subtitle">
                {book.status === "finished"
                  ? "Finished"
                  : percent != null
                    ? `${Math.max(book.totalPages - book.currentPage, 0)} pages to go`
                    : `Page ${book.currentPage}`}
              </AppText>
              <AppText variant="caption" tone="subtle">
                {meta}
              </AppText>
              <Button
                label="Log progress"
                icon="bookmark"
                size="md"
                onPress={() => navigation.navigate("UpdateProgress", { bookId: book.id })}
                style={{ marginTop: spacing.xs }}
              />
            </View>
          </View>

          {/* Secondary actions */}
          <View style={[styles.actions, { gap: spacing.sm }]}>
            <ActionTile
              icon="timer-outline"
              label="Reading session"
              onPress={() => navigation.navigate("ReadingSession", { bookId: book.id })}
            />
            <ActionTile
              icon="chatbubble-ellipses-outline"
              label="Notes & quotes"
              onPress={() => navigation.navigate("NotesList", { bookId: book.id })}
            />
            <ActionTile
              icon="create-outline"
              label="Edit details"
              onPress={() => navigation.navigate("AddEditBook", { bookId: book.id })}
            />
          </View>

          {tags.length > 0 ? (
            <View
              style={styles.tags}
              accessible
              accessibilityLabel={`Tags: ${tags.map((t) => t.name).join(", ")}`}
            >
              {tags.map((tag) => (
                <Chip key={tag.id} label={tag.name} appearance="soft" />
              ))}
            </View>
          ) : null}

          {/* History timeline */}
          <View style={{ gap: spacing.sm }}>
            <View style={styles.historyHead}>
              <AppText variant="headline" accessibilityRole="header">
                Reading trail
              </AppText>
              <AppText variant="caption" tone="subtle" tabular>
                {entries.length} {entries.length === 1 ? "entry" : "entries"}
              </AppText>
            </View>
            {entries.length === 0 ? (
              <AppText variant="body" tone="muted">
                Log your first page to start the trail.
              </AppText>
            ) : (
              <View>
                {visibleEntries.map((item, index) => (
                  <Animated.View
                    key={item.id}
                    layout={reduceMotion ? undefined : REFLOW}
                    exiting={reduceMotion ? undefined : EXIT_FADE}
                    style={styles.entry}
                  >
                    <View style={styles.rail}>
                      <View
                        style={[
                          styles.node,
                          {
                            backgroundColor: index === 0 ? colors.accent : colors.paper,
                            borderColor: index === 0 ? colors.accent : colors.lineStrong,
                          },
                        ]}
                      />
                      {index < visibleEntries.length - 1 ? (
                        <View style={[styles.railLine, { backgroundColor: colors.line }]} />
                      ) : null}
                    </View>
                    <View style={{ flex: 1, paddingBottom: spacing.md, gap: 2 }}>
                      <View style={styles.entryHead}>
                        <View style={{ flex: 1 }}>
                          <AppText variant="bodyStrong" tabular>
                            Page {item.page}
                            {book.totalPages > 0 ? (
                              <AppText variant="caption" tone="subtle">
                                {"  "}
                                {progressPercent(item.page, book.totalPages)}%
                              </AppText>
                            ) : null}
                          </AppText>
                          <AppText variant="caption" tone="subtle">
                            {formatDate(item.createdAt)}
                          </AppText>
                        </View>
                        <IconButton
                          icon="trash-outline"
                          label={`Delete entry for page ${item.page}`}
                          size={36}
                          onPress={() => confirmDeleteEntry(item)}
                        />
                      </View>
                      {item.note ? (
                        <AppText variant="body" tone="muted">
                          {item.note}
                        </AppText>
                      ) : null}
                    </View>
                  </Animated.View>
                ))}
                {!showAll && entries.length > HISTORY_PAGE ? (
                  <Button
                    label={`Show all ${entries.length}`}
                    variant="quiet"
                    size="sm"
                    block={false}
                    onPress={() => setShowAll(true)}
                  />
                ) : null}
              </View>
            )}
          </View>

          <Button
            label={deleting ? "Deleting…" : "Delete book"}
            variant="danger"
            icon="trash-outline"
            loading={deleting}
            onPress={confirmDeleteBook}
          />
        </Animated.View>
      ) : loading ? (
        <View style={{ gap: spacing.md, marginTop: spacing.lg }} accessibilityLabel="Loading book">
          <Skeleton height={64} radius={radii.lg} />
          <Skeleton height={84} radius={radii.lg} />
          <Skeleton height={48} radius={radii.md} />
        </View>
      ) : null}
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="headline" tabular>
        {value}
      </AppText>
      <AppText variant="eyebrow" tone="subtle">
        {label}
      </AppText>
    </View>
  );
}

function ActionTile({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof IconButton>["icon"];
  label: string;
  onPress: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        styles.actionTile,
        { backgroundColor: colors.paperSunken, borderRadius: radii.lg, padding: spacing.sm, gap: spacing.xs },
      ]}
    >
      <IconButton
        icon={icon}
        label={label}
        variant="tinted"
        size={36}
        onPress={onPress}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
      />
      <AppText variant="label" numberOfLines={2}>
        {label}
      </AppText>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { alignItems: "center", paddingBottom: 28 },
  heroGround: { position: "absolute", left: -8, right: -8, top: 70, bottom: 0 },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
  },
  stat: { flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 4 },
  statDivider: { width: StyleSheet.hairlineWidth, alignSelf: "stretch" },
  statusLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  progressBlock: { flexDirection: "row", alignItems: "center" },
  actions: { flexDirection: "row" },
  actionTile: { flex: 1, minHeight: 88, justifyContent: "space-between" },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  historyHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  entry: { flexDirection: "row", gap: 12 },
  rail: { width: 14, alignItems: "center", paddingTop: 5 },
  node: { width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
  railLine: { flex: 1, width: 2, marginTop: 4, borderRadius: 1 },
  entryHead: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
});
