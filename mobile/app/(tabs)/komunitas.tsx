import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
  useColorScheme,
  Modal,
  TextInput,
  ScrollView,
  Alert,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Colors } from "../../constants/Colors";
import { AlertCard, AlertCardSkeleton } from "../../components/AlertCard";
import { getAlerts, submitReport, type Alert as AlertType } from "../../services/api";
import { useGamificationStore } from "../../stores/gamification";

// ============================================================
// Tab 3: Komunitas — Community Alert Network
// ============================================================
export default function KomunitasScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const [alerts, setAlerts] = useState<AlertType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"feed" | "map">("feed");

  const { addPoints } = useGamificationStore();

  const loadAlerts = useCallback(async () => {
    try {
      const data = await getAlerts();
      setAlerts(data);
    } catch (err) {
      console.warn("[Komunitas] Failed to load alerts:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();

    // Poll every 30 seconds for new alerts (simulated realtime)
    const interval = setInterval(loadAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredAlerts = filter
    ? alerts.filter((a) => a.jenis === filter)
    : alerts;

  const FILTER_OPTIONS = [
    { key: null, label: "Semua" },
    { key: "hoax", label: "Hoax" },
    { key: "penipuan", label: "Penipuan" },
    { key: "phishing", label: "Phishing" },
    { key: "pinjol_ilegal", label: "Pinjol" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Stats Bar */}
      <View
        style={[
          styles.statsBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <StatItem
          value={alerts.length.toString()}
          label="Alert Aktif"
          color={Colors.verdict.hoax}
        />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <StatItem
          value={alerts
            .reduce((s, a) => s + a.jumlah_laporan, 0)
            .toLocaleString("id-ID")}
          label="Total Laporan"
          color={Colors.verdict.mencurigakan}
        />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <StatItem
          value={[...new Set(alerts.map((a) => a.kota))].length.toString()}
          label="Kota Terdampak"
          color={Colors.ui.accent}
        />
      </View>

      {/* Sub-tabs */}
      <View style={[styles.subTabs, { backgroundColor: theme.surface }]}>
        <Pressable
          style={[
            styles.subTabItem,
            activeTab === "feed" && { backgroundColor: theme.bg },
          ]}
          onPress={() => setActiveTab("feed")}
        >
          <Text
            style={[
              styles.subTabText,
              { color: activeTab === "feed" ? theme.text : theme.textMuted },
            ]}
          >
            📋 Feed Terbaru
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.subTabItem,
            activeTab === "map" && { backgroundColor: theme.bg },
          ]}
          onPress={() => setActiveTab("map")}
        >
          <Text
            style={[
              styles.subTabText,
              { color: activeTab === "map" ? theme.text : theme.textMuted },
            ]}
          >
            🔥 Hotspots
          </Text>
        </Pressable>
      </View>

      {activeTab === "feed" ? (
        <>
          {/* Filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterContent}
          >
            {FILTER_OPTIONS.map((opt) => (
              <Pressable
                key={opt.key ?? "all"}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor:
                      filter === opt.key
                        ? Colors.ui.accent
                        : theme.surface,
                    borderColor:
                      filter === opt.key
                        ? Colors.ui.accent
                        : theme.border,
                  },
                ]}
                onPress={() => setFilter(opt.key)}
                accessibilityLabel={`Filter: ${opt.label}`}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: filter === opt.key ? "#FFF" : theme.text },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Alert List */}
          {loading ? (
            <View style={styles.listContent}>
              {Array.from({ length: 5 }).map((_, i) => (
                <AlertCardSkeleton key={i} />
              ))}
            </View>
          ) : (
            <FlatList
              data={filteredAlerts}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <AlertCard alert={item} />}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    setRefreshing(true);
                    loadAlerts();
                  }}
                  tintColor={Colors.ui.accent}
                />
              }
              ListEmptyComponent={
                <EmptyAlerts theme={theme} filter={filter} />
              }
            />
          )}
        </>
      ) : (
        <HotspotView alerts={alerts} theme={theme} />
      )}

      {/* FAB — Laporkan */}
      <Pressable
        style={[styles.fab, { backgroundColor: Colors.verdict.mencurigakan }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setShowReport(true);
        }}
        accessibilityLabel="Laporkan penipuan baru"
      >
        <Text style={styles.fabText}>+ Laporkan</Text>
      </Pressable>

      {/* Report Modal */}
      <ReportModal
        visible={showReport}
        onClose={() => setShowReport(false)}
        onSubmit={async (data) => {
          try {
            const result = await submitReport(data);
            setShowReport(false);
            addPoints(result.guard_points);
            Alert.alert(
              "✅ Laporan Terkirim",
              `${result.message}\n\n+${result.guard_points} Guard Points!`,
              [{ text: "Mantap!" }]
            );
            loadAlerts();
          } catch (err: any) {
            Alert.alert("Gagal", err.response?.data?.error || "Coba lagi.");
          }
        }}
        theme={theme}
      />
    </View>
  );
}

