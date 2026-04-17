// GuardGuard Brand Colors
export const Colors = {
  brand: {
    navy: "#0F172A",
    navyLight: "#1E293B",
    navySurface: "#334155",
  },
  verdict: {
    aman: "#16A34A",
    amanLight: "#BBF7D0",
    amanBg: "#052E16",
    mencurigakan: "#D97706",
    mencurigakanLight: "#FDE68A",
    mencurigakanBg: "#451A03",
    hoax: "#DC2626",
    hoaxLight: "#FECACA",
    hoaxBg: "#450A0A",
  },
  ui: {
    white: "#FFFFFF",
    gray100: "#F1F5F9",
    gray200: "#E2E8F0",
    gray400: "#94A3B8",
    gray600: "#475569",
    gray800: "#1E293B",
    accent: "#6366F1",
    accentLight: "#A5B4FC",
  },
  dark: {
    bg: "#0F172A",
    surface: "#1E293B",
    surfaceAlt: "#334155",
    border: "#334155",
    text: "#F1F5F9",
    textMuted: "#94A3B8",
  },
  light: {
    bg: "#F8FAFC",
    surface: "#FFFFFF",
    surfaceAlt: "#F1F5F9",
    border: "#E2E8F0",
    text: "#0F172A",
    textMuted: "#64748B",
  },
};

export type VerdictType = "AMAN" | "MENCURIGAKAN" | "HOAX";

export function getVerdictColors(verdict: VerdictType) {
  switch (verdict) {
    case "AMAN":
      return {
        primary: Colors.verdict.aman,
        light: Colors.verdict.amanLight,
        bg: Colors.verdict.amanBg,
        emoji: "✅",
        label: "AMAN",
      };
    case "MENCURIGAKAN":
      return {
        primary: Colors.verdict.mencurigakan,
        light: Colors.verdict.mencurigakanLight,
        bg: Colors.verdict.mencurigakanBg,
        emoji: "⚠️",
        label: "MENCURIGAKAN",
      };
    case "HOAX":
      return {
        primary: Colors.verdict.hoax,
        light: Colors.verdict.hoaxLight,
        bg: Colors.verdict.hoaxBg,
        emoji: "🚫",
        label: "HOAX / PENIPUAN",
      };
  }
}
