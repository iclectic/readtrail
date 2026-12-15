import React from "react";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { RootTabs } from "./RootTabs";
import { useTheme } from "../theme";
import { BookCover, CoverFlightProvider } from "../components";

export function AppNavigation() {
  const { scheme, colors } = useTheme();

  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accent,
      background: colors.paper,
      card: colors.paper,
      text: colors.ink,
      border: colors.line,
      notification: colors.gilt,
    },
  };

  return (
    <CoverFlightProvider
      renderCover={(cover) => (
        <BookCover uri={cover.uri} title={cover.title} author={cover.author} size="xl" elevated />
      )}
    >
      <NavigationContainer theme={navTheme}>
        <RootTabs />
      </NavigationContainer>
    </CoverFlightProvider>
  );
}
