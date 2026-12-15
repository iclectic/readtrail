import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { Chip } from "../ui/Chip";
import { TextField } from "../ui/TextField";
import { IconButton } from "../ui/IconButton";
import { AppText } from "../ui/AppText";
import { REFLOW, useTheme } from "../../theme";
import { parseTagNames } from "../../domain/tags";

type Props = {
  value: string[];
  suggestions?: string[];
  onChange: (tags: string[]) => void;
};

/**
 * Tag editor. Added tags join the row and the row reflows (layout
 * transition); suggestions are one tap away below.
 */
export function TagEditor({ value, suggestions = [], onChange }: Props) {
  const { spacing, reduceMotion } = useTheme();
  const [draft, setDraft] = useState("");

  const unusedSuggestions = useMemo(
    () => suggestions.filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase())),
    [suggestions, value]
  );

  function addFromDraft() {
    const next = [...value];
    for (const name of parseTagNames(draft)) {
      if (!next.some((v) => v.toLowerCase() === name.toLowerCase())) {
        next.push(name);
      }
    }
    onChange(next);
    setDraft("");
  }

  return (
    <View style={{ gap: spacing.sm }} accessibilityLabel="Book tags">
      <AppText variant="label" accessibilityRole="header">
        Tags
      </AppText>
      {value.length > 0 ? (
        <View style={styles.row} accessibilityLabel={`${value.length} tags selected`}>
          {value.map((tag) => (
            <Animated.View key={tag} layout={reduceMotion ? undefined : REFLOW}>
              <Chip
                label={tag}
                icon="close"
                selected
                appearance="soft"
                onPress={() => onChange(value.filter((t) => t !== tag))}
                accessibilityHint="Double tap to remove tag"
              />
            </Animated.View>
          ))}
        </View>
      ) : null}
      <View style={styles.addRow}>
        <View style={{ flex: 1 }}>
          <TextField
            label="Add tags (comma separated)"
            hideLabel
            value={draft}
            onChangeText={setDraft}
            autoCapitalize="none"
            placeholder="Add tags, e.g. favourites, classics"
            onSubmitEditing={addFromDraft}
            returnKeyType="done"
            icon="pricetag-outline"
          />
        </View>
        <IconButton
          icon="add"
          label="Add tags"
          variant="filled"
          size={44}
          disabled={!draft.trim()}
          onPress={addFromDraft}
        />
      </View>
      {unusedSuggestions.length > 0 ? (
        <View style={styles.row}>
          {unusedSuggestions.slice(0, 8).map((tag) => (
            <Chip key={tag} label={tag} icon="add" onPress={() => onChange([...value, tag])} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  addRow: { flexDirection: "row", alignItems: "center", gap: 8 },
});
