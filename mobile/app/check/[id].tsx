import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  useColorScheme,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { Colors } from "../../constants/Colors";
import { VerdictCard } from "../../components/VerdictCard";
import { DebunkCard } from "../../components/DebunkCard";
import { useScanStore } from "../../stores/scan";
import { captureAndShare, shareToWhatsApp } from "../../services/share";
import type { ScanResult } from "../../services/api";
import { api } from "../../services/api";

// ============================================================
// Check Detail Page — /check/[id]
// ============================================================
export default function CheckDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const debunkRef = useRef<View>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(true);
  const { currentScan, recentScans } = useScanStore();

  useEffect(() => {
    // Try to find in in-memory store first
    if (currentScan?.id === id) {
      setResult(currentScan);
      setLoading(false);
      return;
    }

    const cached = recentScans.find((s) => s.id === id);
    if (cached) {
      setResult(cached);
      setLoading(false);
      return;
    }

    // Fetch from API
    api
      .get<ScanResult>(`/scan/${id}`)
      .then(({ data }) => setResult(data))
      .catch(() => setResult(null))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleShare() {
    if (!debunkRef.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const uri = await captureAndShare(debunkRef);
    if (uri) {
      await shareToWhatsApp(uri);
    }
  }

  if (loading) {
    return (
      <View style={[styles.centerState, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={Colors.ui.accent} size="large" />
        <Text style={[styles.loadingText, { color: theme.textMuted }]}>
          Memuat hasil...
        </Text>
      </View>
    );
  }

  if (!result) {
    return (
      <View style={[styles.centerState, { backgroundColor: theme.bg }]}>
        <Text style={styles.notFoundEmoji}>🔍</Text>
        <Text style={[styles.notFoundTitle, { color: theme.text }]}>
          Hasil tidak ditemukan
        </Text>
        <Pressable
          style={[styles.backBtn, { backgroundColor: Colors.ui.accent }]}
          onPress={() => router.back()}
          accessibilityLabel="Kembali ke halaman utama"
        >
          <Text style={styles.backBtnText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <VerdictCard result={result} onShare={handleShare} />

      {/* Extracted text (if image scan) */}
      {result.extracted_text && (
        <View
          style={[
            styles.extractedBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.extractedLabel, { color: theme.textMuted }]}>
            📷 TEKS YANG DIEKSTRAK DARI SCREENSHOT
          </Text>
          <Text style={[styles.extractedText, { color: theme.text }]}>
            {result.extracted_text}
          </Text>
        </View>
      )}

      {/* Scan Metadata */}
      <View
        style={[
          styles.metaBox,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.metaTitle, { color: theme.textMuted }]}>
          INFO ANALISIS
        </Text>
        <MetaRow
          label="Model AI"
          value={result.model_used || "N/A"}
          theme={theme}
        />
        <MetaRow
          label="Jenis Scan"
          value={result.scan_type === "image" ? "Screenshot" : "Teks"}
          theme={theme}
        />
        <MetaRow
          label="Hoax Mirip"
          value={`${result.similar_hoaxes_found} ditemukan`}
          theme={theme}
        />
        <MetaRow
          label="Durasi"
          value={
            result.duration_ms
              ? `${(result.duration_ms / 1000).toFixed(1)}s`
              : "N/A"
          }
          theme={theme}
        />
      </View>

      {/* Hidden debunk card for capture */}
      <View style={styles.hiddenCapture}>
        <DebunkCard ref={debunkRef} result={result} />
      </View>

      {/* Action: New Scan */}
      <Pressable
        style={[styles.newScanBtn, { backgroundColor: Colors.ui.accent }]}
        onPress={() => router.push("/")}
        accessibilityLabel="Periksa konten baru"
      >
        <Text style={styles.newScanBtnText}>🔍 Periksa Konten Baru</Text>
      </Pressable>
    </ScrollView>
  );
}

function MetaRow({
  label,
  value,
  theme,
}: {
  label: string;
  value: string;
  theme: typeof Colors.dark;
}) {
  return (
    <View style={styles.metaRow}>
      <Text style={[styles.metaLabel, { color: theme.textMuted }]}>
        {label}
      </Text>
      <Text style={[styles.metaValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
  },
  loadingText: { fontSize: 14 },
  notFoundEmoji: { fontSize: 56 },
  notFoundTitle: { fontSize: 18, fontWeight: "700" },
  backBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  backBtnText: { color: "#FFF", fontSize: 15, fontWeight: "700" },
  extractedBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  extractedLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 1.5 },
  extractedText: { fontSize: 13, lineHeight: 20 },
  metaBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  metaTitle: { fontSize: 10, fontWeight: "700", letterSpacing: 1.5 },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaLabel: { fontSize: 13 },
  metaValue: { fontSize: 13, fontWeight: "600" },
  hiddenCapture: {
    position: "absolute",
    left: -9999,
    opacity: 0,
  },
  newScanBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  newScanBtnText: { color: "#FFF", fontSize: 16, fontWeight: "800" },
});
