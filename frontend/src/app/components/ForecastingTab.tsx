"use client";

import { useState } from "react";
import LoadingSpinner from "./LoadingSpinner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from "recharts";

const API_BASE = "http://localhost:5000/api/v1";

interface ForecastPoint {
  month: string;
  predicted_volume_tons: number;
  is_spike: boolean;
}

interface DemandResult {
  commodity: string;
  forecast_data: ForecastPoint[];
  average_volume_tons: number;
  recommendations: string[];
}

export default function ForecastingTab({ onError }: { onError: (msg: string) => void }) {
  const [commodity, setCommodity] = useState<string>("Kopi Liwa");
  const [months, setMonths] = useState<number>(6);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DemandResult | null>(null);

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
        const err = await res.json();
        throw new Error(err.detail || err.message || "Request failed");
      }

      setResult(await res.json());
    } catch (err: any) {
      onError(err.message || "Gagal menghubungi server.");
    } finally {
      setLoading(false);
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const isSpike = payload[0].payload.is_spike;
      return (
        <div className={`p-3 rounded-lg border ${isSpike ? "bg-red-50 border-red-200" : "bg-white border-gray-200"} shadow-lg text-xs`}>
          <p className="font-bold mb-1 text-gray-800">{label}</p>
          <p className="text-gray-600">Volume: <span className="font-semibold text-[var(--color-primary)]">{payload[0].value} Ton</span></p>
          {isSpike && <p className="text-red-500 font-semibold mt-1">⚠️ Lonjakan Terdeteksi</p>}
        </div>
      );
    }
    return null;
  };

  const PRESET_COMMODITIES = [
    "Arus Truk Penyeberangan Bakauheni",
    "Kopi Robusta Liwa",
    "Kopi Robusta Tanggamus",
    "Pisang Muli Lampung",
    "Kargo Logistik Campuran",
  ];

  let totalVolume = 0;
  let peakMonth = "-";
  let maxVolume = 0;

  if (result) {
    result.forecast_data.forEach((item) => {
      totalVolume += item.predicted_volume_tons;
      if (item.predicted_volume_tons > maxVolume) {
        maxVolume = item.predicted_volume_tons;
        peakMonth = item.month;
      }
    });
  }

  return (
    <div className="animate-fade-in-up flex flex-col gap-6">
      {/* ===================== ATAS: FORM INPUT ===================== */}
      <div className="glass-card p-6">
        <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-5">
          Parameter Prediksi AI
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          <div>
            <label className="text-xs text-[var(--color-text-muted)] mb-1.5 block">Pilih Komoditas / Lintasan</label>
            <select 
              className="input-field cursor-pointer w-full"
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
            >
              {PRESET_COMMODITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-muted)] mb-1.5 block">Horizon Prediksi (Bulan ke Depan)</label>
            <div className="flex gap-4 items-center">
              <input 
                type="range" 
                min="3" 
                max="24" 
                className="flex-1 accent-[var(--color-primary)]"
                value={months} 
                onChange={(e) => setMonths(parseInt(e.target.value))} 
              />
              <span className="font-semibold text-sm w-12">{months} Bln</span>
            </div>
          </div>
          <div>
            <button className="btn-primary w-full" onClick={handleSubmit} disabled={loading}>
              {loading ? "Menganalisis..." : "📈 Prediksi Demand"}
            </button>
          </div>
        </div>
      </div>

      {/* ===================== BAWAH: DASHBOARD HASIL ===================== */}
      <div className="flex flex-col gap-6">
          {loading && <LoadingSpinner text="AI sedang menganalisis tren historis & forecasting..." />}

          {!result && !loading && (
            <div className="glass-card p-6 flex flex-col items-center justify-center h-full min-h-[400px] text-gray-500 text-sm text-center">
              <div className="text-4xl mb-4 opacity-50">📈</div>
              <p>Belum ada analisis.<br/>Silakan pilih komoditas dan klik Prediksi Demand di sebelah kiri.</p>
            </div>
          )}

          {/* Result Section */}
      {result && (
        <div className="animate-fade-in-up space-y-6 flex-1">
          {/* Metric Cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card p-4 flex flex-col justify-center">
              <h4 className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)] mb-1">Total Estimasi Volume</h4>
              <div className="text-2xl font-bold text-white">{totalVolume.toLocaleString('id-ID')} <span className="text-xs text-white/50">Ton</span></div>
            </div>
            <div className="glass-card p-4 flex flex-col justify-center border-orange-500/30 bg-orange-500/5">
              <h4 className="text-[10px] uppercase tracking-wider text-orange-400/70 mb-1">Bulan Puncak (Peak Month)</h4>
              <div className="text-2xl font-bold text-orange-400">{peakMonth} <span className="text-xs text-orange-400/50">({maxVolume.toLocaleString('id-ID')} Ton)</span></div>
            </div>
          </div>

          <div className="glass-card p-5">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                  Proyeksi: {result.commodity}
                </h3>
                <p className="text-xs text-[var(--color-text-muted)]">Rata-rata: {result.average_volume_tons} Ton/bulan</p>
              </div>
            </div>
            
            <div className="w-full h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.forecast_data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.1)" />
                  <XAxis 
                    dataKey="month" 
                    tick={{ fontSize: 10, fill: "var(--color-text-muted)" }} 
                    axisLine={false} 
                    tickLine={false} 
                  />
                  <YAxis 
                    tick={{ fontSize: 10, fill: "var(--color-text-muted)" }} 
                    axisLine={false} 
                    tickLine={false} 
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                  <ReferenceLine y={result.average_volume_tons} stroke="var(--color-text-muted)" strokeDasharray="3 3" />
                  <Bar 
                    dataKey="predicted_volume_tons" 
                    radius={[4, 4, 0, 0]}
                  >
                    {
                      result.forecast_data.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.is_spike ? "var(--color-error)" : "var(--color-primary)"} 
                        />
                      ))
                    }
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4 flex items-center gap-2">
              <span>💡</span> AI Strategic Actionable Recommendations
            </h3>
            <div className="space-y-3">
              {result.recommendations.map((rec, idx) => (
                <div key={idx} className="flex gap-3 items-start p-3.5 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)]">
                  <span className="text-xl leading-none mt-0.5">
                    {rec.includes("Waspada") || rec.includes("Prioritaskan") ? "⚠️" : "✅"}
                  </span>
                  <p className="text-xs font-medium text-[var(--color-text)] leading-relaxed">
                    {rec}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
