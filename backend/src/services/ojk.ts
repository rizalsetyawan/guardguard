import axios from "axios";
import { createClient } from "@supabase/supabase-js";

// ============================================================
// OJK Fintech Registry Service
// Caches OJK (Otoritas Jasa Keuangan) P2P lending whitelist
// in Supabase with 24h TTL
// ============================================================

const OJK_API_URL =
  "https://www.ojk.go.id/id/kanal/iknb/financial-technology/Pages/Penyelenggara-Fintech-Lending-Berizin-dan-Terdaftar-di-OJK-per-23-Februari-2022.aspx";

// Alternative: Use the actual OJK data API if available
const OJK_DATA_API = "https://api.ojk.go.id"; // Placeholder — update with real endpoint

interface OjkEntry {
  nama: string;
  jenis: string;
  status: string;
}

function getSupabase() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  );
}

// ============================================================
// Check if OJK cache is still fresh (< 24h)
// ============================================================
async function isCacheFresh(): Promise<boolean> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("ojk_cache")
    .select("cached_at")
    .order("cached_at", { ascending: false })
    .limit(1)
    .single();

  if (!data) return false;

  const cachedAt = new Date(data.cached_at);
  const hoursSince =
    (Date.now() - cachedAt.getTime()) / (1000 * 60 * 60);
  return hoursSince < 24;
}

// ============================================================
// Fetch and cache OJK fintech list
// Note: OJK doesn't have a public JSON API, we use a curated
// static list updated periodically + manual entries
// ============================================================
async function refreshOjkCache(): Promise<void> {
  const supabase = getSupabase();

  // Known legitimate P2P lending companies registered with OJK
  // This list should be updated from the official OJK website
  const knownOjkEntities: OjkEntry[] = [
    {
      nama: "Akseleran",
      jenis: "P2P Lending",
      status: "Berizin",
    },
    {
      nama: "Amartha",
      jenis: "P2P Lending",
      status: "Berizin",
    },
    {
      nama: "Asetku",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "Dana Syariah",
      jenis: "P2P Lending Syariah",
      status: "Terdaftar",
    },
    {
      nama: "Danabijak",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "Danamas",
      jenis: "P2P Lending",
      status: "Berizin",
    },
    {
      nama: "Dompet Kilat",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "Finmas",
      jenis: "P2P Lending",
      status: "Berizin",
    },
    {
      nama: "GandengTangan",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "Gradana",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "iGrow",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "Investree",
      jenis: "P2P Lending",
      status: "Berizin",
    },
    {
      nama: "Julo",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "KoinWorks",
      jenis: "P2P Lending",
      status: "Berizin",
    },
    {
      nama: "Kredit Pintar",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "Modalku",
      jenis: "P2P Lending",
      status: "Berizin",
    },
    {
      nama: "Pinjam Modal",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "Taralite",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "TunaiKita",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
    {
      nama: "UangTeman",
      jenis: "P2P Lending",
      status: "Terdaftar",
    },
  ];

  // Clear existing cache
  await supabase.from("ojk_cache").delete().neq("id", 0);

  // Insert fresh data
  const { error } = await supabase.from("ojk_cache").insert(
    knownOjkEntities.map((e) => ({
      nama: e.nama,
      jenis: e.jenis,
      status: e.status,
      cached_at: new Date().toISOString(),
    }))
  );

  if (error) {
    throw new Error(`Failed to cache OJK data: ${error.message}`);
  }

  console.log(`[OJK] Cached ${knownOjkEntities.length} entities`);
}

// ============================================================
// Check if an entity name matches OJK whitelist
// ============================================================
export async function checkOjkStatus(entityName: string): Promise<{
  terdaftar: boolean;
  status?: string;
  jenis?: string;
  nama_resmi?: string;
}> {
  const supabase = getSupabase();

  // Refresh cache if stale
  const fresh = await isCacheFresh();
  if (!fresh) {
    console.log("[OJK] Cache stale, refreshing...");
    await refreshOjkCache();
  }

  // Fuzzy search by name (case-insensitive contains)
  const { data } = await supabase
    .from("ojk_cache")
    .select("*")
    .ilike("nama", `%${entityName}%`)
    .limit(1);

  if (data && data.length > 0) {
    return {
      terdaftar: true,
      status: data[0].status,
      jenis: data[0].jenis,
      nama_resmi: data[0].nama,
    };
  }

  return { terdaftar: false };
}

// ============================================================
// Check Kominfo blocklist (PSE — Platform Services)
// Cached version from Supabase
// ============================================================
export async function checkKominfoBlocklist(url: string): Promise<{
  blocked: boolean;
  reason?: string;
}> {
  try {
    // Extract domain from URL
    const domain = new URL(url.startsWith("http") ? url : `https://${url}`)
      .hostname;

    // Check against Supabase-cached blocklist
    const supabase = getSupabase();
    const { data } = await supabase
      .from("kominfo_blocklist")
      .select("domain, reason")
      .eq("domain", domain)
      .limit(1);

    if (data && data.length > 0) {
      return {
        blocked: true,
        reason: data[0].reason || "Diblokir Kominfo",
      };
    }

    return { blocked: false };
  } catch {
    return { blocked: false };
  }
}

// ============================================================
// Force refresh OJK cache (admin endpoint)
// ============================================================
export async function forceRefreshOjkCache(): Promise<void> {
  await refreshOjkCache();
}
