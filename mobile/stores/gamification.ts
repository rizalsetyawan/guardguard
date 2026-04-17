import { create } from "zustand";

// ============================================================
// Gamification Store — Zustand
// Guard Points, Badges, Streaks, Leaderboard
// ============================================================

export interface Badge {
  id: string;
  nama: string;
  emoji: string;
  deskripsi: string;
  earned: boolean;
  earned_at?: string;
}

export interface Lesson {
  id: string;
  judul: string;
  emoji: string;
  hook: string;
  fakta: string[];
  quiz_question: string;
  quiz_options: string[];
  quiz_answer: number;
  poin: number;
  completed: boolean;
}

interface GamificationState {
  guard_points: number;
  streak_days: number;
  badges: Badge[];
  completed_lessons: string[];
  total_scans: number;
  total_reports: number;

  // Actions
  addPoints: (points: number, reason?: string) => void;
  completeLesson: (lessonId: string, skor: number) => void;
  incrementScanCount: () => void;
  incrementReportCount: () => void;
  checkAndAwardBadges: () => void;
}

const INITIAL_BADGES: Badge[] = [
  {
    id: "penjaga_baru",
    nama: "Penjaga Baru",
    emoji: "🛡️",
    deskripsi: "Selesaikan scan pertamamu",
    earned: false,
  },
  {
    id: "detektif_digital",
    nama: "Detektif Digital",
    emoji: "🔍",
    deskripsi: "Scan 10 konten",
    earned: false,
  },
  {
    id: "jenderal_komunitas",
    nama: "Jenderal Komunitas",
    emoji: "⭐",
    deskripsi: "Submit 5 laporan komunitas",
    earned: false,
  },
  {
    id: "hoax_hunter",
    nama: "Hoax Hunter",
    emoji: "🎯",
    deskripsi: "Temukan 5 konten HOAX",
    earned: false,
  },
  {
    id: "streak_7",
    nama: "Streak Seminggu",
    emoji: "🔥",
    deskripsi: "Aktif selama 7 hari berturut-turut",
    earned: false,
  },
];

export const useGamificationStore = create<GamificationState>(
  (set, get) => ({
    guard_points: 0,
    streak_days: 0,
    badges: INITIAL_BADGES,
    completed_lessons: [],
    total_scans: 0,
    total_reports: 0,

    addPoints: (points) => {
      set((state) => ({ guard_points: state.guard_points + points }));
      get().checkAndAwardBadges();
    },

    completeLesson: (lessonId, _skor) => {
      const completedLessons = get().completed_lessons;
      if (!completedLessons.includes(lessonId)) {
        set((state) => ({
          completed_lessons: [...state.completed_lessons, lessonId],
          guard_points: state.guard_points + 10,
        }));
        get().checkAndAwardBadges();
      }
    },

    incrementScanCount: () => {
      set((state) => ({ total_scans: state.total_scans + 1 }));
      get().checkAndAwardBadges();
    },

    incrementReportCount: () => {
      set((state) => ({ total_reports: state.total_reports + 1 }));
      get().checkAndAwardBadges();
    },

    checkAndAwardBadges: () => {
      const { total_scans, total_reports, badges, streak_days } = get();
      const updated = badges.map((b) => {
        if (b.earned) return b;
        let shouldEarn = false;

        switch (b.id) {
          case "penjaga_baru":
            shouldEarn = total_scans >= 1;
            break;
          case "detektif_digital":
            shouldEarn = total_scans >= 10;
            break;
          case "jenderal_komunitas":
            shouldEarn = total_reports >= 5;
            break;
          case "streak_7":
            shouldEarn = streak_days >= 7;
            break;
        }

        if (shouldEarn) {
          return { ...b, earned: true, earned_at: new Date().toISOString() };
        }
        return b;
      });
      set({ badges: updated });
    },
  })
);

