import React, { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import type { Collection } from "../../domain/types";
import { createId } from "../../domain";
import {
  createCollection,
  deleteCollection,
  getAllCollections,
  getBookIdsInCollection,
} from "../../db";
import {
  AppText,
  EmptyState,
  IconButton,
  ScreenHeader,
  TextField,
  bindingFor,
  useFeedback,
} from "../../components";
import { REFLOW, useTheme } from "../../theme";
import { successHaptic, warningHaptic } from "../../utils/haptics";
import { logger } from "../../utils/logger";

export function CollectionsScreen() {
  const { colors, spacing, radii, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast } = useFeedback();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await getAllCollections();
      setCollections(rows);
      const next: Record<string, number> = {};
      for (const c of rows) {
        next[c.id] = (await getBookIdsInCollection(c.id)).length;
      }
      setCounts(next);
    } catch (e) {
      logger.error("[collections] load failed", e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  async function onCreate() {
    if (!name.trim()) {
      Alert.alert("Name required", "Please enter a collection name.");
      return;
    }
    setSaving(true);
    try {
      await createCollection({ id: createId("collection"), name: name.trim() });
      toast(`Created “${name.trim()}”`);
      setName("");
      successHaptic();
      await load();
    } catch (e) {
      Alert.alert(
        "Could not create collection",
        e instanceof Error ? e.message : "A collection with that name may already exist."
      );
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(collection: Collection) {
    warningHaptic();
    Alert.alert("Delete collection", `Delete “${collection.name}”? Books stay in your library.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteCollection(collection.id);
          successHaptic();
          toast("Collection deleted");
          await load();
        },
      },
    ]);
  }

  return (
    <Animated.FlatList
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ padding: spacing.md + 4, paddingBottom: insets.bottom + spacing.xl, gap: spacing.sm }}
      data={collections}
      keyExtractor={(item) => item.id}
      itemLayoutAnimation={reduceMotion ? undefined : REFLOW}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={10}
      ListHeaderComponent={
        <View style={{ gap: spacing.md, marginBottom: spacing.sm }}>
          <ScreenHeader
            compact
            eyebrow="Library"
            title="Collections"
            subtitle="Group books into as many shelves as you like."
          />
          <View style={styles.createRow}>
            <View style={{ flex: 1 }}>
              <TextField
                label="New collection"
                hideLabel
                placeholder="New collection name"
                value={name}
                onChangeText={setName}
                returnKeyType="done"
                onSubmitEditing={onCreate}
                icon="albums-outline"
              />
            </View>
            <IconButton
              icon="add"
              label="Create collection"
              variant="filled"
              size={48}
              disabled={saving || !name.trim()}
              onPress={onCreate}
            />
          </View>
        </View>
      }
      ListEmptyComponent={
        <EmptyState inline title="No collections yet" body="Create one to organise your library." art="albums-outline" />
      }
      renderItem={({ item }) => {
        const count = counts[item.id] ?? 0;
        const binding = bindingFor(item.name);
        return (
          <View
            style={[
              styles.card,
              { borderColor: colors.line, backgroundColor: colors.paperElevated, borderRadius: radii.lg },
            ]}
          >
            {/* A tiny stack of spines in the collection's own colour. */}
            <View style={styles.spines} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              {[0, 1, 2].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.spine,
                    { backgroundColor: binding, opacity: 1 - i * 0.22, height: 36 - i * 5 },
                  ]}
                />
              ))}
            </View>
            <View
              style={{ flex: 1 }}
              accessible
              accessibilityLabel={`${item.name}, ${count} book${count === 1 ? "" : "s"}`}
            >
              <AppText variant="subtitle">{item.name}</AppText>
              <AppText variant="caption" tone="subtle" tabular>
                {count} book{count === 1 ? "" : "s"}
              </AppText>
            </View>
            <IconButton
              icon="trash-outline"
              label={`Delete ${item.name} collection`}
              onPress={() => confirmDelete(item)}
            />
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  createRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  spines: { flexDirection: "row", alignItems: "flex-end", gap: 2, width: 32 },
  spine: { width: 8, borderRadius: 2 },
});
