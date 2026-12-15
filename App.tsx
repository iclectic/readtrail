import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { InstrumentSerif_400Regular } from "@expo-google-fonts/instrument-serif/400Regular";
import { InstrumentSerif_400Regular_Italic } from "@expo-google-fonts/instrument-serif/400Regular_Italic";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppNavigation } from "./src/navigation";
import { FALLBACK_SERIF, ThemeProvider, darkPalette, palette, useTheme } from "./src/theme";
import { useAppBootstrap } from "./src/hooks/useAppBootstrap";
import { OnboardingScreen } from "./src/screens/onboarding/OnboardingScreen";
import { AppSettingsProvider, useAppSettings } from "./src/context/AppSettingsContext";
import { AppErrorBoundary } from "./src/components/AppErrorBoundary";
import { FeedbackProvider } from "./src/components/feedback/FeedbackProvider";

/** Status bar follows the *app* theme, not just the OS (dark theme on a light phone). */
function ThemedStatusBar() {
  const { scheme } = useTheme();
  return <StatusBar style={scheme === "dark" ? "light" : "dark"} />;
}

function RootExperience({
  onboardingDismissed,
  setOnboardingDismissed,
  fontsLoaded,
}: {
  onboardingDismissed: boolean;
  setOnboardingDismissed: (value: boolean) => void;
  fontsLoaded: boolean;
}) {
  const { settings, save } = useAppSettings();
  const showOnboarding = !settings.onboardingCompleted && !onboardingDismissed;

  return (
    <ThemeProvider
      preference={settings.theme}
      reduceMotion={settings.reduceMotion}
      fontsLoaded={fontsLoaded}
    >
      <ThemedStatusBar />
      <FeedbackProvider>
        {showOnboarding ? (
          <OnboardingScreen
            onComplete={async () => {
              await save({ onboardingCompleted: true });
              setOnboardingDismissed(true);
            }}
            onSkip={async () => {
              await save({ onboardingCompleted: true });
              setOnboardingDismissed(true);
            }}
          />
        ) : (
          <AppNavigation />
        )}
      </FeedbackProvider>
      {__DEV__ && showOnboarding ? (
        <Pressable style={styles.devSkip} onPress={() => setOnboardingDismissed(true)}>
          <Text style={styles.devSkipText}>Dev skip</Text>
        </Pressable>
      ) : null}
    </ThemeProvider>
  );
}

/** Pre-theme boot surfaces follow the OS scheme (settings aren't loaded yet). */
function BootFrame({ children, alert }: { children: React.ReactNode; alert?: boolean }) {
  const dark = useColorScheme() === "dark";
  const p = dark ? darkPalette : palette;
  return (
    <View
      style={[styles.boot, { backgroundColor: p.paper }]}
      accessibilityRole={alert ? "alert" : undefined}
      accessibilityLabel={alert ? undefined : "Loading ReadTrail"}
    >
      <StatusBar style={dark ? "light" : "dark"} />
      <Text style={[styles.brand, { color: p.ink }]}>
        Read<Text style={{ color: p.accent }}>Trail</Text>
      </Text>
      {children}
    </View>
  );
}

export default function App() {
  const [bootAttempt, setBootAttempt] = useState(0);
  const [boundaryKey, setBoundaryKey] = useState(0);
  const bootstrap = useAppBootstrap(bootAttempt);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const dark = useColorScheme() === "dark";
  const p = dark ? darkPalette : palette;
  // The display serif is part of the identity, but never a reason to block:
  // on failure the theme falls back to the platform serif.
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
  });
  const fontsSettled = fontsLoaded || Boolean(fontError);

  if (bootstrap.status === "loading" || (bootstrap.status === "ready" && !fontsSettled)) {
    return (
      <BootFrame>
        <ActivityIndicator color={p.accent} />
        <Text style={[styles.helper, { color: p.inkMuted }]}>Preparing your library…</Text>
      </BootFrame>
    );
  }

  if (bootstrap.status === "error") {
    return (
      <BootFrame alert>
        <Text style={[styles.error, { color: p.danger }]}>{bootstrap.message}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Try again"
          onPress={() => setBootAttempt((n) => n + 1)}
          style={({ pressed }) => [
            styles.retry,
            { backgroundColor: p.accent, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <Text style={[styles.retryLabel, { color: p.accentInk }]}>Try again</Text>
        </Pressable>
      </BootFrame>
    );
  }

  return (
    <SafeAreaProvider>
      <AppErrorBoundary key={boundaryKey} onReset={() => setBoundaryKey((n) => n + 1)}>
        <AppSettingsProvider initial={bootstrap.settings}>
          <RootExperience
            onboardingDismissed={onboardingDismissed}
            setOnboardingDismissed={setOnboardingDismissed}
            fontsLoaded={fontsLoaded}
          />
        </AppSettingsProvider>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 24,
  },
  brand: {
    fontFamily: FALLBACK_SERIF,
    fontSize: 40,
    letterSpacing: -0.8,
  },
  helper: { fontSize: 14 },
  error: { textAlign: "center", lineHeight: 22, maxWidth: 340 },
  retry: {
    marginTop: 8,
    minHeight: 48,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: "center",
  },
  retryLabel: {
    fontWeight: "700",
    fontSize: 16,
  },
  devSkip: { position: "absolute", bottom: 24, right: 16, padding: 8 },
  devSkipText: { color: palette.inkSubtle, fontSize: 12 },
});