// ============================================================
// Sub-components
// ============================================================

function StatItem({
  value,
  label,
  color,
}: {
  value: string;
  label: string;
  color: string;
}) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function EmptyAlerts({
  theme,
  filter,
}: {
  theme: typeof Colors.dark;
  filter: string | null;
}) {
  return (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyEmoji}>🌏</Text>
      <Text style={[styles.emptyTitle, { color: theme.text }]}>
        {filter ? "Tidak ada alert jenis ini" : "Belum ada alert"}
      </Text>
      <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
        {filter
          ? "Coba filter lain atau refresh halaman"
          : "Komunitas aman sekarang! Tetap waspada ya."}
      </Text>
    </View>
  );
}

interface ReportModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: {
    jenis_penipuan: string;
    deskripsi: string;
    kota?: string;
  }) => Promise<void>;
  theme: typeof Colors.dark;
}

const JENIS_OPTIONS = [
  { key: "hoax", label: "📰 Hoax / Berita Bohong" },
  { key: "penipuan", label: "🎭 Penipuan" },
  { key: "phishing", label: "🎣 Phishing" },
  { key: "pinjol_ilegal", label: "💸 Pinjol Ilegal" },
  { key: "investasi_bodong", label: "📈 Investasi Bodong" },
  { key: "other", label: "⚠️ Lainnya" },
];

