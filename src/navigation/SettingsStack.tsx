import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SettingsScreen } from "../screens/settings/SettingsScreen";
import { PrivacyScreen } from "../screens/settings/PrivacyScreen";
import { useTheme } from "../theme";
import { stackScreenOptions } from "./stackOptions";

export type SettingsStackParamList = {
  SettingsHome: undefined;
  Privacy: undefined;
};

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export function SettingsStack() {
  const { colors, typography, reduceMotion } = useTheme();

  return (
    <Stack.Navigator screenOptions={stackScreenOptions(colors, typography, reduceMotion)}>
      <Stack.Screen
        name="SettingsHome"
        component={SettingsScreen}
        options={{ title: "Settings", headerShown: false }}
      />
      <Stack.Screen name="Privacy" component={PrivacyScreen} options={{ title: "" }} />
    </Stack.Navigator>
  );
}
