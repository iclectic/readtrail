import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { LibraryStackParamList } from "../../types/navigation";
import type { NoteKind } from "../../domain/types";
import { NOTE_KINDS } from "../../domain/types";
import { createId } from "../../domain";
import { createNote, deleteNote, getNoteById, updateNote } from "../../db";
import { enrolNoteInMemory, removeNoteFromMemory } from "../../services/memoryService";
import {
  AppText,
  Button,
  ListRow,
  SegmentedControl,
  Surface,
  TextField,
  useFeedback,
} from "../../components";
import { useTheme } from "../../theme";
import { successHaptic, warningHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

type Props = NativeStackScreenProps<LibraryStackParamList, "NoteEditor">;

export function NoteEditorScreen({ navigation, route }: Props) {
  const { bookId, noteId } = route.params;
  const isEdit = Boolean(noteId);
  const { colors, typography, spacing, radii, maxFontSizeMultiplier } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast } = useFeedback();
  const [body, setBody] = useState("");
  const [page, setPage] = useState("");
  const [tags, setTags] = useState("");
  const [kind, setKind] = useState<NoteKind>("note");
  const [isFavourite, setIsFavourite] = useState(false);
  const [includedInMemory, setIncludedInMemory] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? "Edit note" : "Add note" });
  }, [isEdit, navigation]);

  useEffect(() => {
    if (!noteId) return;
    (async () => {
      try {
        const note = await getNoteById(noteId);
        if (!note) {
          Alert.alert("Not found", "That note no longer exists.", [
            { text: "OK", onPress: () => navigation.goBack() },
          ]);
          return;
        }
        setBody(note.body);
        setPage(note.page != null ? String(note.page) : "");
        setTags(note.tags);
        setKind(note.kind);
        setIsFavourite(note.isFavourite);
        setIncludedInMemory(note.includedInMemory);
      } catch (e) {
        logger.error("[note] load failed", e);
      }
    })();
  }, [noteId, navigation]);

  async function onSave() {
    if (!body.trim()) {
      Alert.alert("Missing note", "Please write something before saving.");
      return;
    }
    const pageValue = page.trim() ? Number(page) : null;
    if (pageValue != null && (!Number.isInteger(pageValue) || pageValue < 0)) {
      Alert.alert("Invalid page", "Page must be a whole number.");
      return;
    }
    setSaving(true);
    try {
      const enrol =
        includedInMemory || isFavourite || kind === "quote" || kind === "reflection";

      if (isEdit && noteId) {
        await updateNote(noteId, {
          body: body.trim(),
          page: pageValue,
          tags: tags.trim(),
          kind,
          isFavourite,
        });
        if (enrol) await enrolNoteInMemory(noteId);
        else await removeNoteFromMemory(noteId);
      } else {
        const created = await createNote({
          id: createId("note"),
          bookId,
          body: body.trim(),
          page: pageValue,
          tags: tags.trim(),
          kind,
          isFavourite,
          includedInMemory: enrol,
        });
        if (enrol) await enrolNoteInMemory(created.id);
      }
      successHaptic();
      toast(isEdit ? "Note updated" : "Note saved");
      navigation.goBack();
    } catch (e) {
      logger.error("[note] save failed", e);
      Alert.alert("Error", "Could not save this note.");
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    if (!noteId) return;
    warningHaptic();
    Alert.alert("Delete note", "Delete this note permanently?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteNote(noteId);
          successHaptic();
          toast("Note deleted");
          navigation.goBack();
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.paper }}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      <ScrollView
        contentContainerStyle={{ padding: spacing.md + 4, paddingBottom: insets.bottom + spacing.xl, gap: spacing.md }}
        keyboardShouldPersistTaps="handled"
      >
        <SegmentedControl
          accessibilityLabel="Note type"
          value={kind}
          onChange={setKind}
          segments={NOTE_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
        />
        <View
          style={[
            styles.page,
            {
              backgroundColor: colors.paperElevated,
              borderColor: colors.line,
              borderLeftColor: kind === "quote" ? colors.gilt : colors.line,
              borderRadius: radii.lg,
              padding: spacing.md,
            },
          ]}
        >
          <TextInput
            value={body}
            onChangeText={setBody}
            multiline
            accessibilityLabel="Note"
            placeholder={
              kind === "quote"
                ? "Copy the passage exactly as written…"
                : kind === "reflection"
                  ? "What did this make you think?"
                  : "Write a note…"
            }
            placeholderTextColor={colors.inkSubtle}
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            style={[
              kind === "quote" ? typography.quote : typography.body,
              styles.bodyInput,
              { color: colors.ink },
            ]}
          />
        </View>
        <View style={styles.row}>
          <View style={{ width: 120 }}>
            <TextField label="Page" value={page} onChangeText={setPage} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label="Tags"
              hint="Comma separated"
              value={tags}
              onChangeText={setTags}
              autoCapitalize="none"
            />
          </View>
        </View>
        <Surface tone="raised" padding={0}>
          <ListRow
            title="Favourite"
            icon="star-outline"
            iconTone="gilt"
            switchValue={isFavourite}
            onSwitchChange={setIsFavourite}
          />
          <ListRow
            title="Reading Memory"
            subtitle="Resurface this later"
            icon="sparkles-outline"
            divider
            switchValue={includedInMemory}
            onSwitchChange={setIncludedInMemory}
          />
        </Surface>
        <AppText variant="caption" tone="subtle" accessibilityRole="summary">
          Reading Memory only revisits notes you saved. It never invents quotations from books.
        </AppText>
        <Button label={saving ? "Saving…" : "Save note"} size="lg" loading={saving} onPress={onSave} />
        {isEdit ? <Button label="Delete note" variant="danger" icon="trash-outline" onPress={confirmDelete} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const KIND_LABEL: Record<NoteKind, string> = { note: "Note", quote: "Quote", reflection: "Reflection" };

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  page: { borderWidth: StyleSheet.hairlineWidth, borderLeftWidth: 3 },
  bodyInput: { minHeight: 160, textAlignVertical: "top", padding: 0 },
});
