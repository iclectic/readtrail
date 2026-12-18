import React, { memo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import type { Book, BookStatus } from "../../domain/types";
import { progressPercent, statusLabel } from "../../domain/progress";
import { CSS_EASE_OUT, DURATION, useTheme } from "../../theme";
import { AppText } from "../ui/AppText";
import { IconButton } from "../ui/IconButton";
import { ProgressBar } from "../ui/ProgressBar";
import { Touchable } from "../ui/Touchable";
import { BookCover } from "./BookCover";
import { useCoverFlight } from "./CoverFlight";

type Props = {
  book: Book;
  onPress: () => void;
  onQuickUpdate?: () => void;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
};

/** Colour cue for a reading status; always paired with the text label. */
export function useStatusColor(status: BookStatus): string {
  const { colors } = useTheme();
  switch (status) {
    case "reading":
      return colors.accent;
    case "finished":
      return colors.gilt;
    case "paused":
      return colors.warning;
    default:
      return colors.inkSubtle;
  }
}

/**
 * A library row: standing cover, title, author, status and a hairline
 * progress bar. Opening the row launches the cover flight; long-press enters
 * selection, where the check fills and the row tints (colour only — a
 * frequent action earns no movement).
 */
export const BookListItem = memo(function BookListItem({
  book,
  onPress,
  onQuickUpdate,
  selectionMode = false,
  selected = false,
  onToggleSelect,
}: Props) {
  const { colors, radii, spacing } = useTheme();
  const { launch } = useCoverFlight();
  const coverRef = useRef<View>(null);
  const percent = progressPercent(book.currentPage, book.totalPages);
  const statusColor = useStatusColor(book.status);

  const pages =
    book.totalPages > 0 ? `${book.currentPage} of ${book.totalPages}` : `page ${book.currentPage}`;

  return (
    <Touchable
      accessibilityRole="button"
      accessibilityState={selectionMode ? { selected } : undefined}
      accessibilityLabel={`${book.title} by ${book.author || "Unknown author"}, ${statusLabel(book.status)}, ${pages}${
        percent != null ? `, ${percent} percent` : ""
      }${selected ? ", selected" : ""}`}
      accessibilityHint={selectionMode ? "Double tap to toggle selection" : "Long press to select"}
      onPress={() => {
        if (selectionMode) {
          onToggleSelect?.();
          return;
        }
        launch(book.id, coverRef.current, {
          uri: book.coverUri,
          title: book.title,
          author: book.author,
        });
        onPress();
      }}
      onLongPress={onToggleSelect}
      haptic={selectionMode ? "selection" : undefined}
      pressedScale={0.985}
      hitSlop={0}
    >
      <Animated.View
        style={[
          styles.row,
          {
            gap: spacing.sm,
            padding: spacing.sm,
            borderRadius: radii.lg,
            backgroundColor: selected ? colors.accentSoft : "transparent",
            transitionProperty: "backgroundColor",
            transitionDuration: DURATION.quick,
            transitionTimingFunction: CSS_EASE_OUT,
          },
        ]}
      >
        {selectionMode ? (
          <Animated.View
            style={[
              styles.check,
              {
                borderColor: selected ? colors.accent : colors.lineStrong,
                backgroundColor: selected ? colors.accent : "transparent",
                transitionProperty: ["backgroundColor", "borderColor"],
                transitionDuration: DURATION.quick,
                transitionTimingFunction: CSS_EASE_OUT,
              },
            ]}
          >
            {selected ? <Ionicons name="checkmark" size={14} color={colors.accentInk} /> : null}
          </Animated.View>
        ) : null}
        <BookCover
          ref={coverRef}
          uri={book.coverUri}
          title={book.title}
          author={book.author}
          size="sm"
          elevated
          transitionId={book.id}
        />
        <View style={styles.body}>
          <AppText variant="bodyStrong" numberOfLines={2}>
            {book.title}
          </AppText>
          <AppText variant="callout" tone="muted" numberOfLines={1}>
            {book.author || "Unknown author"}
          </AppText>
          <View style={styles.meta}>
            <View style={[styles.dot, { backgroundColor: statusColor }]} />
            <AppText variant="caption" tone="muted" numberOfLines={1} tabular>
              {statusLabel(book.status)} · {pages}
            </AppText>
          </View>
          {percent != null && book.status !== "want_to_read" ? (
            <View style={styles.progress}>
              <View style={{ flex: 1 }}>
                <ProgressBar
                  percent={percent}
                  thickness={4}
                  tone={book.status === "finished" ? "gilt" : "accent"}
                  accessibilityLabel={`${book.title} ${percent}% complete`}
                />
              </View>
              <AppText variant="caption" tone="subtle" tabular style={styles.pct}>
                {percent}%
              </AppText>
            </View>
          ) : null}
        </View>
        {!selectionMode && onQuickUpdate ? (
          <IconButton
            icon="bookmark-outline"
            label={`Update progress for ${book.title}`}
            variant="tinted"
            size={36}
            onPress={onQuickUpdate}
            style={styles.quick}
          />
        ) : null}
      </Animated.View>
    </Touchable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  body: { flex: 1, gap: 3 },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  progress: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  pct: { minWidth: 32, textAlign: "right" },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  quick: { alignSelf: "center" },
});
