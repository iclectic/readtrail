import React, { useCallback, useMemo, useRef, useState } from "react";
import { Alert, Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import type { LibraryStackParamList } from "../../types/navigation";
import type { Book, BookStatus, Tag } from "../../domain/types";
import { BOOK_STATUSES } from "../../domain/types";
import { getAllBooks, getAllCollections, getAllTags, getBookIdsByTagId } from "../../db";
import { findDuplicateGroups } from "../../domain/duplicates";
import { progressPercent, statusLabel } from "../../domain/progress";
import {
  bulkAddToCollection,
  bulkDeleteBooks,
  bulkUpdateStatus,
} from "../../services/libraryBulkService";
import {
  AppText,
  BookCover,
  BookListItem,
  Button,
  Chip,
  EmptyState,
  IconButton,
  ProgressBar,
  ScreenHeader,
  SearchField,
  SegmentedControl,
  SkeletonList,
  Touchable,
  useCoverFlight,
  useFeedback,
} from "../../components";
import { EXIT_SINK, REFLOW, useTheme } from "../../theme";
import { FadeInDown } from "react-native-reanimated";
import { EASE_OUT } from "../../theme";
import { t } from "../../i18n";
import { logger } from "../../utils/logger";
import { warningHaptic } from "../../utils/haptics";

type Props = NativeStackScreenProps<LibraryStackParamList, "LibraryHome">;
type StatusFilter = "all" | BookStatus;
type SortOption = "recent" | "title" | "author" | "progress";

const SORTS: { value: SortOption; label: string }[] = [
  { value: "recent", label: "Recent" },
  { value: "title", label: "Title" },
  { value: "author", label: "Author" },
  { value: "progress", label: "Progress" },
];

const BAR_ENTER = FadeInDown.duration(260).easing(EASE_OUT);

export function LibraryHomeScreen({ navigation }: Props) {
  const { colors, spacing, radii, elevation, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const copy = t();
  const { toast } = useFeedback();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [tags, setTags] = useState<Tag[]>([]);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [tagBookIds, setTagBookIds] = useState<Set<string> | null>(null);
  const hasLoaded = useRef(false);

  const filteredBooks = useMemo(() => {
    let result = [...books];
    if (statusFilter !== "all") {
      result = result.filter((b) => b.status === statusFilter);
    }
    if (tagFilter && tagBookIds) {
      result = result.filter((b) => tagBookIds.has(b.id));
    }
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      result = result.filter(
        (b) =>
          b.title.toLowerCase().includes(query) ||
          b.author.toLowerCase().includes(query) ||
          (b.isbn ?? "").toLowerCase().includes(query) ||
          (b.genre ?? "").toLowerCase().includes(query)
      );
    }
    switch (sortBy) {
      case "title":
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case "author":
        result.sort((a, b) => a.author.localeCompare(b.author));
        break;
      case "progress":
        result.sort((a, b) => {
          const progressA = a.totalPages > 0 ? a.currentPage / a.totalPages : 0;
          const progressB = b.totalPages > 0 ? b.currentPage / b.totalPages : 0;
          return progressB - progressA;
        });
        break;
      default:
        result.sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
    }
    return result;
  }, [books, statusFilter, searchQuery, sortBy, tagFilter, tagBookIds]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: books.length };
    for (const b of books) counts[b.status] = (counts[b.status] ?? 0) + 1;
    return counts;
  }, [books]);

  const currentlyReading = useMemo(
    () =>
      books
        .filter((b) => b.status === "reading")
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 8),
    [books]
  );

  const loadBooks = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else if (!hasLoaded.current) setLoading(true);
      setError(null);
      const rows = await getAllBooks();
      setBooks(rows);
      setDuplicateCount(findDuplicateGroups(rows).length);
      setTags(await getAllTags());
      hasLoaded.current = true;
    } catch (e) {
      setError("Could not load your library.");
      logger.error("[library] failed to load books", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const onSelectTag = useCallback(async (tagId: string | null) => {
    setTagFilter(tagId);
    if (!tagId) {
      setTagBookIds(null);
      return;
    }
    const ids = await getBookIdsByTagId(tagId);
    setTagBookIds(new Set(ids));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBooks();
    }, [loadBooks])
  );

  function toggleSelect(id: string) {
    setSelectionMode(true);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
    setSelectionMode(false);
  }

  async function onBulkStatus(status: BookStatus) {
    const ids = [...selectedIds];
    if (!ids.length) return;
    await bulkUpdateStatus(ids, status);
    toast(`${ids.length} book${ids.length === 1 ? "" : "s"} marked ${statusLabel(status).toLowerCase()}`);
    clearSelection();
    await loadBooks();
  }

  function onBulkDelete() {
    const ids = [...selectedIds];
    if (!ids.length) return;
    warningHaptic();
    Alert.alert(
      "Delete selected books",
      `Delete ${ids.length} book${ids.length === 1 ? "" : "s"} and their progress?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await bulkDeleteBooks(ids);
            toast(`Deleted ${ids.length} book${ids.length === 1 ? "" : "s"}`);
            clearSelection();
            await loadBooks();
          },
        },
      ]
    );
  }

  async function onBulkCollection() {
    const ids = [...selectedIds];
    if (!ids.length) return;
    const collections = await getAllCollections();
    if (!collections.length) {
      Alert.alert("No collections", "Create a collection first, then try again.", [
        { text: "OK" },
        { text: "Create", onPress: () => navigation.navigate("Collections") },
      ]);
      return;
    }
    Alert.alert("Add to collection", "Choose a collection for the selected books.", [
      ...collections.slice(0, 5).map((c) => ({
        text: c.name,
        onPress: async () => {
          await bulkAddToCollection(ids, c.id);
          toast(`Added to ${c.name}`);
          clearSelection();
        },
      })),
      { text: "Cancel", style: "cancel" as const },
    ]);
  }

  const openBook = useCallback(
    (book: Book) =>
      navigation.navigate("BookDetails", {
        bookId: book.id,
        preview: { title: book.title, author: book.author, coverUri: book.coverUri },
      }),
    [navigation]
  );

  const isFiltering = Boolean(searchQuery.trim()) || statusFilter !== "all" || tagFilter != null;
  const showShelf = !isFiltering && !selectionMode && currentlyReading.length > 0;
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const header = (
    <View>
      <ScreenHeader
        inset
        eyebrow={today}
        title="Library"
        subtitle={
          books.length > 0
            ? `${books.length} book${books.length === 1 ? "" : "s"} · ${statusCounts.reading ?? 0} in progress · ${statusCounts.finished ?? 0} finished`
            : undefined
        }
        actions={
          <>
            <IconButton
              icon="barcode-outline"
              label="Scan ISBN barcode"
              variant="outline"
              onPress={() => navigation.navigate("BarcodeScan")}
            />
            <IconButton
              icon="add"
              label="Add book"
              variant="filled"
              onPress={() => navigation.navigate("AddEditBook")}
            />
          </>
        }
      />

      {showShelf ? (
        <View style={{ marginBottom: spacing.lg }}>
          <AppText variant="eyebrow" tone="subtle" style={{ marginBottom: spacing.sm }}>
            Continue reading
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.md, paddingBottom: spacing.xs }}
            style={{ marginHorizontal: -(spacing.md + 4), paddingLeft: spacing.md + 4 }}
          >
            {currentlyReading.map((book) => (
              <ShelfBook
                key={book.id}
                book={book}
                onOpen={() => openBook(book)}
                onUpdate={() => navigation.navigate("UpdateProgress", { bookId: book.id })}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <SearchField
        label={copy.library.searchPlaceholder}
        value={searchQuery}
        onChangeText={setSearchQuery}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
        style={[styles.bleed, { marginTop: spacing.sm }]}
        accessibilityLabel="Filter by status"
      >
        {(["all", ...BOOK_STATUSES] as StatusFilter[]).map((status) => (
          <Chip
            key={status}
            label={status === "all" ? copy.status.all : statusLabel(status)}
            count={statusCounts[status] ?? 0}
            selected={statusFilter === status}
            accessibilityRole="radio"
            onPress={() => setStatusFilter(status)}
          />
        ))}
      </ScrollView>

      {tags.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          style={[styles.bleed, { marginTop: spacing.xs }]}
          accessibilityLabel="Filter by tag"
        >
          <Chip
            label="Any tag"
            icon="pricetags-outline"
            appearance="soft"
            selected={tagFilter == null}
            onPress={() => void onSelectTag(null)}
          />
          {tags.slice(0, 12).map((tag) => (
            <Chip
              key={tag.id}
              label={tag.name}
              appearance="soft"
              selected={tagFilter === tag.id}
              onPress={() => void onSelectTag(tag.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      <View style={{ marginTop: spacing.md }}>
        <SegmentedControl
          segments={SORTS}
          value={sortBy}
          onChange={setSortBy}
          accessibilityLabel="Sort books"
        />
      </View>

      <View style={[styles.tools, { marginTop: spacing.sm, marginBottom: spacing.xs }]}>
        <AppText variant="label" tone="muted" style={{ flex: 1 }}>
          {isFiltering
            ? `${filteredBooks.length} match${filteredBooks.length === 1 ? "" : "es"}`
            : "All books"}
        </AppText>
        <Button
          label="Collections"
          variant="quiet"
          size="sm"
          icon="albums-outline"
          onPress={() => navigation.navigate("Collections")}
        />
        <Button
          label={duplicateCount > 0 ? `Duplicates ${duplicateCount}` : "Duplicates"}
          accessibilityLabel={`Possible duplicates, ${duplicateCount} groups`}
          variant="quiet"
          size="sm"
          icon="copy-outline"
          onPress={() => navigation.navigate("Duplicates")}
        />
        <Button
          label={selectionMode ? "Done" : "Select"}
          variant="quiet"
          size="sm"
          icon={selectionMode ? "checkmark-done" : "checkbox-outline"}
          onPress={() => (selectionMode ? clearSelection() : setSelectionMode(true))}
        />
      </View>
    </View>
  );

  const empty = (
    <EmptyState
      inline
      title={
        searchQuery.trim()
          ? copy.library.noMatchTitle
          : statusFilter === "all"
            ? copy.library.emptyTitle
            : "No books in this status"
      }
      body={
        searchQuery.trim()
          ? copy.library.noMatchBody
          : statusFilter === "all"
            ? copy.library.emptyBody
            : "Try selecting a different filter."
      }
      art={searchQuery.trim() ? "search" : "shelf"}
      actionLabel={statusFilter === "all" && !searchQuery.trim() ? copy.library.addBook : undefined}
      onAction={
        statusFilter === "all" && !searchQuery.trim()
          ? () => navigation.navigate("AddEditBook")
          : undefined
      }
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.paper }]}>
      {loading ? (
        <View style={{ paddingHorizontal: spacing.md + 4 }}>
          <ScreenHeader inset eyebrow={today} title="Library" />
          <SkeletonList label={copy.common.loading} />
        </View>
      ) : error ? (
        <EmptyState
          title={error}
          body="Your books are safe on this device. Try loading them again."
          art="cloud-offline-outline"
          actionLabel={copy.common.retry}
          onAction={() => loadBooks()}
        />
      ) : (
        <Animated.FlatList
          data={filteredBooks}
          keyExtractor={(item) => item.id}
          itemLayoutAnimation={reduceMotion ? undefined : REFLOW}
          initialNumToRender={12}
          maxToRenderPerBatch={16}
          windowSize={11}
          removeClippedSubviews={Platform.OS === "android"}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={header}
          ListEmptyComponent={empty}
          contentContainerStyle={{
            paddingHorizontal: spacing.md + 4,
            paddingBottom: spacing.xl + (selectionMode ? 120 : 0),
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadBooks(true)}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          renderItem={({ item }) => (
            <BookListItem
              book={item}
              selectionMode={selectionMode}
              selected={selectedIds.has(item.id)}
              onToggleSelect={() => toggleSelect(item.id)}
              onPress={() => openBook(item)}
              onQuickUpdate={() => navigation.navigate("UpdateProgress", { bookId: item.id })}
            />
          )}
        />
      )}

      {selectionMode ? (
        <Animated.View
          entering={reduceMotion ? undefined : BAR_ENTER}
          exiting={reduceMotion ? undefined : EXIT_SINK}
          style={[
            styles.bulkBar,
            {
              bottom: spacing.sm,
              left: spacing.md,
              right: spacing.md,
              backgroundColor: colors.night,
              borderRadius: radii.xl,
              padding: spacing.sm,
              marginBottom: Platform.OS === "ios" ? 0 : insets.bottom,
            },
            elevation(3),
          ]}
          accessibilityLabel="Bulk actions"
        >
          <AppText variant="label" tone="night" style={{ paddingHorizontal: 6 }} accessibilityLiveRegion="polite">
            {selectedIds.size === 0
              ? "Tap books to select"
              : `${selectedIds.size} selected`}
          </AppText>
          <View style={styles.bulkActions}>
            <BulkAction icon="book-outline" label="Reading" disabled={!selectedIds.size} onPress={() => void onBulkStatus("reading")} />
            <BulkAction icon="checkmark-circle-outline" label="Finished" disabled={!selectedIds.size} onPress={() => void onBulkStatus("finished")} />
            <BulkAction icon="albums-outline" label="Collection" disabled={!selectedIds.size} onPress={() => void onBulkCollection()} />
            <BulkAction icon="trash-outline" label="Delete" danger disabled={!selectedIds.size} onPress={onBulkDelete} />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

function BulkAction({
  icon,
  label,
  onPress,
  disabled,
  danger,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={styles.bulkAction}
    >
      <View style={[styles.bulkIcon, { backgroundColor: colors.nightRaised }]}>
        <Ionicons name={icon} size={20} color={danger ? "#F4A3A3" : colors.nightInk} />
      </View>
      <AppText variant="caption" style={{ color: danger ? "#F4A3A3" : colors.nightMuted }}>
        {label}
      </AppText>
    </Touchable>
  );
}

/**
 * A book standing on the "Continue reading" shelf: the cover is the target,
 * with a round log-progress button seated on its lower edge.
 */
function ShelfBook({ book, onOpen, onUpdate }: { book: Book; onOpen: () => void; onUpdate: () => void }) {
  const { spacing } = useTheme();
  const { launch } = useCoverFlight();
  const coverRef = useRef<View>(null);
  const percent = progressPercent(book.currentPage, book.totalPages);

  return (
    <View style={{ width: 112, gap: spacing.xs }}>
      <View>
        <Touchable
          accessibilityRole="button"
          accessibilityLabel={`${book.title}, ${percent != null ? `${percent} percent read` : `page ${book.currentPage}`}`}
          accessibilityHint="Opens book details"
          onPress={() => {
            launch(book.id, coverRef.current, { uri: book.coverUri, title: book.title, author: book.author });
            onOpen();
          }}
          pressedScale={0.96}
          hitSlop={0}
        >
          <BookCover
            ref={coverRef}
            uri={book.coverUri}
            title={book.title}
            size="lg"
            elevated
            transitionId={book.id}
          />
        </Touchable>
        <View style={styles.seat} pointerEvents="box-none">
          <IconButton
            icon="add"
            label={`Log progress for ${book.title}`}
            variant="filled"
            size={36}
            onPress={onUpdate}
            style={styles.seatButton}
          />
        </View>
      </View>
      <View style={{ marginTop: 14, gap: 6 }}>
        <AppText variant="label" numberOfLines={2}>
          {book.title}
        </AppText>
        {percent != null ? (
          <ProgressBar percent={percent} thickness={3} accessibilityLabel={`${book.title} ${percent}% complete`} />
        ) : null}
        <AppText variant="caption" tone="subtle" tabular>
          {percent != null ? `${percent}% · p. ${book.currentPage}` : `Page ${book.currentPage}`}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bleed: { marginHorizontal: -20 },
  chipRow: { gap: 8, paddingHorizontal: 20, paddingVertical: 4 },
  tools: { flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" },
  bulkBar: { position: "absolute", gap: 8 },
  bulkActions: { flexDirection: "row", justifyContent: "space-around" },
  bulkAction: { alignItems: "center", gap: 4, minWidth: 64, minHeight: 44 },
  bulkIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  seat: { position: "absolute", left: 0, right: 0, bottom: -18, alignItems: "center" },
  seatButton: {
    borderWidth: 3,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
});
