import axios from "axios";
import axiosRetry from "axios-retry";

// ============================================================
// GuardGuard API Client
// Exponential backoff retry — 3 attempts
// ============================================================

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30s timeout for LLM responses
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// Configure retry with exponential backoff
axiosRetry(api, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) => {
    // Retry on network errors or 5xx server errors
    return (
      axiosRetry.isNetworkOrIdempotentRequestError(error) ||
      (error.response?.status !== undefined && error.response.status >= 500)
    );
  },
  onRetry: (retryCount, error) => {
    console.warn(
      `[API] Retry attempt ${retryCount} for ${error.config?.url}`
    );
  },
});

// ============================================================
// API Methods
// ============================================================

export interface ScanResult {
  id: string;
  verdict: "AMAN" | "MENCURIGAKAN" | "HOAX";
  confidence: number;
  alasan: string[];
  ringkasan_debunk: string;
  kategori: string;
  model_used: string;
  similar_hoaxes_found: number;
  scan_type: "text" | "image";
  extracted_text?: string;
  duration_ms: number;
}

export interface PinjolCheckResult {
  input: string;
  input_type: "url" | "entity";
  ojk: {
    terdaftar: boolean;
    status?: string;
    jenis?: string;
    nama_resmi?: string;
  };
  kominfo: { blocked: boolean; reason?: string };
  ai_analysis: { suspicious: boolean; reason: string; confidence: number };
  verdict: string;
  verdict_label: string;
  verdict_color: "green" | "yellow" | "red";
}

export interface Report {
  id: string;
  created_at: string;
  jenis_penipuan: string;
  deskripsi: string;
  kota: string;
  report_count: number;
  verified: boolean;
}

export interface Alert {
  id: string;
  created_at: string;
  jenis: string;
  ringkasan: string;
  jumlah_laporan: number;
  kota: string;
  aktif: boolean;
}

// Scan text content
export async function scanText(content: string): Promise<ScanResult> {
  const { data } = await api.post<ScanResult>("/scan", { content });
  return data;
}

// Scan image (screenshot)
export async function scanImage(imageUri: string): Promise<ScanResult> {
  const formData = new FormData();
  formData.append("image", {
    uri: imageUri,
    type: "image/jpeg",
    name: "screenshot.jpg",
  } as any);

  const { data } = await api.post<ScanResult>("/scan", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000, // Longer timeout for image processing
  });
  return data;
}

// Check pinjol/URL
export async function checkPinjol(
  q: string,
  type: "url" | "entity"
): Promise<PinjolCheckResult> {
  const { data } = await api.get<PinjolCheckResult>("/pinjol/check", {
    params: { q, type },
  });
  return data;
}

// Submit community report
export async function submitReport(report: {
  jenis_penipuan: string;
  deskripsi: string;
  kota?: string;
}): Promise<{ id: string; message: string; guard_points: number }> {
  const { data } = await api.post("/reports", report);
  return data;
}

// Get community alerts
export async function getAlerts(): Promise<Alert[]> {
  const { data } = await api.get<{ alerts: Alert[] }>("/reports/alerts");
  return data.alerts;
}

// Health check
export async function checkHealth(): Promise<boolean> {
  try {
    await api.get("/health", { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}
