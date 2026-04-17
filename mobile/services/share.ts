import { Alert, Linking } from "react-native";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import type { RefObject } from "react";

// ============================================================
// Share Service — Debunk Card Generation & WhatsApp Share
// ============================================================

// Capture a view as PNG and share it
export async function captureAndShare(
  viewRef: RefObject<any>,
  options?: {
    format?: "png" | "jpg";
    quality?: number;
  }
): Promise<string | null> {
  try {
    const uri = await captureRef(viewRef, {
      format: options?.format || "png",
      quality: options?.quality || 1.0,
      result: "tmpfile",
    });
    return uri;
  } catch (error) {
    console.error("[Share] Capture failed:", error);
    return null;
  }
}

// Share captured image to WhatsApp
export async function shareToWhatsApp(imageUri: string): Promise<void> {
  try {
    const whatsappUrl = `whatsapp://send?text=Hati-hati! Cek keamanan konten ini di GuardGuard 🛡️`;

    const canOpenWhatsApp = await Linking.canOpenURL(whatsappUrl);

    if (canOpenWhatsApp) {
      // Try to share the image first, then open WhatsApp
      await Sharing.shareAsync(imageUri, {
        mimeType: "image/png",
        dialogTitle: "Bagikan hasil cek GuardGuard",
        UTI: "public.png",
      });
    } else {
      // WhatsApp not installed, use generic share
      await Sharing.shareAsync(imageUri, {
        mimeType: "image/png",
        dialogTitle: "Bagikan hasil cek GuardGuard",
      });
    }
  } catch (error) {
    console.error("[Share] WhatsApp share failed:", error);
    Alert.alert(
      "Gagal Berbagi",
      "Tidak dapat membagikan kartu debunk. Coba lagi.",
      [{ text: "OK" }]
    );
  }
}

// Share as text (for accessibility / no image)
export async function shareAsText(
  verdict: string,
  reason: string,
  debunk: string
): Promise<void> {
  const emoji =
    verdict === "AMAN" ? "✅" : verdict === "HOAX" ? "🚫" : "⚠️";
  const text = `${emoji} GuardGuard melaporkan: ${verdict}

📋 Alasan: ${reason}

🔍 ${debunk}

Cek konten mencurigakan di GuardGuard! 🛡️`;

  await Sharing.shareAsync("data:text/plain;base64," + btoa(text), {
    mimeType: "text/plain",
    dialogTitle: "Bagikan hasil cek GuardGuard",
  });
}

// Generate WhatsApp-ready text report
export function generateReportText(data: {
  verdict: string;
  confidence: number;
  alasan: string[];
  ringkasan_debunk: string;
}): string {
  const emoji =
    data.verdict === "AMAN"
      ? "✅"
      : data.verdict === "HOAX"
      ? "🚫"
      : "⚠️";
  return [
    `${emoji} *GuardGuard AI Check*`,
    `*Hasil: ${data.verdict}* (${data.confidence}% yakin)`,
    ``,
    `*Kenapa?*`,
    ...data.alasan.map((a) => `• ${a}`),
    ``,
    `*Info:* ${data.ringkasan_debunk}`,
    ``,
    `_Dicek pakai GuardGuard — Pelindung Digital Indonesia_ 🛡️`,
  ].join("\n");
}
