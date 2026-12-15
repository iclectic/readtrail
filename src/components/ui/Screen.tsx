import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme";

type Props = {
  scroll?: boolean;
  padded?: boolean;
  /** Add the top safe-area inset (screens without a native header). */
  insetTop?: boolean;
  /** Leave room for the floating tab bar / bottom actions. */
  bottomSpace?: number;
  /** Wrap in a KeyboardAvoidingView (forms). */
  keyboard?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  refreshControl?: ScrollViewProps["refreshControl"];
  accessibilityLabel?: string;
};

/** Page container: parchment ground, consistent gutters and safe areas. */
export function Screen({
  scroll = false,
  padded = true,
  insetTop = false,
  bottomSpace = 0,
  keyboard = false,
  style,
  children,
  refreshControl,
  accessibilityLabel,
}: Props) {
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();

  const contentStyle: StyleProp<ViewStyle> = [
    {
      paddingTop: insetTop ? insets.top : spacing.xs,
      paddingBottom: insets.bottom + spacing.xl + bottomSpace,
      paddingHorizontal: padded ? spacing.md + 4 : 0,
      flexGrow: 1,
    },
    style,
  ];

  const body = scroll ? (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={contentStyle}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      refreshControl={refreshControl}
      accessibilityLabel={accessibilityLabel}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, { backgroundColor: colors.paper }, contentStyle]}>{children}</View>
  );

  if (!keyboard) return body;
  return (
    <KeyboardAvoidingView
      style={[styles.fill, { backgroundColor: colors.paper }]}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      {body}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
