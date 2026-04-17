import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  useColorScheme,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Colors } from "../../constants/Colors";
import { checkPinjol, type PinjolCheckResult } from "../../services/api";

// ============================================================
// Tab 2: Scanner — Pinjol & Link Scanner
// ============================================================
export default function ScannerScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const [input, setInput] = useState("");
  const [inputType, setInputType] = useState<"entity" | "url">("entity");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<PinjolCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCheck() {
    if (!input.trim() || checking) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setChecking(true);
    setResult(null);
    setError(null);

    // Auto-detect URL
    const isUrl =
      input.startsWith("http") ||
      input.startsWith("www.") ||
      input.includes(".com") ||
      input.includes(".id") ||
      input.includes(".net");

    const type = isUrl ? "url" : inputType;

    try {
      const data = await checkPinjol(input.trim(), type);
      setResult(data);
    } catch (err: any) {
      setError(
        err.response?.data?.error || "Gagal memeriksa. Coba lagi."
      );
    } finally {
      setChecking(false);
    }
  }

  const verdictColor =
    result?.verdict_color === "green"
      ? Colors.verdict.aman
      : result?.verdict_color === "red"
      ? Colors.verdict.hoax
      : Colors.verdict.mencurigakan;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          Cek Pinjol & Link
        </Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Ketik nama pinjol atau paste URL yang mau dicek
        </Text>
      </View>

      {/* Type Toggle */}
      <View
        style={[
          styles.typeToggle,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {(["entity", "url"] as const).map((type) => (
          <Pressable
            key={type}
            style={[
              styles.typeBtn,
              inputType === type && { backgroundColor: Colors.ui.accent },
            ]}
            onPress={() => setInputType(type)}
            accessibilityLabel={
              type === "entity" ? "Cek nama perusahaan" : "Cek URL/link"
            }
          >
            <Text
              style={[
                styles.typeBtnText,
                {
                  color:
                    inputType === type ? "#FFF" : theme.textMuted,
                },
              ]}
            >
              {type === "entity" ? "🏢 Nama Pinjol" : "🔗 URL / Link"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Input */}
      <View
        style={[
          styles.inputBox,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={
            inputType === "entity"
              ? "cth: KreditCepat, GoCash, PinjamanKita..."
              : "cth: https://pinjaman-cepat.com"
          }
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { color: theme.text }]}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType={inputType === "url" ? "url" : "default"}
          returnKeyType="search"
          onSubmitEditing={handleCheck}
          accessibilityLabel="Input nama pinjol atau URL"
        />
      </View>

      {/* Check Button */}
      <Pressable
        style={[
          styles.checkBtn,
          {
            backgroundColor:
              input.trim().length > 1 && !checking
                ? Colors.ui.accent
                : theme.border,
          },
        ]}
        onPress={handleCheck}
        disabled={input.trim().length < 2 || checking}
        accessibilityLabel="Cek pinjol atau URL"
      >
        <Text style={styles.checkBtnText}>
          {checking ? "🔄 Memeriksa..." : "🔍 Cek Sekarang"}
        </Text>
      </Pressable>

      {/* Error */}
      {error && (
        <View
          style={[styles.errorBox, { backgroundColor: Colors.verdict.hoaxBg }]}
        >
          <Text style={{ color: Colors.verdict.hoaxLight, fontSize: 14 }}>
            ⚠️ {error}
          </Text>
        </View>
      )}

      {/* Results */}
      {result && (
        <View style={styles.resultsContainer}>
          {/* Main verdict */}
          <View
            style={[
              styles.mainVerdict,
              {
                backgroundColor: verdictColor + "15",
                borderColor: verdictColor,
              },
            ]}
          >
            <Text style={[styles.verdictEmoji]}>
              {result.verdict === "TERDAFTAR"
                ? "✅"
                : result.verdict === "DIBLOKIR"
                ? "⛔"
                : "❌"}
            </Text>
            <View style={styles.verdictInfo}>
              <Text style={[styles.verdictLabel, { color: verdictColor }]}>
                {result.verdict.replace(/_/g, " ")}
              </Text>
              <Text style={[styles.verdictSub, { color: theme.textMuted }]}>
                {result.verdict_label}
              </Text>
            </View>
          </View>

          {/* Source cards */}
          <Text style={[styles.sourcesTitle, { color: theme.textMuted }]}>
            HASIL CEK PER SUMBER
          </Text>

          {/* OJK Result */}
          <SourceCard
            icon="🏛️"
            title="OJK Whitelist"
            value={result.ojk.terdaftar ? "TERDAFTAR" : "TIDAK TERDAFTAR"}
            detail={
              result.ojk.terdaftar
                ? `${result.ojk.nama_resmi} — ${result.ojk.status}`
                : "Tidak ada dalam daftar resmi OJK"
            }
            ok={result.ojk.terdaftar}
            theme={theme}
          />

          {/* Kominfo Result */}
          {result.input_type === "url" && (
            <SourceCard
              icon="🇮🇩"
              title="Kominfo Blocklist"
              value={result.kominfo.blocked ? "DIBLOKIR" : "TIDAK DIBLOKIR"}
              detail={
                result.kominfo.blocked
                  ? result.kominfo.reason || "Domain ini diblokir Kominfo"
                  : "Domain tidak ada di blocklist Kominfo"
              }
              ok={!result.kominfo.blocked}
              theme={theme}
            />
          )}

          {/* AI Analysis */}
          <SourceCard
            icon="🤖"
            title="Analisis AI"
            value={
              result.ai_analysis.suspicious
                ? `MENCURIGAKAN (${result.ai_analysis.confidence}%)`
                : "TAMPAK NORMAL"
            }
            detail={result.ai_analysis.reason}
            ok={!result.ai_analysis.suspicious}
            theme={theme}
          />
        </View>
      )}

      {/* Info section */}
      <View
        style={[
          styles.infoBox,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Text style={[styles.infoTitle, { color: theme.text }]}>
          ℹ️ Cara Kerja Scanner
        </Text>
        <Text style={[styles.infoText, { color: theme.textMuted }]}>
          GuardGuard cek 3 database sekaligus:{"\n"}
          {"1."} Daftar resmi OJK (pinjol berizin){"\n"}
          {"2."} Blocklist Kominfo (domain berbahaya){"\n"}
          {"3."} AI analisis pola phishing & penipuan
        </Text>
      </View>
    </ScrollView>
  );
}

interface SourceCardProps {
  icon: string;
  title: string;
  value: string;
  detail: string;
  ok: boolean;
  theme: typeof Colors.dark;
}

function SourceCard({ icon, title, value, detail, ok, theme }: SourceCardProps) {
  const color = ok ? Colors.verdict.aman : Colors.verdict.hoax;
  return (
    <View
      style={[
        styles.sourceCard,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          borderLeftColor: color,
        },
      ]}
    >
      <View style={styles.sourceHeader}>
        <Text style={styles.sourceIcon}>{icon}</Text>
        <Text style={[styles.sourceTitle, { color: theme.textMuted }]}>
          {title}
        </Text>
        <View
          style={[styles.sourceChip, { backgroundColor: color + "20" }]}
        >
          <Text style={[styles.sourceChipText, { color }]}>{value}</Text>
        </View>
      </View>
      <Text style={[styles.sourceDetail, { color: theme.textMuted }]}>
        {detail}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  header: { gap: 6 },
  title: { fontSize: 22, fontWeight: "800" },
  subtitle: { fontSize: 14, lineHeight: 20 },
  typeToggle: {
    flexDirection: "row",
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  typeBtnText: { fontSize: 13, fontWeight: "600" },
  inputBox: {
    borderRadius: 14,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  input: {
    padding: 14,
    fontSize: 15,
    minHeight: 48,
  },
  checkBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  checkBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  errorBox: {
    padding: 14,
    borderRadius: 12,
  },
  resultsContainer: { gap: 10 },
  mainVerdict: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
  },
  verdictEmoji: { fontSize: 40 },
  verdictInfo: { flex: 1 },
  verdictLabel: { fontSize: 20, fontWeight: "900", letterSpacing: 1 },
  verdictSub: { fontSize: 13, marginTop: 2 },
  sourcesTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginTop: 4,
    marginBottom: 2,
  },
  sourceCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 14,
    gap: 8,
  },
  sourceHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  sourceIcon: { fontSize: 18 },
  sourceTitle: { fontSize: 13, fontWeight: "600", flex: 1 },
  sourceChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  sourceChipText: { fontSize: 11, fontWeight: "700" },
  sourceDetail: { fontSize: 13, lineHeight: 18 },
  infoBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  infoTitle: { fontSize: 14, fontWeight: "700" },
  infoText: { fontSize: 13, lineHeight: 20 },
});
