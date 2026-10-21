import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../constants/colors";
import { Typography } from "../constants/typography";
import { Spacing } from "../constants/spacing";
import { PrimaryButton } from "../components/PrimaryButton";
import { SecondaryButton } from "../components/SecondaryButton";
import { useAuth } from "../context/auth-context";
import { LoadingScreen } from "../components/LoadingScreen";

/**
 * Welcome Screen — Entry point for unauthenticated users.
 *
 * If user is already authenticated, AuthContext handles redirect.
 * No demo mode links — real authentication only.
 */
export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading || isAuthenticated) {
    return <LoadingScreen />;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing["2xl"] }]}>
      <View style={styles.hero}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>💊</Text>
        </View>
        <Text style={styles.title}>MediCare</Text>
        <Text style={styles.subtitle}>
          Smart Medicine Reminder{"\n"}& Health Companion
        </Text>
      </View>

      <View style={styles.features}>
        <FeatureItem emoji="⏰" text="Never miss a dose" />
        <FeatureItem emoji="📊" text="Track your progress" />
        <FeatureItem emoji="👨‍⚕️" text="Connect with caregivers" />
      </View>

      <View style={[styles.actions, { paddingBottom: insets.bottom + Spacing.xl }]}>
        <PrimaryButton
          title="Log In"
          onPress={() => router.push("/login")}
        />
        <SecondaryButton
          title="Create Account"
          onPress={() => router.push("/signup")}
        />
      </View>
    </View>
  );
}

function FeatureItem({ emoji, text }: { emoji: string; text: string }) {
  return (
    <View style={styles.featureRow}>
      <Text style={styles.featureEmoji}>{emoji}</Text>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.xl,
    justifyContent: "space-between",
  },
  hero: {
    alignItems: "center",
    marginTop: Spacing["3xl"],
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: Colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  icon: {
    fontSize: 48,
  },
  title: {
    ...Typography.h1,
    color: Colors.primary[700],
    marginBottom: Spacing.sm,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.neutral[500],
    textAlign: "center",
    lineHeight: 24,
  },
  features: {
    gap: Spacing.md,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: 12,
    gap: Spacing.md,
  },
  featureEmoji: {
    fontSize: 24,
  },
  featureText: {
    ...Typography.body,
    color: Colors.neutral[700],
  },
  actions: {
    gap: Spacing.md,
  },
});
