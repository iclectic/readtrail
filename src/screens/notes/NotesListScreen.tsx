import React, { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import type { LibraryStackParamList } from "../../types/navigation";
import type { Note } from "../../domain/types";
import { getNotesByBookId } from "../../db";
import { AppText, Button, EmptyState, SkeletonList, Touchable } from "../../components";
import { REFLOW, useTheme } from "../../theme";
import { formatDate } from "../../utils/formatDate";
import { logger } from "../../utils/logger";

type Props = NativeStackScreenProps<LibraryStackParamList, "NotesList">;

const KIND_LABEL: Record<Note["kind"], string> = {
  note: "Note",
  quote: "Quotation",
  reflection: "Reflection",
};

export function NotesListScreen({ navigation, route }: Props) {
  const { bookId } = route.params;
  const { colors, spacing, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      setNotes(await getNotesByBookId(bookId));
    } catch (e) {
      logger.error("[notes] load failed", e);
    } finally {
      setLoaded(true);
    }
  }, [bookId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const add = () => navigation.navigate("NoteEditor", { bookId });

  return (
    <View style={[styles.flex, { backgroundColor: colors.paper }]}>
      <Animated.FlatList
        data={notes}
        keyExtractor={(item) => item.id}
        itemLayoutAnimation={reduceMotion ? undefined : REFLOW}
        initialNumToRender={10}
        windowSize={9}
        contentContainerStyle={{
          padding: spacing.md + 4,
          paddingBottom: insets.bottom + 96,
          gap: spacing.md,
          flexGrow: 1,
        }}
        ListHeaderComponent={
          notes.length ? (
            <View style={{ gap: 2 }}>
              <AppText variant="eyebrow" tone="subtle">
                Marginalia
              </AppText>
              <AppText variant="display" accessibilityRole="header">
                Notes & quotes
              </AppText>
              <AppText variant="caption" tone="subtle" tabular>
                {notes.length} saved · {notes.filter((n) => n.isFavourite).length} favourite
              </AppText>
            </View>
          ) : null
        }
        ListEmptyComponent={
          loaded ? (
            <EmptyState
              title="No notes yet"
              body="Capture quotations, reflections and reminders as you read."
              art="chatbubble-ellipses-outline"
              actionLabel="Add note"
              onAction={add}
            />
          ) : (
            <SkeletonList rows={3} />
          )
        }
        renderItem={({ item }) => <NoteCard note={item} onPress={() => navigation.navigate("NoteEditor", { bookId, noteId: item.id })} />}
      />
      {notes.length ? (
        <View style={[styles.fab, { bottom: insets.bottom + spacing.md, right: spacing.md + 4 }]}>
          <Button label="Add note" icon="add" block={false} onPress={add} />
        </View>
      ) : null}
    </View>
  );
}

function NoteCard({ note, onPress }: { note: Note; onPress: () => void }) {
  const { colors, spacing, radii } = useTheme();
  const isQuote = note.kind === "quote";
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={`${KIND_LABEL[note.kind]}${note.page != null ? `, page ${note.page}` : ""}${
        note.isFavourite ? ", favourite" : ""
      }: ${note.body.slice(0, 80)}`}
      accessibilityHint="Opens the note for editing"
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: isQuote ? colors.paperElevated : colors.paperSunken,
          borderColor: colors.line,
          borderRadius: radii.lg,
          padding: spacing.md,
          gap: spacing.sm,
          borderLeftColor: isQuote ? colors.gilt : colors.line,
        },
      ]}
    >
      <View style={styles.meta}>
        <AppText variant="eyebrow" tone={isQuote ? "gilt" : "accent"}>
          {KIND_LABEL[note.kind]}
          {note.page != null ? ` · p. ${note.page}` : ""}
        </AppText>
        {note.isFavourite ? <Ionicons name="star" size={14} color={colors.gilt} /> : null}
      </View>
      <AppText variant={isQuote ? "quote" : "body"} numberOfLines={6}>
        {isQuote ? `“${note.body}”` : note.body}
      </AppText>
      <AppText variant="caption" tone="subtle">
        {formatDate(note.updatedAt)}
        {note.tags ? ` · ${note.tags}` : ""}
      </AppText>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: StyleSheet.hairlineWidth, borderLeftWidth: 3 },
  meta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  fab: { position: "absolute" },
});
