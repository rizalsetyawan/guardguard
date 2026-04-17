import { ChatOpenAI } from "@langchain/openai";
import { StructuredOutputParser } from "langchain/output_parsers";
import { PromptTemplate } from "@langchain/core/prompts";
import { z } from "zod";

// ============================================================
// Verdict Schema — Structured output from the LLM
// ============================================================
export const VerdictSchema = z.object({
  verdict: z.enum(["AMAN", "MENCURIGAKAN", "HOAX"]),
  confidence: z.number().min(0).max(100),
  alasan: z.array(z.string()).max(3),
  ringkasan_debunk: z.string(),
  kategori: z.enum([
    "hoax",
    "penipuan",
    "phishing",
    "pinjol",
    "aman",
    "tidak_diketahui",
  ]),
});

export type VerdictResult = z.infer<typeof VerdictSchema>;

// ============================================================
// OpenRouter LLM Client (OpenAI-compatible)
// Primary: google/gemma-4-31b-it:free via OpenRouter
// ============================================================
function createOpenRouterClient() {
  if (process.env.SIMULATION_MODE === "true") {
    console.log("🛠️  Running in SIMULATION_MODE. No real API calls will be made.");
    return null; // Handle this in invoke
  }

  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error(
      "OPENROUTER_API_KEY is not set. Get a free key at https://openrouter.ai"
    );
  }

  return new ChatOpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    model:
      process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it:free",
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
// Main Content Analyzer
// ============================================================
export async function analyzeContent(
  content: string,
  similarHoaxes?: string[]
): Promise<VerdictResult> {
  const parser = StructuredOutputParser.fromZodSchema(VerdictSchema);

  const contextSection =
    similarHoaxes && similarHoaxes.length > 0
      ? `\n\nKONTEKS HOAX SERUPA YANG SUDAH TERBUKTI:\n${similarHoaxes
          .map((h, i) => `${i + 1}. ${h}`)
          .join("\n")}\n`
      : "";

  const systemPrompt = `Kamu adalah GuardGuard, AI pemeriksa fakta untuk konten digital Indonesia.
Analisis konten berikut dengan cermat. Pahami Bahasa Gaul, slang, dan dialek daerah Indonesia.
Waspadai tanda-tanda penipuan: urgensi palsu, iming-iming tidak masuk akal, link mencurigakan, minta data pribadi.
${contextSection}
Respond HANYA dengan JSON valid sesuai format ini (tidak ada teks lain di luar JSON):
${parser.getFormatInstructions()}`;

  const llm = createOpenRouterClient();

  if (process.env.SIMULATION_MODE === "true" || !llm) {
    // Mock response for simulation
    return {
      verdict: content.length > 50 ? "HOAX" : "AMAN",
      confidence: 88,
      alasan: ["Pola pesan mencurigakan", "Menggunakan link tidak dikenal"],
      ringkasan_debunk: "Ini adalah simulasi. Mohon gunakan API key asli untuk hasil nyata.",
      kategori: "penipuan",
    };
  }

  const messages = [
    { role: "system" as const, content: systemPrompt },
    {
      role: "user" as const,
      content: `Analisis konten ini:\n\n${content}`,
    },
  ];

  try {
    const response = await llm.invoke(messages);
    const rawContent = response.content as string;

    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch =
      rawContent.match(/```json\n?([\s\S]*?)\n?```/) ||
      rawContent.match(/\{[\s\S]*\}/);

    const jsonStr = jsonMatch
      ? jsonMatch[1] || jsonMatch[0]
      : rawContent;

    return parser.parse(jsonStr);
  } catch (error) {
    console.error("[LLM] Analysis failed:", error);
    // Safe fallback if parsing fails
    return {
      verdict: "MENCURIGAKAN",
      confidence: 50,
      alasan: ["Tidak dapat menganalisis konten ini secara otomatis"],
      ringkasan_debunk:
        "Silakan periksa konten ini secara manual. Jika ragu, jangan disebarkan.",
      kategori: "tidak_diketahui",
    };
  }
}

// ============================================================
// Quick URL/Entity Name Analysis (for pinjol scanner)
// ============================================================
export async function analyzeUrlOrEntity(
  input: string,
  type: "url" | "entity"
): Promise<{ suspicious: boolean; reason: string; confidence: number }> {
  const llm = createOpenRouterClient();

  const prompt =
    type === "url"
      ? `Analisis URL ini untuk tanda-tanda phishing atau penipuan pinjol ilegal: "${input}". 
         Perhatikan: domain mencurigakan, subdomain palsu, typosquatting, protokol tidak aman.
         Jawab dalam JSON: {"suspicious": boolean, "reason": "alasan singkat dalam Bahasa Indonesia", "confidence": 0-100}`
      : `Analisis nama entitas/aplikasi pinjaman online ini: "${input}".
         Perhatikan: nama mirip perusahaan resmi, kata-kata menipu, pola nama pinjol ilegal.
         Jawab dalam JSON: {"suspicious": boolean, "reason": "alasan singkat dalam Bahasa Indonesia", "confidence": 0-100}`;

  try {
    const response = await llm.invoke([{ role: "user", content: prompt }]);
    const raw = response.content as string;
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON in response");
    }
    return JSON.parse(jsonMatch[0]);
  } catch {
    return {
      suspicious: false,
      reason: "Tidak dapat menganalisis secara otomatis",
      confidence: 0,
    };
  }
}
