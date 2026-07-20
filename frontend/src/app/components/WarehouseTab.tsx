"use client";

import { useState } from "react";
import LoadingSpinner from "./LoadingSpinner";

const API_BASE = "http://localhost:5000/api/v1";

interface CargoItem {
  name: string;
  qty: string;
  size: string;
  weight_kg: string;
}

interface RackAllocation {
  item: string;
  qty: number;
  assigned_rack: string;
  zone: string;
}

interface WarehouseResult {
  rack_allocation: RackAllocation[];
  space_utilization_pct: number;
  total_racks_used: number;
  remaining_capacity_pct: number;
}

const EMPTY_ITEM = (): CargoItem => ({ name: "", qty: "", size: "small", weight_kg: "" });

const ZONE_COLORS: Record<string, string> = {
  "Heavy Load": "bg-red-500/10 text-red-400 border-red-500/20",
  "Medium Load": "bg-amber-500/10 text-amber-400 border-amber-500/20",
  "Light Load": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
};

export default function WarehouseTab({ onError }: { onError: (msg: string) => void }) {
  const [dims, setDims] = useState({ length_m: "20", width_m: "15", height_m: "6" });
  const [items, setItems] = useState<CargoItem[]>([
    { name: "Karton Elektronik", qty: "100", size: "medium", weight_kg: "12" },
    { name: "Pallet Beras", qty: "20", size: "large", weight_kg: "50" },
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WarehouseResult | null>(null);

  const addItem = () => setItems([...items, EMPTY_ITEM()]);
  const removeItem = (idx: number) => setItems(items.filter((_, i) => i !== idx));
  const updateItem = (idx: number, field: keyof CargoItem, value: string) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], [field]: value };
    setItems(updated);
  };

  const handleSubmit = async () => {
    if (items.length < 1) { onError("Minimal 1 item kargo diperlukan."); return; }

    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(`${API_BASE}/warehouse/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouse_dim: {
            length_m: parseFloat(dims.length_m),
            width_m: parseFloat(dims.width_m),
            height_m: parseFloat(dims.height_m),
          },
          items: items.map((item) => ({
            name: item.name,
            qty: parseInt(item.qty),
            size: item.size,
            weight_kg: parseFloat(item.weight_kg),
          })),
        }),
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

  return (
    <div className="animate-fade-in-up">
      {/* --- FORM --- */}
      <div className="glass-card p-6 mb-6">
        <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-5">
          Input Data Gudang
        </h3>

        {/* Dimensions */}
        <div className="mb-5">
          <label className="text-xs text-[var(--color-text-muted)] mb-1.5 block">Dimensi Gudang (meter)</label>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <span className="text-[10px] text-[var(--color-text-muted)] block mb-1">Panjang</span>
              <input className="input-field" placeholder="P" value={dims.length_m} onChange={(e) => setDims({ ...dims, length_m: e.target.value })} />
            </div>
            <div>
              <span className="text-[10px] text-[var(--color-text-muted)] block mb-1">Lebar</span>
              <input className="input-field" placeholder="L" value={dims.width_m} onChange={(e) => setDims({ ...dims, width_m: e.target.value })} />
            </div>
            <div>
              <span className="text-[10px] text-[var(--color-text-muted)] block mb-1">Tinggi</span>
              <input className="input-field" placeholder="T" value={dims.height_m} onChange={(e) => setDims({ ...dims, height_m: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-[var(--color-text-muted)]">Daftar Kargo ({items.length})</label>
            <button className="btn-secondary" onClick={addItem}>+ Tambah Barang</button>
          </div>
          <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_0.5fr_0.6fr_0.5fr_auto] gap-2 items-center">
                <input className="input-field" placeholder="Nama item" value={item.name} onChange={(e) => updateItem(idx, "name", e.target.value)} />
                <input className="input-field" placeholder="Qty" type="number" value={item.qty} onChange={(e) => updateItem(idx, "qty", e.target.value)} />
                <select className="input-field" value={item.size} onChange={(e) => updateItem(idx, "size", e.target.value)}>
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </select>
                <input className="input-field" placeholder="Kg" type="number" value={item.weight_kg} onChange={(e) => updateItem(idx, "weight_kg", e.target.value)} />
                <button className="btn-danger" onClick={() => removeItem(idx)}>&times;</button>
              </div>
            ))}
          </div>
        </div>

        <button className="btn-primary w-full sm:w-auto" onClick={handleSubmit} disabled={loading}>
          {loading ? "Menganalisis..." : "\u{1F4E6} Analisis Ruang Gudang"}
        </button>
      </div>

      {/* --- LOADING --- */}
      {loading && <LoadingSpinner text="Menganalisis tata letak gudang dengan AI..." />}

      {/* --- RESULT --- */}
      {result && (
        <div className="animate-fade-in-up space-y-6">
          {/* Utilization Bar */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Utilisasi Ruang
              </h3>
              <span className="text-2xl font-bold text-[var(--color-primary-light)]">
                {result.space_utilization_pct}%
              </span>
            </div>
            <div className="progress-bar-track">
              <div className="progress-bar-fill" style={{ width: `${Math.min(result.space_utilization_pct, 100)}%` }} />
            </div>
            <div className="flex justify-between mt-3 text-xs text-[var(--color-text-muted)]">
              <span>{result.total_racks_used} rak digunakan</span>
              <span>{result.remaining_capacity_pct}% sisa kapasitas</span>
            </div>
          </div>

          {/* Allocation Table */}
          <div className="glass-card p-6">
            <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4">
              Alokasi Rak
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="text-left py-3 px-3 text-xs font-medium text-[var(--color-text-muted)] uppercase">Item</th>
                    <th className="text-left py-3 px-3 text-xs font-medium text-[var(--color-text-muted)] uppercase">Qty</th>
                    <th className="text-left py-3 px-3 text-xs font-medium text-[var(--color-text-muted)] uppercase">Rak</th>
                    <th className="text-left py-3 px-3 text-xs font-medium text-[var(--color-text-muted)] uppercase">Zona</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rack_allocation.map((alloc, idx) => (
                    <tr key={idx} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-hover)] transition-colors">
                      <td className="py-3 px-3 font-medium text-[var(--color-text)]">{alloc.item}</td>
                      <td className="py-3 px-3 text-[var(--color-text-secondary)]">{alloc.qty}</td>
                      <td className="py-3 px-3 text-[var(--color-primary-light)] font-mono text-xs">{alloc.assigned_rack}</td>
                      <td className="py-3 px-3">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium border ${ZONE_COLORS[alloc.zone] || "bg-gray-500/10 text-gray-400"}`}>
                          {alloc.zone}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