// ============================================================
// Static lesson content
// ============================================================
export const LESSONS: Lesson[] = [
  {
    id: "l1",
    judul: "Logika Undian Menang Banyak",
    emoji: "🎰",
    konten:
      "Tiba-tiba dapet SMS menang undian 50jt padahal nggak pernah ikut? 🤔 Ingat gaes, instansi resmi nggak bakal kabarin lewat SMS/WA abal-abal apalagi minta biaya admin atau transfer duluan. Kalo lo diminta duit buat cairin hadiah, itu fix 100% penipuan!",
    kuis: {
      pertanyaan: "Dapet WA menang undian tapi disuruh bayar pajak 100rb dulu, gimana?",
      pilihan: ["Transfer buruan!", "Cek website resmi", "Blokir & Laporkan"],
      jawaban_benar: 2,
      penjelasan: "Pajak hadiah selalu dipotong dari total hadiah oleh penyelenggara, bukan diminta transfer di awal. Blokir aja gaes!",
    },
    points: 10,
  },
  {
    id: "l2",
    judul: "Modus Kurir Paket (APK)",
    emoji: "📦",
    konten:
      "Lagi nunggu paket terus di-WA 'kurir' yang ngirim file format .APK? 🚚 WARNING! Itu bukan foto resi, tapi virus buat curi saldo m-banking lo. File asli itu cuma PDF, JPG, atau PNG. Kalo ada .APK atau .JS, jangan pernah diklik!",
    kuis: {
      pertanyaan: "Kurir ngirim file 'foto_resi.apk', sikap lo?",
      pilihan: ["Install biar paket dateng", "Hapus & Jangan Klik", "Tanya kurirnya"],
      jawaban_benar: 1,
      penjelasan: "Install APK sembarangan bisa bikin HP lo dikontrol hacker. Langsung hapus no debat!",
    },
    points: 15,
  },
  {
    id: "l3",
    judul: "Pinjol Halal vs Haram",
    emoji: "💸",
    poin: 10,
    completed: false,
  },
  {
    id: "investasi_bodong",
    judul: "Ciri Investasi Bodong",
    emoji: "📈",
    hook: "Return 50% sebulan? Itu bukan investasi, itu perangkap.",
    fakta: [
      "Investasi legal return maksimal 10-15% per tahun",
      "Skema Ponzi bayar investor lama pakai uang investor baru",
      "Cek izin investasi di website OJK dan Kominfo sebelum transfer",
    ],
    quiz_question: "Return investasi WAJAR dalam 1 tahun adalah?",
    quiz_options: ["100%+", "500%", "10-15%"],
    quiz_answer: 2,
    poin: 10,
    completed: false,
  },
  {
    id: "hoax_kesehatan",
    judul: "Hoax Kesehatan Viral",
    emoji: "🏥",
    hook: "Info kesehatan salah di WhatsApp bisa lebih berbahaya dari penyakitnya.",
    fakta: [
      "Selalu cek info kesehatan di situs resmi Kemenkes atau WHO",
      'Hoax sering pakai kata "TERBUKTI ILMIAH" tanpa sumber jelas',
      "Sebelum forward, tanya: siapa yang nulis? Ada buktinya nggak?",
    ],
    quiz_question: "Sumber info kesehatan yang PALING bisa dipercaya?",
    quiz_options: [
      "Group WhatsApp keluarga",
      "Website Kemenkes RI",
      "Postingan viral di TikTok",
    ],
    quiz_answer: 1,
    poin: 10,
    completed: false,
  },
  {
    id: "verifikasi_berita",
    judul: "Cara Cek Berita Bohong",
    emoji: "📰",
    hook: "3 langkah mudah sebelum kamu share. Butuh 60 detik aja.",
    fakta: [
      "1. Cek tanggal berita — bisa jadi berita lama yang di-recycle",
      "2. Google reverse image search foto di berita tersebut",
      "3. Cek di Turnbackhoax.id atau Cekfakta.com — gratis!",
    ],
    quiz_question: "Cara paling cepat verifikasi foto hoax adalah?",
    quiz_options: [
      "Tanya grup WhatsApp",
      "Google Reverse Image Search",
      "Percaya saja kalau dari teman",
    ],
    quiz_answer: 1,
    poin: 10,
    completed: false,
  },
];
