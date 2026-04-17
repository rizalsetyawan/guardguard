import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  useColorScheme,
  ScrollView,
  Pressable,
} from "react-native";
import { Colors } from "../../constants/Colors";
import { LessonCard } from "../../components/LessonCard";
import { useGamificationStore, LESSONS, type Badge } from "../../stores/gamification";

// ============================================================
// Tab 4: Belajar — Gamified Digital Literacy
// ============================================================
export default function BelajarScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const [activeView, setActiveView] = useState<"lessons" | "badges" | "leaderboard">(
    "lessons"
  );

  const { guard_points, badges, completed_lessons, streak_days, completeLesson } =
    useGamificationStore();

  const completedCount = completed_lessons.length;
  const totalLessons = LESSONS.length;
  const earnedBadges = badges.filter((b) => b.earned);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Profile & Points Header */}
      <View
        style={[
          styles.profileHeader,
          {
            backgroundColor: Colors.brand.navyLight,
          },
        ]}
      >
        <View style={styles.profileRow}>
          <View>
            <Text style={styles.pointsLabel}>Guard Points</Text>
            <Text style={styles.pointsValue}>
              {guard_points.toLocaleString("id-ID")}
            </Text>
          </View>
          <View style={styles.profileRight}>
            <View style={styles.streakBadge}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakText}>{streak_days}d streak</Text>
            </View>
            <View style={styles.progressCircle}>
              <Text style={styles.progressText}>
                {completedCount}/{totalLessons}
              </Text>
              <Text style={styles.progressLabel}>lessons</Text>
            </View>
          </View>
        </View>

        {/* Progress bar */}
        <View style={styles.progressBarBg}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${(completedCount / totalLessons) * 100}%`,
                backgroundColor: Colors.verdict.aman,
              },
            ]}
          />
        </View>
        <Text style={styles.progressBarLabel}>
          {completedCount === 0
            ? "Mulai belajar untuk jadi Penjaga Digital!"
            : completedCount === totalLessons
            ? "🎉 Semua pelajaran selesai! Kamu jagoan!"
            : `${totalLessons - completedCount} pelajaran lagi untuk jadi ahli`}
        </Text>
      </View>

      {/* View toggle */}
      <View
        style={[
          styles.tabBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        {(["lessons", "badges", "leaderboard"] as const).map((view) => (
          <Pressable
            key={view}
            style={[
              styles.tabItem,
              activeView === view && {
                borderBottomColor: Colors.ui.accent,
                borderBottomWidth: 2,
              },
            ]}
            onPress={() => setActiveView(view)}
            accessibilityLabel={
              view === "lessons"
                ? "Tab pelajaran"
                : view === "badges"
                ? "Tab lencana"
                : "Tab leaderboard"
            }
          >
            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeView === view
                      ? Colors.ui.accent
                      : theme.textMuted,
                },
              ]}
            >
              {view === "lessons"
                ? "📖 Pelajaran"
                : view === "badges"
                ? `🏅 Lencana (${earnedBadges.length})`
                : "🏆 Ranking"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Content */}
      {activeView === "lessons" && (
        <FlatList
          data={LESSONS.map((l) => ({
            ...l,
            completed: completed_lessons.includes(l.id),
          }))}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <LessonCard lesson={item} onComplete={completeLesson} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={null}
        />
      )}

      {activeView === "badges" && (
        <ScrollView contentContainerStyle={styles.badgesGrid}>
          {badges.map((badge) => (
            <BadgeCard key={badge.id} badge={badge} theme={theme} />
          ))}
        </ScrollView>
      )}

      {activeView === "leaderboard" && (
        <LeaderboardView theme={theme} />
      )}
    </View>
  );
}

// ============================================================
// Badge Card
// ============================================================
function BadgeCard({
  badge,
  theme,
}: {
  badge: Badge;
  theme: typeof Colors.dark;
}) {
  return (
    <View
      style={[
        styles.badgeCard,
        {
          backgroundColor: badge.earned ? theme.surface : theme.surfaceAlt,
          borderColor: badge.earned ? Colors.ui.accent : theme.border,
          opacity: badge.earned ? 1 : 0.5,
        },
      ]}
    >
      <Text style={styles.badgeEmoji}>{badge.emoji}</Text>
      <Text style={[styles.badgeName, { color: theme.text }]}>
        {badge.nama}
      </Text>
      <Text style={[styles.badgeDesc, { color: theme.textMuted }]}>
        {badge.deskripsi}
      </Text>
      {badge.earned && (
        <View style={styles.earnedTag}>
          <Text style={styles.earnedText}>✅ Terdapat</Text>
        </View>
      )}
      {!badge.earned && (
        <View style={styles.lockedTag}>
          <Text style={styles.lockedText}>🔒 Terkunci</Text>
        </View>
      )}
    </View>
  );
}

// ============================================================
// Leaderboard View (mock data — would be Supabase query)
// ============================================================
const MOCK_LEADERBOARD = [
  { rank: 1, username: "GuardHero_Jkt", kota: "Jakarta", pts: 2840 },
  { rank: 2, username: "AntiHoax_Sby", kota: "Surabaya", pts: 2310 },
  { rank: 3, username: "DetektifBdg", kota: "Bandung", pts: 1950 },
  { rank: 4, username: "PenjagaDgtal", kota: "Medan", pts: 1720 },
  { rank: 5, username: "FactCheckID", kota: "Makassar", pts: 1480 },
];

function LeaderboardView({ theme }: { theme: typeof Colors.dark }) {
  return (
    <ScrollView contentContainerStyle={styles.leaderboardContent}>
      <Text style={[styles.leaderboardTitle, { color: theme.textMuted }]}>
        🏆 TOP PENJAGA DIGITAL BULAN INI
      </Text>
      {MOCK_LEADERBOARD.map((user) => (
        <View
          key={user.rank}
          style={[
            styles.leaderRow,
            {
              backgroundColor:
                user.rank === 1
                  ? Colors.ui.accent + "15"
                  : theme.surface,
              borderColor:
                user.rank === 1 ? Colors.ui.accent : theme.border,
            },
          ]}
        >
          <Text style={styles.rankText}>
            {user.rank === 1
              ? "🥇"
              : user.rank === 2
              ? "🥈"
              : user.rank === 3
              ? "🥉"
              : `#${user.rank}`}
          </Text>
          <View style={styles.leaderInfo}>
            <Text style={[styles.leaderName, { color: theme.text }]}>
              {user.username}
            </Text>
            <Text style={[styles.leaderCity, { color: theme.textMuted }]}>
              📍 {user.kota}
            </Text>
          </View>
          <Text style={[styles.leaderPts, { color: Colors.ui.accent }]}>
            {user.pts.toLocaleString("id-ID")} pts
          </Text>
        </View>
      ))}
      <Text style={[styles.leaderNote, { color: theme.textMuted }]}>
        Data anonim. Username dibuat otomatis. Tidak ada info pribadi yang
        dibagikan.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: {
    padding: 16,
    paddingBottom: 12,
    gap: 10,
  },
  profileRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  pointsLabel: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
  },
  pointsValue: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "900",
    marginTop: 2,
  },
  profileRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  streakEmoji: { fontSize: 14 },
  streakText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  progressCircle: { alignItems: "center" },
  progressText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  progressLabel: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 10,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: {
    height: 6,
    borderRadius: 3,
  },
  progressBarLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    textAlign: "center",
  },
  tabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabText: { fontSize: 12, fontWeight: "700" },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  badgesGrid: {
    padding: 16,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  badgeCard: {
    width: "47%",
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 14,
    alignItems: "center",
    gap: 6,
  },
  badgeEmoji: { fontSize: 36 },
  badgeName: { fontSize: 13, fontWeight: "800", textAlign: "center" },
  badgeDesc: { fontSize: 11, textAlign: "center", lineHeight: 16 },
  earnedTag: {
    backgroundColor: Colors.verdict.aman + "20",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  earnedText: { color: Colors.verdict.aman, fontSize: 11, fontWeight: "700" },
  lockedTag: {
    backgroundColor: "rgba(0,0,0,0.1)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  lockedText: { color: "#94A3B8", fontSize: 11 },
  leaderboardContent: {
    padding: 16,
    gap: 10,
  },
  leaderboardTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  leaderRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  rankText: { fontSize: 24, width: 40, textAlign: "center" },
  leaderInfo: { flex: 1 },
  leaderName: { fontSize: 15, fontWeight: "700" },
  leaderCity: { fontSize: 12, marginTop: 2 },
  leaderPts: { fontSize: 16, fontWeight: "800" },
  leaderNote: {
    fontSize: 11,
    textAlign: "center",
    lineHeight: 16,
    marginTop: 4,
  },
});