function ReportModal({ visible, onClose, onSubmit, theme }: ReportModalProps) {
  const [step, setStep] = useState(1);
  const [jenis, setJenis] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [kota, setKota] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setStep(1);
    setJenis("");
    setDeskripsi("");
    setKota("");
    setSubmitting(false);
  }

  async function handleSubmit() {
    if (!jenis || !deskripsi.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({ jenis_penipuan: jenis, deskripsi, kota });
      reset();
    } catch {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => {
        reset();
        onClose();
      }}
    >
      <View style={[styles.modal, { backgroundColor: theme.bg }]}>
        {/* Modal header */}
        <View
          style={[
            styles.modalHeader,
            { borderBottomColor: theme.border },
          ]}
        >
          <Pressable
            onPress={() => {
              reset();
              onClose();
            }}
            accessibilityLabel="Tutup modal"
          >
            <Text style={[styles.modalClose, { color: theme.textMuted }]}>
              Batal
            </Text>
          </Pressable>
          <Text style={[styles.modalTitle, { color: theme.text }]}>
            Laporkan Penipuan
          </Text>
          <Text style={[styles.stepIndicator, { color: Colors.ui.accent }]}>
            {step}/3
          </Text>
        </View>

        <ScrollView style={styles.modalBody}>
          {/* Step 1: Select type */}
          {step === 1 && (
            <View style={styles.stepContainer}>
              <Text style={[styles.stepTitle, { color: theme.text }]}>
                Jenis penipuan apa?
              </Text>
              {JENIS_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.key}
                  style={[
                    styles.jenisOption,
                    {
                      backgroundColor:
                        jenis === opt.key
                          ? Colors.ui.accent + "20"
                          : theme.surface,
                      borderColor:
                        jenis === opt.key
                          ? Colors.ui.accent
                          : theme.border,
                    },
                  ]}
                  onPress={() => {
                    setJenis(opt.key);
                    setStep(2);
                  }}
                  accessibilityLabel={opt.label}
                >
                  <Text style={[styles.jenisText, { color: theme.text }]}>
                    {opt.label}
                  </Text>
                  {jenis === opt.key && (
                    <Text style={{ color: Colors.ui.accent }}>✓</Text>
                  )}
                </Pressable>
              ))}
            </View>
          )}

          {/* Step 2: Description */}
          {step === 2 && (
            <View style={styles.stepContainer}>
              <Text style={[styles.stepTitle, { color: theme.text }]}>
                Ceritain singkat apa yang terjadi
              </Text>
              <TextInput
                value={deskripsi}
                onChangeText={setDeskripsi}
                placeholder="cth: Ada yang kirim WhatsApp nawarin pinjaman 0% tapi minta transfer dulu Rp 89.000..."
                placeholderTextColor={theme.textMuted}
                multiline
                numberOfLines={5}
                style={[
                  styles.descInput,
                  {
                    color: theme.text,
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
                accessibilityLabel="Deskripsi kasus penipuan"
              />
              <Pressable
                style={[
                  styles.nextBtn,
                  {
                    backgroundColor:
                      deskripsi.length > 10
                        ? Colors.ui.accent
                        : theme.border,
                  },
                ]}
                onPress={() => deskripsi.length > 10 && setStep(3)}
                disabled={deskripsi.length <= 10}
                accessibilityLabel="Lanjut ke langkah berikutnya"
              >
                <Text style={styles.nextBtnText}>Lanjut →</Text>
              </Pressable>
            </View>
          )}

          {/* Step 3: Location & Submit */}
          {step === 3 && (
            <View style={styles.stepContainer}>
              <Text style={[styles.stepTitle, { color: theme.text }]}>
                Di kota mana? (opsional)
              </Text>
              <TextInput
                value={kota}
                onChangeText={setKota}
                placeholder="cth: Jakarta, Surabaya, Bandung..."
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.kotaInput,
                  {
                    color: theme.text,
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
                accessibilityLabel="Nama kota"
              />
              <View style={styles.summaryBox}>
                <Text style={[styles.summaryTitle, { color: Colors.ui.accent }]}>
                  📋 Ringkasan Laporan
                </Text>
                <Text style={[styles.summaryItem, { color: theme.textMuted }]}>
                  Jenis: {JENIS_OPTIONS.find((o) => o.key === jenis)?.label}
                </Text>
                <Text
                  style={[styles.summaryItem, { color: theme.textMuted }]}
                  numberOfLines={2}
                >
                  Deskripsi: {deskripsi.slice(0, 80)}...
                </Text>
              </View>
              <Pressable
                style={[
                  styles.submitBtn,
                  { backgroundColor: Colors.verdict.aman },
                ]}
                onPress={handleSubmit}
                disabled={submitting}
                accessibilityLabel="Kirim laporan"
              >
                <Text style={styles.submitBtnText}>
                  {submitting ? "🔄 Mengirim..." : "✅ Kirim Laporan (+50 pts)"}
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ============================================================
// Hotspot View
// ============================================================
function HotspotView({
  alerts,
  theme,
}: {
  alerts: AlertType[];
  theme: typeof Colors.dark;
}) {
  const cityStats = alerts.reduce((acc, alert) => {
    const city = alert.kota || "Unknown";
    acc[city] = (acc[city] || 0) + alert.jumlah_laporan;
    return acc;
  }, {} as Record<string, number>);

  const sortedCities = Object.entries(cityStats).sort((a, b) => b[1] - a[1]);

  return (
    <ScrollView contentContainerStyle={styles.hotspotContent}>
      <Text style={[styles.hotspotTitle, { color: theme.text }]}>
        🔥 Scam Hotspots di Indonesia
      </Text>
      <Text style={[styles.hotspotSub, { color: theme.textMuted }]}>
        Kota dengan aktivitas laporan tertinggi dalam 24 jam terakhir.
      </Text>

      {/* Visual Map Placeholder */}
      <View style={[styles.mapPlaceholder, { backgroundColor: theme.surface }]}>
        <Text style={styles.mapIcon}>🗺️</Text>
        <Text style={[styles.mapText, { color: theme.textMuted }]}>
          Peta interaktif sedang dalam pengembangan...
        </Text>
      </View>

      <View style={styles.cityList}>
        {sortedCities.map(([city, count], i) => (
          <View
            key={city}
            style={[
              styles.cityRow,
              { borderBottomColor: theme.border },
            ]}
          >
            <Text style={[styles.cityRank, { color: theme.textMuted }]}>
              #{i + 1}
            </Text>
            <Text style={[styles.cityName, { color: theme.text }]}>
              {city}
            </Text>
            <View
              style={[
                styles.intensityBar,
                { backgroundColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.intensityFill,
                  {
                    width: `${Math.min((count / (sortedCities[0][1] || 1)) * 100, 100)}%`,
                    backgroundColor: Colors.verdict.hoax,
                  },
                ]}
              />
            </View>
            <Text style={[styles.cityCount, { color: Colors.verdict.hoax }]}>
              {count} pts
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  statsBar: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 20, fontWeight: "900" },
  statLabel: { fontSize: 11, color: "#94A3B8", marginTop: 2 },
  divider: { width: 1, marginVertical: 4 },
  subTabs: {
    flexDirection: "row",
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  subTabItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  subTabText: { fontSize: 13, fontWeight: "700" },
  filterScroll: { maxHeight: 52 },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontWeight: "600" },
  listContent: { padding: 16 },
  hotspotContent: { padding: 16, gap: 12 },
  hotspotTitle: { fontSize: 18, fontWeight: "800" },
  hotspotSub: { fontSize: 13, lineHeight: 18, marginBottom: 8 },
  mapPlaceholder: {
    height: 160,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#94A3B8",
  },
  mapIcon: { fontSize: 40, marginBottom: 8 },
  mapText: { fontSize: 11, fontWeight: "600" },
  cityList: { marginTop: 8 },
  cityRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  cityRank: { fontSize: 12, width: 24 },
  cityName: { fontSize: 15, fontWeight: "700", flex: 1 },
  intensityBar: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  intensityFill: { height: "100%", borderRadius: 3 },
  cityCount: { fontSize: 13, fontWeight: "800", width: 60, textAlign: "right" },
  fab: {
    position: "absolute",
    bottom: 20,
    right: 16,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 30,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  fabText: { color: "#FFF", fontSize: 15, fontWeight: "800" },
  emptyContainer: {
    alignItems: "center",
    paddingTop: 60,
    gap: 12,
  },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  emptySubtitle: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  // Modal
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    paddingTop: 20,
    borderBottomWidth: 1,
  },
  modalClose: { fontSize: 15 },
  modalTitle: { fontSize: 17, fontWeight: "700" },
  stepIndicator: { fontSize: 14, fontWeight: "700" },
  modalBody: { flex: 1 },
  stepContainer: { padding: 20, gap: 14 },
  stepTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  jenisOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  jenisText: { fontSize: 15, fontWeight: "500" },
  descInput: {
    padding: 14,
    fontSize: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    minHeight: 120,
    textAlignVertical: "top",
  },
  nextBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  nextBtnText: { color: "#FFF", fontSize: 16, fontWeight: "700" },
  kotaInput: {
    padding: 14,
    fontSize: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    minHeight: 48,
  },
  summaryBox: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: "rgba(99,102,241,0.1)",
    gap: 6,
  },
  summaryTitle: { fontSize: 13, fontWeight: "700" },
  summaryItem: { fontSize: 13 },
  submitBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  submitBtnText: { color: "#FFF", fontSize: 16, fontWeight: "800" },
});
