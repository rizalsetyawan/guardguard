import { Router, Request, Response } from "express";
import { runPinjolChain } from "../chains/pinjolChain";

const router = Router();

// ============================================================
// GET /pinjol/check?q=<name_or_url>&type=<entity|url>
// POST /pinjol/check { q, type }
// ============================================================

async function handlePinjolCheck(req: Request, res: Response) {
  try {
    // Support both GET and POST
    const q =
      (req.query.q as string) || req.body?.q;
    const type =
      ((req.query.type as string) || req.body?.type || "entity") as
        | "url"
        | "entity";

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        error:
          "Parameter 'q' wajib diisi. Masukkan nama pinjol atau URL yang ingin dicek.",
      });
    }

    if (!["url", "entity"].includes(type)) {
      return res.status(400).json({
        error: "Parameter 'type' harus 'url' atau 'entity'.",
      });
    }

    console.log(`[Pinjol] Checking ${type}: ${q}`);
    const result = await runPinjolChain(q.trim(), type);

    return res.json({
      input: q,
      input_type: type,
      ...result,
    });
  } catch (error: any) {
    console.error("[Pinjol] Error:", error);
    return res.status(500).json({
      error: error.message || "Terjadi kesalahan saat memeriksa pinjol.",
    });
  }
}

router.get("/check", handlePinjolCheck);
router.post("/check", handlePinjolCheck);

// ============================================================
// POST /pinjol/refresh-ojk — Force refresh OJK cache (admin)
// ============================================================
router.post("/refresh-ojk", async (_req: Request, res: Response) => {
  try {
    const { forceRefreshOjkCache } = await import("../services/ojk.js");
    await forceRefreshOjkCache();
    return res.json({ success: true, message: "OJK cache refreshed." });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

export default router;
