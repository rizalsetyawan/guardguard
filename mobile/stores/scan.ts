import { create } from "zustand";
import type { ScanResult } from "../services/api";

// ============================================================
// Scan Store — Zustand
// Manages active scan state and history
// ============================================================

interface ScanState {
  // Active scan
  isScanning: boolean;
  currentScan: ScanResult | null;
  scanError: string | null;

  // History (last 20 scans, in-memory)
  recentScans: ScanResult[];

  // Last shared text (from Android Share Sheet)
  pendingSharedText: string | null;

  // Actions
  startScan: () => void;
  setScanResult: (result: ScanResult) => void;
  setScanError: (error: string) => void;
  resetScan: () => void;
  setPendingSharedText: (text: string | null) => void;
  clearHistory: () => void;
}

export const useScanStore = create<ScanState>((set, get) => ({
  isScanning: false,
  currentScan: null,
  scanError: null,
  recentScans: [],
  pendingSharedText: null,

  startScan: () =>
    set({ isScanning: true, currentScan: null, scanError: null }),

  setScanResult: (result) => {
    const current = get().recentScans;
    const updated = [result, ...current].slice(0, 20); // Keep last 20
    set({ isScanning: false, currentScan: result, recentScans: updated });
  },

  setScanError: (error) =>
    set({ isScanning: false, scanError: error }),

  resetScan: () =>
    set({ isScanning: false, currentScan: null, scanError: null }),

  setPendingSharedText: (text) => set({ pendingSharedText: text }),

  clearHistory: () => set({ recentScans: [] }),
}));
