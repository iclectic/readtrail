import React, { Component, type ErrorInfo, type ReactNode } from "react";
import { Appearance, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { reportError } from "../services/crashReporting";
import { darkPalette, palette } from "../theme/tokens";
import { logger } from "../utils/logger";

type Props = {
  children: ReactNode;
  onReset?: () => void;
};

type State = {
  hasError: boolean;
  message: string;
};

const SERIF = Platform.select({ ios: "Georgia", default: "serif" });

/**
 * Catches render errors so a single screen failure does not white-screen the app.
 * Class component required for componentDidCatch. It renders outside the theme
 * provider (the provider may be what failed), so it reads the OS scheme.
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "Something went wrong while rendering the screen.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error("[ui] render error", error, info.componentStack);
    reportError(error, { componentStack: info.componentStack ?? undefined });
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: "" });
    this.props.onReset?.();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    const p = Appearance.getColorScheme() === "dark" ? darkPalette : palette;

    return (
      <View style={[styles.wrap, { backgroundColor: p.paper }]} accessibilityRole="alert">
        <Text style={[styles.brand, { color: p.accent }]}>ReadTrail</Text>
        <Text style={[styles.title, { color: p.ink }]}>Something went wrong</Text>
        <Text style={[styles.body, { color: p.inkMuted }]}>
          The screen hit an unexpected error. Your library data on this device has not been
          cleared. You can try again or reopen the app.
        </Text>
        <Text
          style={[styles.detail, { color: p.inkSubtle, backgroundColor: p.paperSunken }]}
          numberOfLines={4}
        >
          {this.state.message}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={this.handleReset}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: p.accent, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <Text style={[styles.buttonLabel, { color: p.accentInk }]}>Try again</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 28,
  },
  brand: { fontFamily: SERIF, fontSize: 22, letterSpacing: -0.3 },
  title: { fontFamily: SERIF, fontSize: 32, letterSpacing: -0.5, textAlign: "center" },
  body: { textAlign: "center", lineHeight: 22, fontSize: 15, maxWidth: 360 },
  detail: {
    textAlign: "center",
    fontSize: 12,
    lineHeight: 17,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    overflow: "hidden",
    maxWidth: 360,
  },
  button: {
    marginTop: 8,
    minHeight: 48,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: "center",
  },
  buttonLabel: { fontWeight: "700", fontSize: 16 },
});
