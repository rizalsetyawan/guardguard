import { Router, Request, Response } from "express";
import multer from "multer";
import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import { runHoaxChain } from "../chains/hoaxChain";
import { analyzeScreenshot, validateImage } from "../services/vision";

const router = Router();

// ============================================================
// Multer setup for image uploads
// ============================================================
const upload = multer({
  dest: "/tmp/guardguard-uploads/",
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Format gambar tidak didukung. Gunakan JPEG, PNG, atau WebP."));
    }
  },
});

function getSupabase() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  );
}

// ============================================================
// POST /scan — Main scan endpoint
// Accepts: text content OR image (multipart)
// Returns: VerdictResult with metadata
// ============================================================
router.post(
  "/",
  upload.single("image"),
  async (req: Request, res: Response) => {
    const startTime = Date.now();

    try {
      let contentToAnalyze = "";
      let scanType = "text";

      // Case 1: Image screenshot upload
      if (req.file) {
        const imagePath = req.file.path;
        scanType = "image";

        const validation = validateImage(imagePath);
        if (!validation.valid) {
          fs.unlinkSync(imagePath);
          return res.status(400).json({ error: validation.error });
        }

        console.log("[Scan] Processing screenshot...");
        const extractedText = await analyzeScreenshot(imagePath);
        fs.unlinkSync(imagePath); // Clean up temp file

        if (!extractedText || extractedText.trim().length < 5) {
          return res.status(400).json({
            error:
              "Tidak ada teks yang dapat diekstrak dari gambar. Pastikan screenshot jelas dan terbaca.",
          });
        }

        contentToAnalyze = extractedText;
        console.log(
          `[Scan] Extracted ${contentToAnalyze.length} chars from screenshot`
        );
      }
      // Case 2: Text content
      else if (req.body?.content) {
        contentToAnalyze = req.body.content.trim();
        scanType = "text";
      } else {
        return res.status(400).json({
          error:
            "Kirim teks 'content' atau upload gambar screenshot. Tidak ada input yang diterima.",
        });
      }

      if (contentToAnalyze.length < 5) {
        return res.status(400).json({
          error: "Konten terlalu pendek untuk dianalisis. Minimal 5 karakter.",
        });
      }

      if (contentToAnalyze.length > 10000) {
        contentToAnalyze = contentToAnalyze.slice(0, 10000);
      }

      // Run hoax detection chain
      console.log(`[Scan] Analyzing ${contentToAnalyze.length} chars...`);
      const result = await runHoaxChain(contentToAnalyze);

      // Anonymize and store in Supabase
      const contentHash = crypto
        .createHash("sha256")
        .update(contentToAnalyze)
        .digest("hex");

      const supabase = getSupabase();
      const { data: savedScan } = await supabase
        .from("scans")
        .insert({
          content_hash: contentHash,
          verdict: result.verdict,
          confidence: result.confidence,
          kategori: result.kategori,
          ai_response: result,
          model_used: result.model_used,
          scan_type: scanType,
        })
        .select("id")
        .single();

      const duration = Date.now() - startTime;
      console.log(
        `[Scan] Complete in ${duration}ms — ${result.verdict} (${result.confidence}%)`
      );

      return res.json({
        id: savedScan?.id,
        ...result,
        scan_type: scanType,
        extracted_text:
          scanType === "image"
            ? contentToAnalyze.slice(0, 500) + "..."
            : undefined,
        duration_ms: duration,
      });
    } catch (error: any) {
      console.error("[Scan] Error:", error);

      // Clean up temp file if exists
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      return res.status(500).json({
        error: error.message || "Terjadi kesalahan saat menganalisis konten.",
      });
    }
  }
);

// ============================================================
// GET /scan/:id — Get scan result by ID
// ============================================================
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("scans")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "Hasil scan tidak ditemukan." });
    }

    return res.json(data);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

export default router;
