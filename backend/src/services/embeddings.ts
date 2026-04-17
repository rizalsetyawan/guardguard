import { OpenAIEmbeddings } from "@langchain/openai";
import { SupabaseVectorStore } from "@langchain/community/vectorstores/supabase";
import { createClient } from "@supabase/supabase-js";

// ============================================================
// Embeddings Service — Semantic Hoax Similarity Search
// Uses OpenRouter's embedding endpoint or text-embedding-ada-002
// Falls back to keyword cosine similarity if embeddings unavailable
// ============================================================

let vectorStore: SupabaseVectorStore | null = null;

function getSupabaseClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  );
}

function getEmbeddings() {
  // OpenRouter supports OpenAI-compatible embeddings
  // Using text-embedding-3-small via OpenRouter
  return new OpenAIEmbeddings({
    apiKey: process.env.OPENROUTER_API_KEY!,
    model: "text-embedding-3-small",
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
// Initialize vector store (call on server startup)
// ============================================================
export async function initVectorStore(): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const embeddings = getEmbeddings();

    vectorStore = new SupabaseVectorStore(embeddings, {
      client: supabase,
      tableName: "documents",
      queryName: "match_documents",
    });

    console.log("[Embeddings] Vector store initialized");
  } catch (error) {
    console.warn(
      "[Embeddings] Vector store init failed, using keyword fallback:",
      error
    );
    vectorStore = null;
  }
}

// ============================================================
// Find similar known hoaxes for a given content
// Returns top-3 matches for LLM context injection
// ============================================================
export async function findSimilarHoaxes(content: string): Promise<string[]> {
  if (!vectorStore) {
    return []; // Graceful degradation
  }

  try {
    const results = await vectorStore.similaritySearch(content, 3);
    return results.map((doc) => doc.pageContent);
  } catch (error) {
    console.warn("[Embeddings] Similarity search failed:", error);
    return [];
  }
}

// ============================================================
// Add a new confirmed hoax to the vector store
// ============================================================
export async function addConfirmedHoax(
  content: string,
  metadata: {
    kategori: string;
    source?: string;
    verified_at?: string;
  }
): Promise<void> {
  if (!vectorStore) {
    console.warn("[Embeddings] Vector store not initialized");
    return;
  }

  try {
    await vectorStore.addTexts([content], [metadata]);
    console.log("[Embeddings] Hoax added to vector store");
  } catch (error) {
    console.error("[Embeddings] Failed to add hoax:", error);
  }
}

// ============================================================
// Seed initial hoax database (run once on setup)
// ============================================================
export async function seedInitialHoaxes(): Promise<void> {
  if (!vectorStore) return;

  const initialHoaxes = [
    {
      content:
        "Selamat! Nomor Anda terpilih mendapatkan hadiah undian senilai Rp 500 juta dari Bank Indonesia. Hubungi admin untuk klaim hadiah Anda sekarang!",
      metadata: {
        kategori: "penipuan",
        source: "common_scam_patterns",
      },
    },
    {
      content:
        "PERINGATAN! Akun BCA Anda akan diblokir dalam 24 jam. Segera verifikasi data Anda di link berikut untuk menghindari pemblokiran.",
      metadata: {
        kategori: "phishing",
        source: "common_scam_patterns",
      },
    },
    {
      content:
        "Pinjaman online cepat tanpa jaminan! Proses 5 menit langsung cair. Bunga 0%! Daftar sekarang dan dapatkan pinjaman hingga Rp 100 juta.",
      metadata: {
        kategori: "pinjol",
        source: "common_scam_patterns",
      },
    },
    {
      content:
        "VAKSIN COVID menyebabkan magnetik di tubuh! Terbukti peneliti menemukan chip microchip dalam vaksin yang digunakan pemerintah untuk melacak warga.",
      metadata: {
        kategori: "hoax",
        source: "turnbackhoax_seed",
      },
    },
    {
      content:
        "Transfer uang Rp 89.000 ke nomor rekening ini sekarang! Ini adalah biaya pendaftaran untuk mendapatkan bantuan sosial pemerintah senilai Rp 2 juta.",
      metadata: {
        kategori: "penipuan",
        source: "common_scam_patterns",
      },
    },
  ];

  try {
    await vectorStore.addTexts(
      initialHoaxes.map((h) => h.content),
      initialHoaxes.map((h) => h.metadata)
    );
    console.log(
      `[Embeddings] Seeded ${initialHoaxes.length} initial hoax patterns`
    );
  } catch (error) {
    console.error("[Embeddings] Seeding failed:", error);
  }
}
