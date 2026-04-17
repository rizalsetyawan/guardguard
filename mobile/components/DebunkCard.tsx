import React, { forwardRef } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors, getVerdictColors, type VerdictType } from "../constants/Colors";
import type { ScanResult } from "../services/api";

interface DebunkCardProps {
  result: ScanResult;
}

// ============================================================
// DebunkCard — Shareable PNG card
// Captured via react-native-view-shot and shared to WhatsApp
// Uses forwardRef so parent can call captureRef() on it
// ============================================================
export const DebunkCard = forwardRef<View, DebunkCardProps>(
  ({ result }, ref) => {
    const verdictColors = getVerdictColors(result.verdict as VerdictType);

    return (
      <View
        ref={ref}
        style={[
          styles.card,
          { backgroundColor: Colors.brand.navy },
        ]}
        collapsable={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logoText}>🛡️ GuardGuard</Text>
          <Text style={styles.tagline}>Pelindung Digital Indonesia</Text>
        </View>

        {/* Verdict Banner */}
        <View
          style={[
            styles.verdictBanner,
            { backgroundColor: verdictColors.primary },
          ]}
        >
          <Text style={styles.verdictEmoji}>{verdictColors.emoji}</Text>
          <Text style={styles.verdictText}>{verdictColors.label}</Text>
          <Text style={styles.confidenceText}>
            {result.confidence}% yakin
          </Text>
        </View>

        {/* Reasons */}
        <View style={styles.body}>
          <Text style={styles.bodyTitle}>KENAPA MENCURIGAKAN?</Text>
          {result.alasan.slice(0, 3).map((alasan, i) => (
            <View key={i} style={styles.alasanRow}>
              <Text style={[styles.bullet, { color: verdictColors.primary }]}>
                ▸
              </Text>
              <Text style={styles.alasanText}>{alasan}</Text>
            </View>
          ))}
        </View>

        {/* Debunk */}
        <View
          style={[
            styles.debunkBox,
            { borderLeftColor: verdictColors.primary },
          ]}
        >
          <Text style={styles.debunkLabel}>💡 INFO</Text>
          <Text style={styles.debunkText}>{result.ringkasan_debunk}</Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Cek konten mencurigakan di GuardGuard
          </Text>
          <Text style={styles.footerUrl}>guardguard.id</Text>
        </View>
      </View>
    );
  }
);

DebunkCard.displayName = "DebunkCard";

const styles = StyleSheet.create({
  card: {
    width: 360,
    borderRadius: 20,
    overflow: "hidden",
  },
  header: {
    padding: 16,
    paddingBottom: 12,
    alignItems: "center",
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  tagline: {
    color: Colors.ui.gray400,
    fontSize: 12,
    marginTop: 2,
  },
  verdictBanner: {
    paddingVertical: 20,
    alignItems: "center",
  },
  verdictEmoji: {
    fontSize: 40,
    marginBottom: 4,
  },
  verdictText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 2,
  },
  confidenceText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    marginTop: 4,
  },
  body: {
    padding: 16,
    gap: 8,
  },
  bodyTitle: {
    color: Colors.ui.gray400,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  alasanRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
  },
  bullet: {
    fontSize: 14,
    marginTop: 2,
  },
  alasanText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
    lineHeight: 20,
  },
  debunkBox: {
    marginHorizontal: 16,
    marginBottom: 16,
    paddingLeft: 12,
    borderLeftWidth: 3,
    gap: 4,
  },
  debunkLabel: {
    color: Colors.ui.gray400,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  debunkText: {
    color: Colors.ui.gray200,
    fontSize: 12,
    lineHeight: 18,
  },
  footer: {
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 12,
    alignItems: "center",
  },
  footerText: {
    color: Colors.ui.gray400,
    fontSize: 11,
  },
  footerUrl: {
    color: Colors.ui.accentLight,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
});
