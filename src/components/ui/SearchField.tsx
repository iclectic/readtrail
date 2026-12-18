import React, { useRef, useState } from "react";
import { Platform, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { CSS_EASE_OUT, DURATION, useTheme } from "../../theme";
import { Touchable } from "./Touchable";

type Props = Omit<TextInputProps, "value" | "onChangeText"> & {
  value: string;
  onChangeText: (value: string) => void;
  /** Accessible name — also used as placeholder when none is given. */
  label: string;
};

/**
 * Rounded search field. The clear button fades/scales in only when there is
 * text (opacity + scale from 0.9, never 0) and keeps its slot, so typing the
 * first character doesn't nudge the text.
 */
export function SearchField({ value, onChangeText, label, placeholder, ...rest }: Props) {
  const { colors, radii, typography, maxFontSizeMultiplier } = useTheme();
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const hasText = value.length > 0;

  return (
    <Animated.View
      style={[
        styles.field,
        {
          backgroundColor: colors.paperSunken,
          borderColor: focused ? colors.accent : "transparent",
          borderRadius: radii.pill,
          transitionProperty: "borderColor",
          transitionDuration: DURATION.quick,
          transitionTimingFunction: CSS_EASE_OUT,
        },
      ]}
    >
      <Ionicons name="search" size={18} color={focused ? colors.accent : colors.inkSubtle} />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ?? label}
        placeholderTextColor={colors.inkSubtle}
        accessibilityLabel={label}
        accessibilityRole="search"
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        selectionColor={colors.accent}
        cursorColor={colors.accent}
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, typography.body, { color: colors.ink }]}
        {...rest}
      />
      <Animated.View
        pointerEvents={hasText ? "auto" : "none"}
        style={{
          opacity: hasText ? 1 : 0,
          transform: [{ scale: hasText ? 1 : 0.9 }],
          transitionProperty: ["opacity", "transform"],
          transitionDuration: DURATION.quick,
          transitionTimingFunction: CSS_EASE_OUT,
        }}
      >
        <Touchable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          accessibilityElementsHidden={!hasText}
          importantForAccessibility={hasText ? "auto" : "no-hide-descendants"}
          hitSlop={12}
          onPress={() => {
            onChangeText("");
            inputRef.current?.focus();
          }}
        >
          <View style={[styles.clear, { backgroundColor: colors.lineStrong }]}>
            <Ionicons name="close" size={13} color={colors.paperElevated} />
          </View>
        </Touchable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    minHeight: 46,
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    paddingVertical: Platform.select({ ios: 12, default: 8 }),
  },
  clear: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
