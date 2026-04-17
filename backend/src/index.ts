import "dotenv/config";
import express from "express";
import cors from "cors";

import scanRouter from "./routes/scan";
import pinjolRouter from "./routes/pinjol";
import reportsRouter from "./routes/reports";
import { initVectorStore, seedInitialHoaxes } from "./services/embeddings";

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// Middleware
// ============================================================
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "11mb" }));
app.use(express.urlencoded({ extended: true, limit: "11mb" }));

// ============================================================
// Request logger
// ============================================================
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ============================================================
// Routes
// ============================================================
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "GuardGuard API",
    version: "1.0.0",
    model:
      process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it:free",
    timestamp: new Date().toISOString(),
  });
});

app.use("/scan", scanRouter);
app.use("/pinjol", pinjolRouter);
app.use("/reports", reportsRouter);

// ============================================================
// 404 handler
// ============================================================
app.use((_req, res) => {
  res.status(404).json({ error: "Endpoint tidak ditemukan." });
});

// ============================================================
// Error handler
// ============================================================
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("[Error]", err);
    res.status(500).json({
      error: err.message || "Terjadi kesalahan internal.",
    });
  }
);

// ============================================================
// Startup & Initialization
// ============================================================
async function startServer() {
  console.log("================================================");
  console.log("  GuardGuard AI Backend");
  console.log(`  Model: ${process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it:free"}`);
  console.log("================================================");

  // Validate required env vars
  if (!process.env.OPENROUTER_API_KEY) {
    console.error(
      "❌ OPENROUTER_API_KEY is not set! Get a free key at https://openrouter.ai"
    );
    process.exit(1);
  }

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.warn(
      "⚠️  SUPABASE_URL or SUPABASE_SERVICE_KEY not set. Some features will be limited."
    );
  }

  // Initialize vector store for semantic search
  try {
    await initVectorStore();
    await seedInitialHoaxes();
  } catch (err) {
    console.warn("⚠️  Vector store initialization failed:", err);
  }

  // Only listen if not running on Vercel
  if (!process.env.VERCEL) {
    app.listen(PORT, () => {
      console.log(`✅ GuardGuard API running on http://localhost:${PORT}`);
      console.log(`   Health: http://localhost:${PORT}/health`);
      console.log(`   Scan:   POST http://localhost:${PORT}/scan`);
      console.log(`   Pinjol: GET  http://localhost:${PORT}/pinjol/check?q=...`);
    });
  }
}

startServer().catch(console.error);

export default app;
