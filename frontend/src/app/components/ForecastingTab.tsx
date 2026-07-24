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

  return (
    <div className="animate-fade-in-up">
      {/* Form Section */}
      <div className="glass-card p-6 mb-6">
        <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-5">
          Parameter Prediksi AI
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className="text-xs text-[var(--color-text-muted)] mb-1.5 block">Komoditas Logistik</label>
            <input 
              className="input-field" 
              placeholder="Contoh: Kopi Liwa, Pisang, Lada" 
              value={commodity} 
              onChange={(e) => setCommodity(e.target.value)} 
            />
          </div>
          <div>
            <label className="text-xs text-[var(--color-text-muted)] mb-1.5 block">Rentang Waktu (Bulan ke Depan)</label>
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
        </div>
        
        <div className="mt-5">
          <button className="btn-primary w-full sm:w-auto" onClick={handleSubmit} disabled={loading}>
            {loading ? "Menganalisis..." : "📈 Prediksi Demand"}
          </button>
        </div>
      </div>

      {loading && <LoadingSpinner text="AI sedang menganalisis tren historis & forecasting..." />}

      {/* Result Section */}
      {result && (
        <div className="animate-fade-in-up space-y-6">
          <div className="glass-card p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                  Proyeksi Volume: {result.commodity}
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

          <div className="glass-card p-6">
            <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4">
              💡 AI Recommendations
            </h3>
            <div className="space-y-3">
              {result.recommendations.map((rec, idx) => (
                <div key={idx} className="flex gap-3 items-start p-4 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)]">
                  <span className="text-xl leading-none mt-0.5">
                    {rec.includes("Waspada") || rec.includes("Prioritaskan") ? "⚠️" : "✅"}
                  </span>
                  <p className="text-sm font-medium text-[var(--color-text)]">
                    {rec}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
