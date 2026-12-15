import React, { forwardRef, useState } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { CSS_EASE_OUT, DURATION, ENTER_FADE, EXIT_FADE, useTheme } from "../../theme";
import { AppText } from "./AppText";

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Hide the visual label (it is still the accessible name). */
  hideLabel?: boolean;
};

/**
 * Text input with a focus ring that crossfades in (border colour, 180ms) —
 * the ring is drawn with a constant border width so focus never shifts layout.
 * Errors fade in below the field and are announced politely.
 */
export const TextField = forwardRef<TextInput, Props>(function TextField(
  { label, error, hint, icon, hideLabel, style, onFocus, onBlur, multiline, ...rest },
  ref
) {
  const { colors, radii, typography, maxFontSizeMultiplier } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.accent : colors.line;

  return (
    <View style={styles.wrap}>
      {hideLabel ? null : (
        <AppText variant="label" tone="ink" accessible={false}>
          {label}
        </AppText>
      )}
      <Animated.View
        style={[
          styles.field,
          {
            backgroundColor: colors.paperElevated,
            borderColor,
            borderRadius: radii.md,
            alignItems: multiline ? "flex-start" : "center",
            transitionProperty: "borderColor",
            transitionDuration: DURATION.quick,
            transitionTimingFunction: CSS_EASE_OUT,
          },
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={focused ? colors.accent : colors.inkSubtle}
            style={multiline ? styles.iconTop : null}
          />
        ) : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.inkSubtle}
          accessibilityLabel={label}
          accessibilityState={{ disabled: Boolean(rest.editable === false) }}
          accessibilityHint={error ? error : hint}
          maxFontSizeMultiplier={maxFontSizeMultiplier}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          multiline={multiline}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            typography.body,
            { color: colors.ink },
            multiline ? styles.multiline : null,
            style,
          ]}
          {...rest}
        />
      </Animated.View>
      {error ? (
        <Animated.View entering={ENTER_FADE} exiting={EXIT_FADE} style={styles.message}>
          <Ionicons name="alert-circle" size={14} color={colors.danger} />
          <AppText
            variant="caption"
            tone="danger"
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            style={{ flex: 1 }}
          >
            {error}
          </AppText>
        </Animated.View>
      ) : hint ? (
        <AppText variant="caption" tone="subtle">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  field: {
    borderWidth: 1.5,
    flexDirection: "row",
    paddingHorizontal: 14,
    gap: 10,
    minHeight: 50,
  },
  input: { flex: 1, paddingVertical: 12 },
  multiline: { textAlignVertical: "top", minHeight: 96 },
  iconTop: { marginTop: 14 },
  message: { flexDirection: "row", alignItems: "center", gap: 6 },
});
