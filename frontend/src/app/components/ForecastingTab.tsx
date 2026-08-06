"use client";

import { useState } from "react";
import LoadingSpinner from "./LoadingSpinner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";

const API_BASE = "http://localhost:5000/api/v1";

/* ─── TypeScript Interfaces ─────────────────────────────────────────────── */
interface ForecastPoint {
  month: string;
  predicted_volume_tons: number;
  is_spike: boolean;
  is_historical: boolean;
}

interface DemandResult {
  commodity: string;
  forecast_data: ForecastPoint[];
  average_volume_tons: number;
  total_volume_tons: number;
  peak_month: string;
  peak_growth_pct: number;
  fleet_recommendation: string;
  recommendations: string[];
}

/* ─── 4 Demo Scenarios ──────────────────────────────────────────────────── */
interface DemoScenario {
  label: string;
  emoji: string;
  commodity: string;
  months: number;
  description: string;
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    label: "Lonjakan Panen Raya Kopi",
    emoji: "☕",
    commodity: "Kopi Robusta Lampung",
    months: 8,
    description:
      "Simulasi musim panen raya kopi Robusta Lampung (Mei–Juli). AI memprediksi lonjakan volume kargo dan merekomendasikan pre-booking armada.",
  },
  {
    label: "Musim Libur Nataru & Arus Bakauheni",
    emoji: "🎄",
    commodity: "General Cargo",
    months: 6,
    description:
      "Simulasi lonjakan arus kargo di Pelabuhan Bakauheni selama periode Natal & Tahun Baru (Desember–Januari).",
  },
  {
    label: "Tren Stabil Kargo Industri",
    emoji: "🏭",
    commodity: "Tepung Tapioka / Industri",
    months: 6,
    description:
      "Simulasi distribusi stabil komoditas industri (Tepung Tapioka/Singkong) dengan variasi musiman minimal.",
  },
  {
    label: "Proyeksi Panjang Hasil Laut Beku",
    emoji: "🐟",
    commodity: "Hasil Laut Beku",
    months: 12,
    description:
      "Proyeksi 12 bulan ke depan untuk komoditas perishable/frozen. AI merekomendasikan Truk Pendingin tambahan.",
  },
];

/* ─── Commodity Presets ─────────────────────────────────────────────────── */
const COMMODITIES = [
  "Kopi Robusta Lampung",
  "Hasil Laut Beku",
  "Tepung Tapioka / Industri",
  "General Cargo",
];

