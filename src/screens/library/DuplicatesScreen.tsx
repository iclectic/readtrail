import React, { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import type { LibraryStackParamList } from "../../types/navigation";
import { getAllBooks } from "../../db";
import {
  duplicateReasonLabel,
  findDuplicateGroups,
  type DuplicateGroup,
} from "../../domain/duplicates";
import { mergeKeepNewest } from "../../services/libraryBulkService";
import {
  AppText,
  BookCover,
  Button,
  EmptyState,
  ScreenHeader,
  Touchable,
  useFeedback,
} from "../../components";
import { REFLOW, useTheme } from "../../theme";
import { formatDate } from "../../utils/formatDate";
import { successHaptic, warningHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

type Props = NativeStackScreenProps<LibraryStackParamList, "Duplicates">;

export function DuplicatesScreen({ navigation }: Props) {
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast } = useFeedback();
  const [groups, setGroups] = useState<DuplicateGroup[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const books = await getAllBooks();
      setGroups(findDuplicateGroups(books));
    } catch (e) {
      logger.error("[duplicates] load failed", e);
    } finally {
      setLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  function confirmMerge(group: DuplicateGroup) {
    warningHaptic();
    Alert.alert(
      "Keep newest copy?",
      `This will keep the most recently updated book and delete ${group.books.length - 1} other cop${group.books.length - 1 === 1 ? "y" : "ies"}. Progress on deleted copies is removed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Keep newest",
          style: "destructive",
          onPress: async () => {
            try {
              await mergeKeepNewest(group.books);
              successHaptic();
              toast("Duplicates merged");
              await load();
            } catch (e) {
              Alert.alert("Error", e instanceof Error ? e.message : "Could not merge.");
            }
          },
        },
      ]
    );
  }

  return (
    <Animated.FlatList
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ padding: spacing.md + 4, paddingBottom: insets.bottom + spacing.xl, gap: spacing.md }}
      data={groups}
      keyExtractor={(item) => item.key}
      itemLayoutAnimation={reduceMotion ? undefined : REFLOW}
      initialNumToRender={6}
      ListHeaderComponent={
        <ScreenHeader
          compact
          eyebrow="Library"
          title="Possible duplicates"
          subtitle="Matched by ISBN or identical title and author. Review before deleting."
        />
      }
      ListEmptyComponent={
        loaded ? (
          <EmptyState
            inline
            art="checkmark-done-outline"
            title="No duplicates found"
            body="Your library looks tidy. New matches will appear here after imports or catalogue adds."
          />
        ) : null
      }
      renderItem={({ item }) => (
        <View
          style={[
            styles.card,
            {
              borderColor: colors.line,
              backgroundColor: colors.paperElevated,
              borderRadius: radii.lg,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <AppText variant="eyebrow" tone="accent">
            {duplicateReasonLabel(item.reason)} · {item.books.length} copies
          </AppText>
          {item.books.map((book) => (
            <Touchable
              key={book.id}
              accessibilityRole="link"
              accessibilityLabel={`Open ${book.title} by ${book.author || "Unknown author"}`}
              onPress={() => navigation.navigate("BookDetails", { bookId: book.id })}
              style={styles.copy}
            >
              <BookCover uri={book.coverUri} title={book.title} size="xs" />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {book.title}
                </AppText>
                <AppText variant="caption" tone="subtle" numberOfLines={1}>
                  {book.author || "Unknown author"} · updated {formatDate(book.updatedAt)}
                </AppText>
              </View>
            </Touchable>
          ))}
          <Button
            label="Keep newest, delete others"
            accessibilityLabel={`Keep newest of ${item.books.length} copies, delete others`}
            variant="danger"
            size="sm"
            onPress={() => confirmMerge(item)}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth },
  copy: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
});
