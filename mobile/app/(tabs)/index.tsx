import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  useColorScheme,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { Colors } from "../../constants/Colors";
import { VerdictCard, VerdictCardSkeleton } from "../../components/VerdictCard";
import { DebunkCard } from "../../components/DebunkCard";
import { useScanStore } from "../../stores/scan";
import { useGamificationStore } from "../../stores/gamification";
import { scanText, scanImage } from "../../services/api";
import { captureAndShare, shareToWhatsApp } from "../../services/share";

// ============================================================
// Tab 1: Periksa — Main Scan Screen
// ============================================================
export default function PeriksaScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const [inputText, setInputText] = useState("");
  const debunkRef = useRef<View>(null);

  const {
    isScanning,
    currentScan,
    scanError,
    pendingSharedText,
    startScan,
    setScanResult,
    setScanError,
    resetScan,
    setPendingSharedText,
  } = useScanStore();

  const { addPoints, incrementScanCount } = useGamificationStore();

  // Handle Incoming Deep Links / Share Intents
  useEffect(() => {
    async function handleIncomingURL(url: string | null) {
      if (!url) return;
      const { queryParams } = Linking.parse(url);
      if (queryParams?.text) {
        setInputText(decodeURIComponent(queryParams.text as string));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }

    // Check initial URL
    Linking.getInitialURL().then(handleIncomingURL);

    // Listen for new ones
    const subscription = Linking.addEventListener("url", ({ url }) => {
      handleIncomingURL(url);
    });

    return () => subscription.remove();
  }, []);

  // Handle Android Share Sheet — load pending shared text
  useEffect(() => {
    if (pendingSharedText) {
      setInputText(pendingSharedText);
      setPendingSharedText(null);
    }
  }, [pendingSharedText]);

  // ============================================================
  // Scan handlers
  // ============================================================
  async function handleScanText() {
    if (!inputText.trim() || isScanning) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    startScan();

    try {
      const result = await scanText(inputText.trim());
      setScanResult(result);
      incrementScanCount();

      // Award points based on verdict type
      const pts =
        result.verdict === "HOAX" || result.verdict === "MENCURIGAKAN"
          ? 10
          : 5;
      addPoints(pts);
    } catch (error: any) {
      setScanError(
        error.response?.data?.error ||
          "Gagal terhubung ke server. Periksa koneksi internet kamu."
      );
    }
  }

  async function handleScanImage() {
    if (isScanning) return;

    const { status } =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Izin Dibutuhkan",
        "GuardGuard perlu akses galeri untuk menganalisis screenshot."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.9,
    });

    if (result.canceled || !result.assets[0]) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    startScan();

    try {
      const scanResult = await scanImage(result.assets[0].uri);
      setScanResult(scanResult);
      incrementScanCount();
      addPoints(15); // Bonus for image scan
    } catch (error: any) {
      setScanError(
        error.response?.data?.error ||
          "Gagal menganalisis gambar. Pastikan screenshot jelas."
      );
    }
  }

  async function handleShare() {
    if (!debunkRef.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const uri = await captureAndShare(debunkRef);
    if (uri) {
      await shareToWhatsApp(uri);
    }
  }

  // ============================================================
  // Render
  // ============================================================
  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={styles.hero}>
          <Text style={[styles.heroTitle, { color: theme.text }]}>
            Ada pesan atau link yang mencurigakan? 🤔
          </Text>
          <Text style={[styles.heroSubtitle, { color: theme.textMuted }]}>
            Paste di sini atau upload screenshot. AI akan cek dalam hitungan
            detik.
          </Text>
        </View>

        {/* Input Area */}
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Paste teks mencurigakan di sini... (pesan WA, SMS, email, dll)"
            placeholderTextColor={theme.textMuted}
            multiline
            numberOfLines={5}
            style={[styles.textInput, { color: theme.text }]}
            editable={!isScanning}
            accessibilityLabel="Area input teks untuk dianalisis"
          />
          <View style={styles.inputFooter}>
            <Text style={[styles.charCount, { color: theme.textMuted }]}>
              {inputText.length} karakter
            </Text>
            {inputText.length > 0 && (
              <Pressable
                onPress={() => {
                  setInputText("");
                  resetScan();
                }}
                accessibilityLabel="Hapus teks"
              >
                <Text
                  style={[styles.clearBtn, { color: Colors.ui.accent }]}
                >
                  Hapus
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <Pressable
            style={[
              styles.primaryBtn,
              {
                backgroundColor:
                  inputText.trim().length > 0 && !isScanning
                    ? Colors.ui.accent
                    : theme.border,
              },
            ]}
            onPress={handleScanText}
            disabled={inputText.trim().length === 0 || isScanning}
            accessibilityLabel="Periksa teks sekarang"
          >
            <Text style={styles.primaryBtnText}>
              {isScanning ? "🔄 Menganalisis..." : "🔍 Periksa Sekarang"}
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
            onPress={handleScanImage}
            disabled={isScanning}
            accessibilityLabel="Upload screenshot untuk dianalisis"
          >
            <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
              📷 Upload Screenshot
            </Text>
          </Pressable>
        </View>

        {/* Error state */}
        {scanError && (
          <View
            style={[
              styles.errorBox,
              { backgroundColor: Colors.verdict.hoaxBg },
            ]}
          >
            <Text
              style={[styles.errorText, { color: Colors.verdict.hoaxLight }]}
            >
              ⚠️ {scanError}
            </Text>
          </View>
        )}

        {/* Skeleton loader */}
        {isScanning && <VerdictCardSkeleton />}

        {/* Result */}
        {currentScan && !isScanning && (
          <>
            <VerdictCard
              result={currentScan}
              onShare={handleShare}
              onReportFalse={() =>
                Alert.alert(
                  "Koreksi Hasil",
                  "Terima kasih! Laporan kamu membantu meningkatkan akurasi GuardGuard.",
                  [{ text: "OK" }]
                )
              }
            />
            {/* Hidden debunk card for capture */}
            <View style={styles.hiddenCapture}>
              <DebunkCard ref={debunkRef} result={currentScan} />
            </View>
          </>
        )}

        {/* Tips when idle */}
        {!currentScan && !isScanning && !scanError && (
          <View style={styles.tipsContainer}>
            <Text style={[styles.tipsTitle, { color: theme.textMuted }]}>
              💡 TIPS CEPAT
            </Text>
            {TIPS.map((tip, i) => (
              <View
                key={i}
                style={[
                  styles.tipCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text style={styles.tipEmoji}>{tip.emoji}</Text>
                <Text style={[styles.tipText, { color: theme.text }]}>
                  {tip.text}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const TIPS = [
  {
    emoji: "📱",
    text: "Di Android? Share pesan langsung dari WhatsApp ke GuardGuard.",
  },
  {
    emoji: "🔗",
    text: "Ada link mencurigakan? Paste di tab Scanner untuk cek pinjol.",
  },
  { emoji: "📸", text: "Screenshot chat penipuan? Upload di sini untuk dianalisis AI." },
  { emoji: "👥", text: "Temukan penipuan baru? Laporkan ke tab Komunitas." },
];

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  hero: {
    alignItems: "center",
    paddingVertical: 8,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 28,
  },
  heroSubtitle: {
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  inputContainer: {
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  textInput: {
    padding: 16,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 120,
    textAlignVertical: "top",
  },
  inputFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  charCount: { fontSize: 12 },
  clearBtn: { fontSize: 13, fontWeight: "600" },
  actionRow: { gap: 10 },
  primaryBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  secondaryBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1.5,
    minHeight: 48,
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: "600",
  },
  errorBox: {
    padding: 14,
    borderRadius: 12,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
  },
  hiddenCapture: {
    position: "absolute",
    left: -9999,
    opacity: 0,
  },
  tipsContainer: { gap: 8 },
  tipsTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  tipCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  tipEmoji: { fontSize: 20 },
  tipText: { flex: 1, fontSize: 13, lineHeight: 18 },
});