/* ─── Component ─────────────────────────────────────────────────────────── */
export default function ForecastingTab({
  onError,
}: {
  onError: (msg: string) => void;
}) {
  const [commodity, setCommodity] = useState(COMMODITIES[0]);
  const [months, setMonths] = useState(6);
  const [selectedScenario, setSelectedScenario] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DemandResult | null>(null);

  /* ── Apply Scenario Preset ──────────────────────────────────────────── */
  const applyScenario = (idx: number) => {
    const s = DEMO_SCENARIOS[idx];
    setSelectedScenario(idx);
    setCommodity(s.commodity);
    setMonths(s.months);
    setResult(null);
  };

  /* ── Submit to Backend ──────────────────────────────────────────────── */
  const handleSubmit = async () => {
    if (!commodity.trim()) {
      onError("Silakan masukkan nama komoditas.");
      return;
    }
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`${API_BASE}/demand/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commodity, months }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Server error" }));
        throw new Error(err.detail || err.message || "Request failed");
      }

      setResult(await res.json());
    } catch (err: any) {
      onError(err.message || "Gagal menghubungi AI Service.");
    } finally {
      setLoading(false);
    }
  };

  /* ── Custom Tooltip ─────────────────────────────────────────────────── */
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload as ForecastPoint;
    return (
      <div
        className={`p-3 rounded-xl border shadow-xl text-xs backdrop-blur-md ${
          d.is_spike
            ? "bg-red-500/20 border-red-500/40"
            : d.is_historical
            ? "bg-white/10 border-white/20"
            : "bg-cyan-500/20 border-cyan-500/40"
        }`}
      >
        <p className="font-bold mb-1 text-[var(--color-text)]">{label}</p>
        <p className="text-[var(--color-text-secondary)]">
          Volume:{" "}
          <span className="font-semibold text-[var(--color-primary-light)]">
            {d.predicted_volume_tons} Ton
          </span>
        </p>
        <p className="text-[10px] text-[var(--color-text-muted)] mt-1">
          {d.is_historical
            ? "📊 Data Historis"
            : d.is_spike
            ? "⚠️ Lonjakan Terdeteksi"
            : "📈 Proyeksi AI"}
        </p>
      </div>
    );
  };

  /* ── Bar Color Logic ────────────────────────────────────────────────── */
  const getBarColor = (entry: ForecastPoint) => {
    if (entry.is_historical) return "rgba(148, 163, 184, 0.6)"; // gray - historical
    if (entry.is_spike) return "var(--color-error)"; // red - spike
    return "var(--color-primary)"; // cyan - projected
  };

  /* ── Render ─────────────────────────────────────────────────────────── */
  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 animate-fade-in-up">
      {/* ═══════════════════════════════════════════════════════════════════
          LEFT COLUMN — Input Panel (2/5 width)
          ═══════════════════════════════════════════════════════════════════ */}
      <div className="lg:col-span-2">
        <div className="glass-card p-5 space-y-6">
          {/* Scenario Selector */}
          <div>
            <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4">
              🧪 Simulasi Skenario Demo
            </h3>
            <div className="space-y-2.5">
              {DEMO_SCENARIOS.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => applyScenario(idx)}
                  className={`w-full text-left px-4 py-3 rounded-xl border transition-all duration-200 text-sm ${
                    selectedScenario === idx
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary-light)] shadow-lg shadow-[var(--color-primary)]/10"
                      : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-primary)]/5"
                  }`}
                >
                  <span className="mr-2">{s.emoji}</span>
                  <span className="font-medium">{s.label}</span>
                </button>
              ))}
            </div>

            {/* Scenario Description */}
            {selectedScenario !== null && (
              <div className="mt-4 p-3 rounded-lg bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20">
                <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                  {DEMO_SCENARIOS[selectedScenario].description}
                </p>
              </div>
            )}
          </div>

          <hr className="border-[var(--color-border)] opacity-50" />

          {/* Manual Input Controls */}
          <div>
            <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4">
              Parameter Prediksi AI
            </h3>

            {/* Commodity Dropdown */}
            <div className="mb-4">
              <label className="text-xs text-[var(--color-text-muted)] mb-1.5 block">
                Komoditas Logistik
              </label>
              <select
                className="input-field"
                value={commodity}
                onChange={(e) => {
                  setCommodity(e.target.value);
                  setSelectedScenario(null);
                }}
              >
                {COMMODITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Horizon Slider */}
            <div className="mb-5">
              <label className="text-xs text-[var(--color-text-muted)] mb-1.5 block">
                Horizon Prediksi (Bulan ke Depan)
              </label>
              <div className="flex gap-4 items-center">
                <input
                  type="range"
                  min="3"
                  max="24"
                  className="flex-1 accent-[var(--color-primary)]"
                  value={months}
                  onChange={(e) => {
                    setMonths(parseInt(e.target.value));
                    setSelectedScenario(null);
                  }}
                />
                <span className="font-bold text-sm text-[var(--color-primary-light)] min-w-[50px] text-right">
                  {months} Bulan
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              className="btn-primary w-full"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? "Menganalisis..." : "📈 Jalankan Forecasting Model"}
            </button>
          </div>

          <hr className="border-[var(--color-border)] opacity-50" />

          {/* Legend */}
          <div>
            <h4 className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3">
              Legenda Grafik
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-4 h-3 rounded-sm bg-gray-400/60 inline-block" />
                <span className="text-[var(--color-text-secondary)]">
                  Data Historis (3 bulan terakhir)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-3 rounded-sm bg-[var(--color-primary)] inline-block" />
                <span className="text-[var(--color-text-secondary)]">
                  Proyeksi AI (volume normal)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-3 rounded-sm bg-[var(--color-error)] inline-block" />
                <span className="text-[var(--color-text-secondary)]">
                  Peak Demand (lonjakan &gt;35%)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
          RIGHT COLUMN — Dashboard Results (3/5 width)
          ═══════════════════════════════════════════════════════════════════ */}
      <div className="lg:col-span-3 space-y-5">
        {/* Loading State */}
        {loading && (
          <LoadingSpinner text="AI sedang menganalisis tren historis & forecasting time-series..." />
        )}

        {/* Empty State */}
        {!loading && !result && (
          <div className="glass-card p-12 flex flex-col items-center justify-center text-center min-h-[400px]">
            <div className="text-6xl mb-4 opacity-30">📈</div>
            <h3 className="text-lg font-semibold text-[var(--color-text-secondary)] mb-2">
              AI Demand Forecasting Engine
            </h3>
            <p className="text-sm text-[var(--color-text-muted)] max-w-sm leading-relaxed">
              Pilih skenario demo atau atur parameter di panel kiri, lalu klik{" "}
              <strong className="text-[var(--color-primary-light)]">
                Jalankan Forecasting Model
              </strong>{" "}
              untuk memulai analisis prediksi.
            </p>
          </div>
        )}

        {/* ── Results Dashboard ──────────────────────────────────────────── */}
        {result && (
          <div className="animate-fade-in-up space-y-5">
            {/* ── KPI Metric Cards ──────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Total Volume */}
              <div className="glass-card p-4 flex flex-col items-center justify-center text-center h-full">
                <p className="text-[10px] uppercase tracking-widest text-[var(--color-text-muted)] mb-1.5">
                  Total Estimasi Volume
                </p>
                <p className="text-2xl font-extrabold text-[var(--color-primary-light)]">
                  {result.total_volume_tons.toLocaleString("id-ID")}{" "}
                  <span className="text-xs font-normal text-[var(--color-text-muted)]">
                    Ton
                  </span>
                </p>
                <p className="text-[10px] text-[var(--color-text-muted)] mt-1">
                  Rata-rata: {result.average_volume_tons} Ton/bulan
                </p>
              </div>

              {/* Peak Month */}
              <div className="glass-card p-4 flex flex-col items-center justify-center text-center h-full">
                <p className="text-[10px] uppercase tracking-widest text-[var(--color-text-muted)] mb-1.5">
                  Puncak Lonjakan
                </p>
                <p className="text-lg font-extrabold text-[var(--color-warning)] leading-tight">
                  {result.peak_month}
                </p>
                <p
                  className={`text-sm font-bold mt-0.5 ${
                    result.peak_growth_pct > 30
                      ? "text-[var(--color-error)]"
                      : "text-[var(--color-success)]"
                  }`}
                >
                  {result.peak_growth_pct > 0 ? "+" : ""}
                  {result.peak_growth_pct}%
                </p>
              </div>

              {/* Fleet Recommendation */}
              <div className="glass-card p-4 flex flex-col items-center justify-center text-center h-full">
                <p className="text-[10px] uppercase tracking-widest text-[var(--color-text-muted)] mb-1.5">
                  Rekomendasi Armada
                </p>
                <p className="text-sm font-bold text-[var(--color-accent)] leading-tight max-w-[180px]">
                  {result.fleet_recommendation}
                </p>
                <p className="text-[10px] text-[var(--color-text-muted)] mt-1">
                  Kebutuhan tambahan
                </p>
              </div>
            </div>

            {/* ── Chart Section ─────────────────────────────────────────── */}
            <div className="glass-card p-5">
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                    Grafik Proyeksi Volume: {result.commodity}
                  </h3>
                  <p className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                    {result.forecast_data.length} bulan data (historis +
                    proyeksi)
                  </p>
                </div>
              </div>

              <div className="w-full h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={result.forecast_data}
                    margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="rgba(255,255,255,0.06)"
                    />
                    <XAxis
                      dataKey="month"
                      tick={{
                        fontSize: 9,
                        fill: "var(--color-text-muted)",
                      }}
                      axisLine={false}
                      tickLine={false}
                      angle={-30}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis
                      tick={{
                        fontSize: 10,
                        fill: "var(--color-text-muted)",
                      }}
                      axisLine={false}
                      tickLine={false}
                      label={{
                        value: "Ton",
                        angle: -90,
                        position: "insideLeft",
                        style: {
                          fontSize: 10,
                          fill: "var(--color-text-muted)",
                        },
                      }}
                    />
                    <Tooltip
                      content={<CustomTooltip />}
                      cursor={{ fill: "rgba(255,255,255,0.03)" }}
                    />
                    <ReferenceLine
                      y={result.average_volume_tons}
                      stroke="var(--color-text-muted)"
                      strokeDasharray="5 5"
                      strokeWidth={1}
                      label={{
                        value: `Avg: ${result.average_volume_tons}T`,
                        position: "right",
                        style: {
                          fontSize: 9,
                          fill: "var(--color-text-muted)",
                        },
                      }}
                    />
                    <Bar dataKey="predicted_volume_tons" radius={[4, 4, 0, 0]}>
                      {result.forecast_data.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={getBarColor(entry)}
                          fillOpacity={entry.is_historical ? 0.5 : 1}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* ── AI Strategic Recommendations ─────────────────────────── */}
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4">
                🤖 AI Strategic Actionable Recommendations
              </h3>
              <div className="space-y-3">
                {result.recommendations.map((rec, idx) => {
                  // Determine icon and border color based on recommendation content
                  const isWarning = rec.includes("⚠️");
                  const isTip = rec.includes("💡");
                  const isFleet = rec.includes("🚛");
                  const isStable = rec.includes("✅");

                  let borderColor = "border-[var(--color-border)]";
                  let bgTint = "bg-[var(--color-background)]";

                  if (isWarning) {
                    borderColor = "border-[var(--color-error)]/30";
                    bgTint = "bg-[var(--color-error)]/5";
                  } else if (isTip) {
                    borderColor = "border-[var(--color-warning)]/30";
                    bgTint = "bg-[var(--color-warning)]/5";
                  } else if (isFleet) {
                    borderColor = "border-[var(--color-primary)]/30";
                    bgTint = "bg-[var(--color-primary)]/5";
                  } else if (isStable) {
                    borderColor = "border-[var(--color-success)]/30";
                    bgTint = "bg-[var(--color-success)]/5";
                  }

                  return (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border ${borderColor} ${bgTint} transition-all duration-200 hover:scale-[1.01]`}
                    >
                      <p className="text-sm font-medium text-[var(--color-text)] leading-relaxed">
                        {rec}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
