import { Router, Request, Response } from "express";
import { createClient } from "@supabase/supabase-js";
import axios from "axios";

const router = Router();

function getSupabase() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  );
}

// ============================================================
// POST /reports — Submit community report
// ============================================================
router.post("/", async (req: Request, res: Response) => {
  try {
    const { jenis_penipuan, deskripsi, kota } = req.body;

    if (!jenis_penipuan || !deskripsi) {
      return res.status(400).json({
        error: "jenis_penipuan dan deskripsi wajib diisi.",
      });
    }

    const validJenis = [
      "hoax",
      "penipuan",
      "phishing",
      "pinjol_ilegal",
      "investasi_bodong",
      "other",
    ];
    if (!validJenis.includes(jenis_penipuan)) {
      return res.status(400).json({
        error: `jenis_penipuan harus salah satu: ${validJenis.join(", ")}`,
      });
    }

    const supabase = getSupabase();

    // Check if similar report already exists (dedup by description hash)
    const { data: existingReport } = await supabase
      .from("reports")
      .select("id, report_count")
      .eq("jenis_penipuan", jenis_penipuan)
      .eq("kota", kota || "Tidak Diketahui")
      .ilike("deskripsi", `%${deskripsi.slice(0, 50)}%`)
      .limit(1)
      .single();

    let reportId: string;

    if (existingReport) {
      // Increment count on existing report
      const { data: updated } = await supabase
        .from("reports")
        .update({ report_count: existingReport.report_count + 1 })
        .eq("id", existingReport.id)
        .select("id")
        .single();

      reportId = updated?.id || existingReport.id;
    } else {
      // Create new report
      const { data: newReport } = await supabase
        .from("reports")
        .insert({
          jenis_penipuan,
          deskripsi: deskripsi.slice(0, 2000),
          kota: kota || "Tidak Diketahui",
          report_count: 1,
          verified: false,
        })
        .select("id")
        .single();

      reportId = newReport?.id;
    }

    // Check if threshold crossed (100 reports in same city+type within 1h)
    await checkAndTriggerAlert(jenis_penipuan, kota || "Tidak Diketahui");

    return res.status(201).json({
      id: reportId,
      message: "Laporan berhasil dikirim. Terima kasih telah melindungi komunitas!",
      guard_points: 50,
    });
  } catch (error: any) {
    console.error("[Reports] Error:", error);
    return res.status(500).json({ error: error.message });
  }
});

// ============================================================
// GET /reports — List recent community reports
// ============================================================
router.get("/", async (req: Request, res: Response) => {
  try {
    const supabase = getSupabase();
    const kota = req.query.kota as string | undefined;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);

    let query = supabase
      .from("reports")
      .select("id, created_at, jenis_penipuan, deskripsi, kota, report_count, verified")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (kota) {
      query = query.ilike("kota", `%${kota}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return res.json({ reports: data });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// ============================================================
// GET /reports/alerts — Active community alerts
// ============================================================
router.get("/alerts", async (_req: Request, res: Response) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("alerts")
      .select("*")
      .eq("aktif", true)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) throw error;
    return res.json({ alerts: data });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// ============================================================
// Internal: Check if alert threshold reached → ntfy.sh push
// ============================================================
async function checkAndTriggerAlert(
  jenis: string,
  kota: string
): Promise<void> {
  const supabase = getSupabase();
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const { count } = await supabase
    .from("reports")
    .select("*", { count: "exact", head: true })
    .eq("jenis_penipuan", jenis)
    .eq("kota", kota)
    .gte("created_at", oneHourAgo);

  if ((count || 0) >= 100) {
    // Create alert
    const { data: alert } = await supabase
      .from("alerts")
      .insert({
        jenis,
        ringkasan: `Lonjakan laporan ${jenis} di ${kota} dalam 1 jam terakhir`,
        jumlah_laporan: count,
        kota,
        aktif: true,
      })
      .select("id")
      .single();

    // Send ntfy.sh push notification
    if (process.env.NTFY_URL && process.env.NTFY_TOPIC) {
      try {
        await axios.post(
          `${process.env.NTFY_URL}/${process.env.NTFY_TOPIC}`,
          `🚨 ALERT: ${count} laporan ${jenis} di ${kota} dalam 1 jam! Waspada.`,
          {
            headers: {
              Title: `⚠️ GuardGuard Alert — ${kota}`,
              Priority: "high",
              Tags: "warning,indonesia",
            },
          }
        );
        console.log(
          `[Reports] Alert sent via ntfy.sh for ${jenis} in ${kota}`
        );
      } catch (err) {
        console.warn("[Reports] ntfy.sh push failed:", err);
      }
    }
  }
}

export default router;
