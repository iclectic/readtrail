import React from "react";
import { ActivityIndicator, StyleSheet, Switch, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { AppText } from "./AppText";
import { Touchable } from "./Touchable";

type Props = {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconTone?: "accent" | "gilt" | "danger" | "ink";
  /** Right-aligned value text, e.g. the current setting. */
  value?: string;
  onPress?: () => void;
  /** Turns the row into a switch row. */
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  loading?: boolean;
  destructive?: boolean;
  /** Draw a hairline above (rows inside a grouped Surface). */
  divider?: boolean;
  accessibilityHint?: string;
};

/**
 * One row of a grouped list (settings, navigation lists). Pressable rows get
 * the shared press scale and a chevron; switch rows expose a single
 * accessible switch with the row's title as its name.
 */
export function ListRow({
  title,
  subtitle,
  icon,
  iconTone = "accent",
  value,
  onPress,
  switchValue,
  onSwitchChange,
  loading,
  destructive,
  divider,
  accessibilityHint,
}: Props) {
  const { colors, radii, spacing } = useTheme();
  const tint = destructive
    ? colors.danger
    : { accent: colors.accent, gilt: colors.gilt, danger: colors.danger, ink: colors.ink }[iconTone];
  const tileBg = destructive
    ? colors.dangerSoft
    : { accent: colors.accentSoft, gilt: colors.giltSoft, danger: colors.dangerSoft, ink: colors.paperSunken }[
        iconTone
      ];
  const isSwitch = onSwitchChange != null;

  const content = (
    <View style={[styles.row, { paddingVertical: spacing.sm, gap: spacing.sm }]}>
      {icon ? (
        <View style={[styles.tile, { backgroundColor: tileBg, borderRadius: radii.sm }]}>
          <Ionicons name={icon} size={17} color={tint} />
        </View>
      ) : null}
      <View style={styles.text}>
        <AppText variant="body" style={destructive ? { color: colors.danger } : null}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="callout" tone="muted" numberOfLines={1}>
          {value}
        </AppText>
      ) : null}
      {loading ? <ActivityIndicator color={colors.accent} /> : null}
      {isSwitch ? (
        <Switch
          value={Boolean(switchValue)}
          onValueChange={onSwitchChange}
          accessibilityRole="switch"
          accessibilityLabel={title}
          accessibilityHint={accessibilityHint}
          accessibilityState={{ checked: Boolean(switchValue) }}
          trackColor={{ true: colors.accent, false: colors.lineStrong }}
          thumbColor={colors.paperElevated}
          ios_backgroundColor={colors.lineStrong}
        />
      ) : onPress && !loading ? (
        <Ionicons name="chevron-forward" size={18} color={colors.inkSubtle} />
      ) : null}
    </View>
  );

  return (
    <View
      style={divider ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line } : null}
    >
      {onPress && !isSwitch ? (
        <Touchable
          accessibilityRole="button"
          accessibilityLabel={value ? `${title}, ${value}` : title}
          accessibilityHint={accessibilityHint}
          accessibilityState={{ busy: Boolean(loading), disabled: Boolean(loading) }}
          disabled={loading}
          onPress={onPress}
          pressedScale={0.985}
          hitSlop={0}
        >
          {content}
        </Touchable>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", minHeight: 52 },
  tile: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 2 },
});
