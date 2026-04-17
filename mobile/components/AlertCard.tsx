import React from "react";
import { View, Text, StyleSheet, Pressable, useColorScheme } from "react-native";
import { Colors } from "../constants/Colors";
import type { Alert } from "../services/api";

interface AlertCardProps {
  alert: Alert;
  onPress?: () => void;
}

const JENIS_CONFIG: Record<
  string,
  { emoji: string; color: string; label: string }
> = {
  hoax: {
    emoji: "📰",
    color: Colors.verdict.hoax,
    label: "Hoax Viral",
  },
  penipuan: {
    emoji: "🎭",
    color: Colors.verdict.mencurigakan,
    label: "Penipuan",
  },
  phishing: {
    emoji: "🎣",
    color: Colors.verdict.hoax,
    label: "Phishing",
  },
  pinjol_ilegal: {
    emoji: "💸",
    color: Colors.verdict.hoax,
    label: "Pinjol Ilegal",
  },
  investasi_bodong: {
    emoji: "📈",
    color: Colors.verdict.mencurigakan,
    label: "Investasi Bodong",
  },
  other: {
    emoji: "⚠️",
    color: Colors.verdict.mencurigakan,
    label: "Penipuan Lain",
  },
};

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}j lalu`;
  return `${Math.floor(hours / 24)}h lalu`;
}

export function AlertCard({ alert, onPress }: AlertCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const config = JENIS_CONFIG[alert.jenis] || JENIS_CONFIG.other;

  return (
    <Pressable
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}
      onPress={onPress}
      accessibilityLabel={`Alert: ${config.label} di ${alert.kota}`}
    >
      {/* Left accent bar */}
      <View
        style={[styles.accentBar, { backgroundColor: config.color }]}
      />

      <View style={styles.content}>
        {/* Header row */}
        <View style={styles.headerRow}>
          <View
            style={[
              styles.typeChip,
              { backgroundColor: config.color + "20" },
            ]}
          >
            <Text style={styles.typeEmoji}>{config.emoji}</Text>
            <Text style={[styles.typeLabel, { color: config.color }]}>
              {config.label}
            </Text>
          </View>
          <Text style={[styles.timeText, { color: theme.textMuted }]}>
            {formatTimeAgo(alert.created_at)}
          </Text>
        </View>

        {/* Description */}
        <Text
          style={[styles.ringkasan, { color: theme.text }]}
          numberOfLines={2}
        >
          {alert.ringkasan}
        </Text>

        {/* Footer meta */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={[styles.metaIcon]}>📍</Text>
            <Text style={[styles.metaText, { color: theme.textMuted }]}>
              {alert.kota}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaIcon}>👥</Text>
            <Text style={[styles.metaText, { color: theme.textMuted }]}>
              {alert.jumlah_laporan.toLocaleString("id-ID")} laporan
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

// Skeleton for loading state
export function AlertCardSkeleton() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const bg = isDark ? Colors.brand.navySurface : Colors.ui.gray200;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? Colors.dark.surface : Colors.light.surface,
          borderColor: isDark ? Colors.dark.border : Colors.light.border,
        },
      ]}
    >
      <View style={[styles.accentBar, { backgroundColor: bg }]} />
      <View style={[styles.content, { gap: 10 }]}>
        <View style={[{ height: 24, width: 120, borderRadius: 8, backgroundColor: bg }]} />
        <View style={[{ height: 16, width: "100%", borderRadius: 6, backgroundColor: bg }]} />
        <View style={[{ height: 16, width: "70%", borderRadius: 6, backgroundColor: bg }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 10,
    minHeight: 44,
  },
  accentBar: {
    width: 4,
  },
  content: {
    flex: 1,
    padding: 14,
    gap: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  typeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  typeEmoji: {
    fontSize: 13,
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: "700",
  },
  timeText: {
    fontSize: 12,
  },
  ringkasan: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
  metaRow: {
    flexDirection: "row",
    gap: 16,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaIcon: {
    fontSize: 13,
  },
  metaText: {
    fontSize: 12,
  },
});
