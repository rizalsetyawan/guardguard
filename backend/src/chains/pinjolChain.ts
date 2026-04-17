import { analyzeUrlOrEntity } from "../services/llm";
import { checkOjkStatus, checkKominfoBlocklist } from "../services/ojk";

// ============================================================
// Pinjol Analysis Chain
// Parallel: OJK check + Kominfo check + LLM URL/entity analysis
// ============================================================

export interface PinjolCheckResult {
  ojk: {
    terdaftar: boolean;
    status?: string;
    jenis?: string;
    nama_resmi?: string;
  };
  kominfo: {
    blocked: boolean;
    reason?: string;
  };
  ai_analysis: {
    suspicious: boolean;
    reason: string;
    confidence: number;
  };
  verdict: "TERDAFTAR" | "TIDAK_TERDAFTAR" | "DIBLOKIR" | "MENCURIGAKAN";
  verdict_label: string;
  verdict_color: "green" | "yellow" | "red";
}

export async function runPinjolChain(
  input: string,
  inputType: "url" | "entity"
): Promise<PinjolCheckResult> {
  // Run all checks in parallel
  const [ojkResult, aiResult] = await Promise.all([
    checkOjkStatus(input),
    analyzeUrlOrEntity(input, inputType),
  ]);

  // URL-specific: also check Kominfo blocklist
  let kominfoResult = { blocked: false };
  if (inputType === "url") {
    kominfoResult = await checkKominfoBlocklist(input);
  }

  // Determine final verdict
  let verdict: PinjolCheckResult["verdict"];
  let verdict_label: string;
  let verdict_color: PinjolCheckResult["verdict_color"];

  if (kominfoResult.blocked) {
    verdict = "DIBLOKIR";
    verdict_label = "⛔ Diblokir Kominfo";
    verdict_color = "red";
  } else if (ojkResult.terdaftar) {
    verdict = "TERDAFTAR";
    verdict_label = `✅ Terdaftar OJK — ${ojkResult.status}`;
    verdict_color = "green";
  } else if (aiResult.suspicious && aiResult.confidence > 60) {
    verdict = "MENCURIGAKAN";
    verdict_label = "⚠️ Mencurigakan — Tidak ditemukan di OJK";
    verdict_color = "yellow";
  } else {
    verdict = "TIDAK_TERDAFTAR";
    verdict_label = "❌ Tidak Terdaftar OJK";
    verdict_color = "red";
  }

  return {
    ojk: ojkResult,
    kominfo: kominfoResult,
    ai_analysis: aiResult,
    verdict,
    verdict_label,
    verdict_color,
  };
}
