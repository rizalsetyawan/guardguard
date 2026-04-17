import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage } from "@langchain/core/messages";
import * as fs from "fs";
import * as path from "path";

// ============================================================
// Vision Service — Screenshot Analysis via OpenRouter
// google/gemma-4-31b-it:free supports multimodal input
// ============================================================

function createVisionClient() {
  return new ChatOpenAI({
    apiKey: process.env.OPENROUTER_API_KEY!,
    model: process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it:free",
    temperature: 0,
    configuration: {
      baseURL:
        process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": "https://guardguard.id",
        "X-Title": "GuardGuard Indonesia",
      },
    },
  });
}

// ============================================================
// Analyze a screenshot (WhatsApp, SMS, etc.)
// Returns extracted text content for further analysis
// ============================================================
export async function analyzeScreenshot(imagePath: string): Promise<string> {
  const imageData = fs.readFileSync(imagePath).toString("base64");
  const ext = path.extname(imagePath).toLowerCase();
  const mimeType =
    ext === ".png"
      ? "image/png"
      : ext === ".gif"
      ? "image/gif"
      : "image/jpeg";

  const vision = createVisionClient();

  try {
    const response = await vision.invoke([
      new HumanMessage({
        content: [
          {
            type: "text",
            text: `Kamu adalah asisten OCR. Ekstrak SEMUA teks dari screenshot ini (WhatsApp, SMS, email, atau media sosial).
Pertahankan format aslinya termasuk nama pengirim, waktu, dan isi pesan.
Jika ada link URL, pastikan ditulis lengkap.
Hanya tulis teks yang kamu lihat, tidak perlu analisis atau komentar.`,
          },
          {
            type: "image_url",
            image_url: {
              url: `data:${mimeType};base64,${imageData}`,
            },
          },
        ],
      }),
    ]);

    return response.content as string;
  } catch (error) {
    console.error("[Vision] Screenshot analysis failed:", error);
    throw new Error(
      "Gagal menganalisis screenshot. Pastikan gambar jelas dan tidak terlalu besar."
    );
  }
}

// ============================================================
// Validate image before processing
// ============================================================
export function validateImage(filePath: string): {
  valid: boolean;
  error?: string;
} {
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  const ALLOWED_TYPES = [".jpg", ".jpeg", ".png", ".webp"];

  const ext = path.extname(filePath).toLowerCase();
  if (!ALLOWED_TYPES.includes(ext)) {
    return {
      valid: false,
      error: `Format tidak didukung. Gunakan: ${ALLOWED_TYPES.join(", ")}`,
    };
  }

  const stats = fs.statSync(filePath);
  if (stats.size > MAX_SIZE) {
    return {
      valid: false,
      error: "Ukuran gambar terlalu besar. Maksimal 10MB.",
    };
  }

  return { valid: true };
}
