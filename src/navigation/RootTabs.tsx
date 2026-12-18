import React from "react";
import { StyleSheet, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import type { RootTabParamList } from "../types/navigation";
import { LibraryStack } from "./LibraryStack";
import { SettingsStack } from "./SettingsStack";
import { StatsScreen } from "../screens/library/StatsScreen";
import { GoalsScreen } from "../screens/goals/GoalsScreen";
import { DiscoverScreen } from "../screens/discover/DiscoverScreen";
import { useTheme } from "../theme";
import { t } from "../i18n";

const Tab = createBottomTabNavigator<RootTabParamList>();

type IconPair = [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap];
const ICONS: Record<keyof RootTabParamList, IconPair> = {
  LibraryTab: ["library", "library-outline"],
  DiscoverTab: ["compass", "compass-outline"],
  GoalsTab: ["flag", "flag-outline"],
  StatsTab: ["analytics", "analytics-outline"],
  SettingsTab: ["settings", "settings-outline"],
};

/**
 * Tabs are peers, switched dozens of times a day, so switching never slides
 * or animates (animate-expo: "tab switches never slide"). The selected tab is
 * marked by a filled glyph, ink colour and a small gilt mark — state, not
 * motion. Each tab screen draws its own editorial header, so the navigator's
 * header is off (the old layout showed two titles).
 */
export function RootTabs() {
  const { colors } = useTheme();
  const copy = t();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        animation: "none",
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkSubtle,
        tabBarLabelStyle: styles.label,
        tabBarStyle: {
          backgroundColor: colors.paperElevated,
          borderTopColor: colors.line,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
        },
        tabBarIcon: ({ color, focused }) => {
          const [filled, outline] = ICONS[route.name];
          return (
            <View style={styles.iconWrap}>
              <Ionicons name={focused ? filled : outline} size={22} color={focused ? colors.accent : color} />
              <View
                style={[
                  styles.mark,
                  { backgroundColor: colors.gilt, opacity: focused ? 1 : 0 },
                ]}
              />
            </View>
          );
        },
      })}
    >
      <Tab.Screen
        name="LibraryTab"
        component={LibraryStack}
        options={{ title: copy.tabs.library, tabBarAccessibilityLabel: copy.tabs.library }}
      />
      <Tab.Screen
        name="DiscoverTab"
        component={DiscoverScreen}
        options={{ title: copy.tabs.discover, tabBarAccessibilityLabel: copy.tabs.discover }}
      />
      <Tab.Screen
        name="GoalsTab"
        component={GoalsScreen}
        options={{ title: copy.tabs.goals, tabBarAccessibilityLabel: copy.tabs.goals }}
      />
      <Tab.Screen
        name="StatsTab"
        component={StatsScreen}
        options={{ title: copy.tabs.stats, tabBarAccessibilityLabel: copy.tabs.stats }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsStack}
        options={{ title: copy.tabs.settings, tabBarAccessibilityLabel: copy.tabs.settings }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 11, fontWeight: "600", letterSpacing: 0.1 },
  iconWrap: { alignItems: "center", gap: 3, paddingTop: 2 },
  mark: { width: 4, height: 4, borderRadius: 2 },
});
