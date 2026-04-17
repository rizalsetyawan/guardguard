import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  useColorScheme,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Colors, getVerdictColors, type VerdictType } from "../constants/Colors";
import type { ScanResult } from "../services/api";

interface VerdictCardProps {
  result: ScanResult;
  onShare?: () => void;
  onReportFalse?: () => void;
}

export function VerdictCard({
  result,
  onShare,
  onReportFalse,
}: VerdictCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const verdictColors = getVerdictColors(result.verdict as VerdictType);

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Haptic feedback on verdict reveal
    const hapticStyle =
      result.verdict === "HOAX"
        ? Haptics.NotificationFeedbackType.Error
        : result.verdict === "MENCURIGAKAN"
        ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Success;

    Haptics.notificationAsync(hapticStyle);

    // Pulse animation for high-risk verdicts
    if (result.verdict !== "AMAN") {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.02,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, []);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? Colors.brand.navyLight : Colors.ui.white,
          borderColor: verdictColors.primary,
          transform: [{ scale: scaleAnim }, { scale: pulseAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      {/* Verdict Header */}
      <View
        style={[
          styles.verdictHeader,
          { backgroundColor: verdictColors.bg || verdictColors.primary + "20" },
        ]}
      >
        <Text style={styles.verdictEmoji}>{verdictColors.emoji}</Text>
        <View style={styles.verdictTextContainer}>
          <Text
            style={[styles.verdictLabel, { color: verdictColors.primary }]}
          >
            {verdictColors.label}
          </Text>
          <View style={styles.confidenceRow}>
            <Text style={[styles.confidenceLabel, { color: theme.textMuted }]}>
              AI yakin
            </Text>
            <Text
              style={[styles.confidenceValue, { color: verdictColors.primary }]}
            >
              {result.confidence}%
            </Text>
          </View>
        </View>
        {/* Model badge */}
        <View
          style={[
            styles.modelBadge,
            { backgroundColor: isDark ? Colors.brand.navySurface : Colors.ui.gray100 },
          ]}
        >
          <Text style={[styles.modelText, { color: theme.textMuted }]}>
            🤖 {result.model_used?.includes("gemma") ? "Gemma" : "AI"}
          </Text>
        </View>
      </View>

      {/* Confidence Bar */}
      <View style={[styles.progressBg, { backgroundColor: theme.border }]}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              backgroundColor: verdictColors.primary,
              width: `${result.confidence}%`,
            },
          ]}
        />
      </View>

      {/* Reasons */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
          KENAPA?
        </Text>
        {result.alasan.map((alasan, i) => (
          <View key={i} style={styles.alasanRow}>
            <Text style={[styles.alasanBullet, { color: verdictColors.primary }]}>
              •
            </Text>
            <Text style={[styles.alasanText, { color: theme.text }]}>
              {alasan}
            </Text>
          </View>
        ))}
      </View>

      {/* Debunk Summary */}
      {result.ringkasan_debunk && (
        <View
          style={[
            styles.debunkBox,
            {
              backgroundColor: isDark
                ? Colors.brand.navySurface
                : Colors.ui.gray100,
            },
          ]}
        >
          <Text style={[styles.debunkIcon]}>💡</Text>
          <Text style={[styles.debunkText, { color: theme.text }]}>
            {result.ringkasan_debunk}
          </Text>
        </View>
      )}

      {/* Category & Scan Type */}
      <View style={styles.metaRow}>
        <View
          style={[
            styles.categoryBadge,
            { backgroundColor: verdictColors.primary + "20" },
          ]}
        >
          <Text style={[styles.categoryText, { color: verdictColors.primary }]}>
            {result.kategori.replace(/_/g, " ").toUpperCase()}
          </Text>
        </View>
        {result.scan_type === "image" && (
          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: Colors.ui.accent + "20" },
            ]}
          >
            <Text
              style={[styles.categoryText, { color: Colors.ui.accent }]}
            >
              📷 SCREENSHOT
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        {onShare && (
          <Pressable
            style={[
              styles.actionBtn,
              { backgroundColor: verdictColors.primary },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onShare();
            }}
            accessibilityLabel="Bagikan hasil ke WhatsApp"
          >
            <Text style={styles.actionBtnText}>📤 Bagikan</Text>
          </Pressable>
        )}
        {onReportFalse && (
          <Pressable
            style={[
              styles.actionBtnOutline,
              { borderColor: theme.border },
            ]}
            onPress={onReportFalse}
            accessibilityLabel="Laporkan hasil tidak sesuai"
          >
            <Text style={[styles.actionBtnOutlineText, { color: theme.textMuted }]}>
              ✏️ Koreksi
            </Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

// ============================================================
// Skeleton Loader
// ============================================================
export function VerdictCardSkeleton() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const bg = isDark ? Colors.brand.navySurface : Colors.ui.gray200;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? Colors.brand.navyLight : Colors.ui.white,
          borderColor: isDark ? Colors.brand.navySurface : Colors.ui.gray200,
          opacity: pulseAnim,
        },
      ]}
    >
      <View style={[styles.skeletonBar, { backgroundColor: bg, height: 64 }]} />
      <View
        style={[styles.skeletonBar, { backgroundColor: bg, height: 8, marginTop: 8 }]}
      />
      <View style={{ marginTop: 16 }}>
        <View style={[styles.skeletonBar, { backgroundColor: bg, height: 16 }]} />
        <View
          style={[styles.skeletonBar, { backgroundColor: bg, height: 16, width: "80%", marginTop: 8 }]}
        />
        <View
          style={[
            styles.skeletonBar,
            { backgroundColor: bg, height: 16, width: "60%", marginTop: 8 },
          ]}
        />
      </View>
      <View
        style={[
          styles.skeletonBar,
          { backgroundColor: bg, height: 72, marginTop: 16 },
        ]}
      />
      <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
        <View
          style={[styles.skeletonBar, { backgroundColor: bg, height: 44, flex: 1 }]}
        />
        <View
          style={[styles.skeletonBar, { backgroundColor: bg, height: 44, flex: 1 }]}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 1.5,
    overflow: "hidden",
    marginBottom: 16,
  },
  verdictHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  verdictEmoji: {
    fontSize: 36,
  },
  verdictTextContainer: {
    flex: 1,
  },
  verdictLabel: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 1,
  },
  confidenceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  confidenceLabel: {
    fontSize: 13,
  },
  confidenceValue: {
    fontSize: 14,
    fontWeight: "700",
  },
  modelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modelText: {
    fontSize: 10,
    fontWeight: "600",
  },
  progressBg: {
    height: 4,
    marginHorizontal: 0,
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  section: {
    padding: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  alasanRow: {
    flexDirection: "row",
    gap: 8,
  },
  alasanBullet: {
    fontSize: 16,
    lineHeight: 22,
  },
  alasanText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
  },
  debunkBox: {
    flexDirection: "row",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
  },
  debunkIcon: {
    fontSize: 16,
    marginTop: 1,
  },
  debunkText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexWrap: "wrap",
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    padding: 16,
    paddingTop: 4,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  actionBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  actionBtnOutline: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1.5,
  },
  actionBtnOutlineText: {
    fontSize: 15,
    fontWeight: "600",
  },
  // Skeleton
  skeletonBar: {
    borderRadius: 8,
    width: "100%",
  },
});
