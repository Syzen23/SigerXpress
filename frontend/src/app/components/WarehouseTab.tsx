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
  rack_grid: { id: string; zone: string }[][];
}

const EMPTY_ITEM = (): CargoItem => ({ name: "", qty: "", size: "small", weight_kg: "" });

const SIMULATION_SCENARIOS = [
  {
    name: "Skenario 1: Kargo Ringan (Kapasitas Sisa Banyak)",
    dims: { length_m: "10", width_m: "10", height_m: "2" },
    items: [
      { name: "Karton Elektronik", qty: "100", size: "small", weight_kg: "5" }
    ]
  },
  {
    name: "Skenario 2: Gudang Penuh (Kargo Ringan)",
    dims: { length_m: "10", width_m: "10", height_m: "2" },
    items: [
      { name: "Dokumen Kurir", qty: "1272", size: "small", weight_kg: "2" }
    ]
  },
  {
    name: "Skenario 3: Kargo Ringan & Sedang",
    dims: { length_m: "10", width_m: "10", height_m: "2" },
    items: [
      { name: "Karton Elektronik", qty: "500", size: "small", weight_kg: "5" },
      { name: "Sparepart Motor", qty: "150", size: "medium", weight_kg: "25" }
    ]
  },
  {
    name: "Skenario 4: Kargo Ringan, Sedang & Berat",
    dims: { length_m: "10", width_m: "10", height_m: "2" },
    items: [
      { name: "Karton Elektronik", qty: "300", size: "small", weight_kg: "10" },
      { name: "Sparepart Motor", qty: "100", size: "medium", weight_kg: "30" },
      { name: "Pallet Semen", qty: "30", size: "large", weight_kg: "60" }
    ]
  }
];

const ZONE_COLORS: Record<string, string> = {
  "Heavy Load": "bg-red-500/10 text-red-400 border-red-500/20",
  "Medium Load": "bg-amber-500/10 text-amber-400 border-amber-500/20",
  "Light Load": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
};

const ZONE_LABELS: Record<string, string> = {
  "Heavy Load": "BEBAN BERAT (BAWAH)",
  "Medium Load": "BEBAN SEDANG (TENGAH)",
  "Light Load": "CEPAT KELUAR (DEPAN)",
};

export default function WarehouseTab({ onError }: { onError: (msg: string) => void }) {
  const [dims, setDims] = useState({ length_m: "10", width_m: "10", height_m: "2" });
  const [items, setItems] = useState<CargoItem[]>([
    { name: "Karton Elektronik", qty: "100", size: "small", weight_kg: "5" }
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WarehouseResult | null>(null);
  const [activeTab, setActiveTab] = useState<"grid" | "table">("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const ROWS_PER_PAGE = 10;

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
    setCurrentPage(1);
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

 let gridTooltips: Record<string, string> = {};
  if (result && result.rack_grid) {
    const racksMap: Record<string, { zone: string; items: RackAllocation[] }> = {};
    result.rack_allocation.forEach(alloc => {
      if (!racksMap[alloc.assigned_rack]) {
        // Find highest priority zone if mixed (Heavy > Medium > Light)
        racksMap[alloc.assigned_rack] = { zone: alloc.zone, items: [] };
      }
      // If a heavier item enters the same rack, upgrade its zone visually
      if (alloc.zone === "Heavy Load") racksMap[alloc.assigned_rack].zone = "Heavy Load";
      else if (alloc.zone === "Medium Load" && racksMap[alloc.assigned_rack].zone !== "Heavy Load") racksMap[alloc.assigned_rack].zone = "Medium Load";
      
      racksMap[alloc.assigned_rack].items.push(alloc);
    });


    result.rack_grid.forEach(row => {
      row.forEach(cell => {
        if (cell.zone !== "empty") {
          const rId = cell.id;
          const data = racksMap[rId];
          if (data) {
            const itemsList = data.items.map(i => `• ${i.qty}x ${i.item}`).join("\n");
            gridTooltips[rId] = `${rId}\n${itemsList}`;
          } else {
            gridTooltips[rId] = rId;
          }
        }
      });
    });
  }

  if (loading) {
    return <LoadingSpinner text="Menganalisis Spasial Gudang..." />;
  }

  const usedRacks = result?.total_racks_used || 0;
  const remCapPct = result?.remaining_capacity_pct || 0;

  return (
    <div className="animate-fade-in-up">
      <div className="grid grid-cols-1 lg:grid-cols-[40%_1fr] gap-6 mb-6">
        <div className="glass-card p-6 flex flex-col h-full">
          <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-5">
            Input Data Gudang
          </h3>

          <div className="mb-6 p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <label className="text-xs font-bold text-[var(--color-primary-light)] uppercase tracking-wider block mb-2">
              🧪 Simulasi Skenario Demo
            </label>
            <select
              className="text-xs bg-gray-900 border border-gray-700 text-white rounded p-2 outline-none w-full cursor-pointer font-semibold"
              onChange={(e) => {
                if (!e.target.value) return;
                setResult(null);
                const scenario = SIMULATION_SCENARIOS[parseInt(e.target.value)];
                setDims(scenario.dims);
                setItems(scenario.items);
              }}
              defaultValue=""
            >
              <option value="" disabled className="bg-gray-900 text-gray-400">-- Pilih Skenario Simulasi Gudang --</option>
              {SIMULATION_SCENARIOS.map((sc, i) => (
                <option key={i} value={i} className="bg-gray-900 text-white">{sc.name}</option>
              ))}
            </select>
          </div>

          <div className="mb-5">
            <label className="text-xs text-[var(--color-text-muted)] block mb-2">Dimensi Gudang (meter)</label>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">Panjang</label>
                <input className="input-field" placeholder="P" value={dims.length_m} onChange={(e) => setDims({ ...dims, length_m: e.target.value })} />
              </div>
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">Lebar</label>
                <input className="input-field" placeholder="L" value={dims.width_m} onChange={(e) => setDims({ ...dims, width_m: e.target.value })} />
              </div>
              <div>
                <label className="text-[10px] text-gray-500 block mb-1">Tinggi</label>
                <input className="input-field" placeholder="T" value={dims.height_m} onChange={(e) => setDims({ ...dims, height_m: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="mb-5 flex-1">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-[var(--color-text-muted)]">Daftar Kargo ({items.length})</label>
              <button className="btn-secondary" onClick={addItem}>+ Tambah Barang</button>
            </div>
            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {items.map((item, idx) => (
                <div key={idx} className="flex flex-col gap-2 p-3 bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)]">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium text-[var(--color-text-secondary)]">Kargo {idx + 1}</span>
                    <button className="text-red-500 hover:text-red-400 text-lg leading-none" onClick={() => removeItem(idx)} title="Hapus">&times;</button>
                  </div>
                  <input className="input-field !py-1.5" placeholder="Nama Kargo" value={item.name} onChange={(e) => updateItem(idx, "name", e.target.value)} />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-[var(--color-text-muted)]">Jumlah (Qty)</label>
                      <input className="input-field !py-1.5" placeholder="Qty" value={item.qty} onChange={(e) => updateItem(idx, "qty", e.target.value)} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-[var(--color-text-muted)]">Ukuran</label>
                      <select 
                        className="input-field !py-1.5 text-xs" 
                        value={item.size} 
                        onChange={(e) => updateItem(idx, "size", e.target.value)}
                      >
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-[var(--color-text-muted)]">Berat (Kg)</label>
                      <input className="input-field !py-1.5" placeholder="Kg" value={item.weight_kg} onChange={(e) => updateItem(idx, "weight_kg", e.target.value)} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button onClick={handleSubmit} disabled={loading} className="btn-primary w-full sm:w-auto mt-auto flex items-center justify-center gap-2">
            {loading ? "Menganalisis..." : "\u{1F4E6} Analisis Ruang Gudang"}
          </button>
        </div>

        {/* --- HASIL --- */}
        <div className="flex flex-col gap-6 h-full">
          {!result && !loading && (
            <div className="glass-card p-6 flex flex-col items-center justify-center h-full min-h-[500px] text-gray-500 text-sm text-center">
              <div className="text-4xl mb-4 opacity-50">🏢</div>
              <p>Belum ada analisis.<br/>Silakan pilih skenario dan klik Analisis Ruang Gudang di sebelah kiri.</p>
            </div>
          )}

          {result && (
            <>
              {/* TOP ROW: UTILISASI RUANG */}
              <div className="glass-card p-6">
                <div className="flex justify-between items-end mb-4">
                  <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                    Utilisasi Ruang
                  </h3>
                  <div className="text-3xl font-bold text-[var(--color-primary-light)]">{result.space_utilization_pct}%</div>
                </div>
                <div className="w-full bg-black/40 rounded-full h-3 mb-2 border border-white/10 overflow-hidden shadow-inner">
                  <div className="bg-[var(--color-primary-light)] h-3 rounded-full transition-all duration-1000 shadow-[0_0_10px_var(--color-primary-light)]" style={{ width: `${Math.min(result.space_utilization_pct, 100)}%` }}></div>
                </div>
                <div className="flex justify-between text-xs text-white/40">
                  <span>{usedRacks} rak digunakan</span>
                  <span>{remCapPct}% sisa kapasitas</span>
                </div>
              </div>

              {/* TABS */}
              <div className="flex bg-black/40 rounded-lg p-1.5 border border-white/5 shadow-inner">
                <button 
                  onClick={() => setActiveTab('grid')}
                  className={`flex-1 py-2 text-xs font-semibold rounded transition-all ${activeTab === 'grid' ? 'bg-[var(--color-primary-light)] text-black shadow-md' : 'text-white/50 hover:text-white hover:bg-white/5'}`}
                >
                  🧩 Peta Grid Spasial
                </button>
                <button 
                  onClick={() => setActiveTab('table')}
                  className={`flex-1 py-2 text-xs font-semibold rounded transition-all ${activeTab === 'table' ? 'bg-white/10 text-white shadow-md' : 'text-white/50 hover:text-white hover:bg-white/5'}`}
                >
                  📋 Detail Alokasi Rak
                </button>
              </div>

              {/* CONTENT AREA */}
              <div className="glass-card p-6 flex-1 flex flex-col min-h-[400px]">
                {activeTab === 'grid' && (
                  <div className="animate-fade-in-up flex flex-col h-full">
                    <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider text-center mb-6">
                      Visualisasi Tata Letak Rak
                    </h3>
                    
                    <div className="relative border-2 border-dashed border-white/10 p-6 sm:p-8 rounded-xl bg-black/30 flex-1 flex flex-col">
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-6 border-b-2 border-[var(--color-primary-light)]/40 flex items-end justify-center pb-1 bg-black/50 rounded-b-lg shadow-lg">
                        <span className="text-[10px] text-[var(--color-primary-light)] uppercase tracking-widest font-bold">Pintu Keluar / Masuk Utama</span>
                      </div>
                      
                      <div className="mt-8 overflow-y-auto custom-scrollbar flex-1 w-full">
                        <div className="flex flex-wrap justify-center gap-2 lg:gap-3 p-2">
                          {result.rack_grid.flat().map((cell, idx) => {
                            let bgClass = "bg-gray-800 border-gray-700 text-gray-600";
                            if (cell.zone === "empty") bgClass = "bg-transparent border-dashed border-white/10 text-white/10 pointer-events-none";
                            else if (cell.zone === "fast_dispatch") bgClass = "bg-cyan-500/20 border-cyan-500/50 text-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.3)]";
                            else if (cell.zone === "heavy_zone") bgClass = "bg-red-500/20 border-red-500/50 text-red-400";
                            else if (cell.zone === "standard") bgClass = "bg-amber-500/20 border-amber-500/50 text-amber-400";
                            
                            const tooltipText = gridTooltips[cell.id] || "";

                            return (
                              <div 
                                key={idx} 
                                className={`w-[32px] h-[32px] sm:w-[36px] sm:h-[36px] rounded-md border flex items-center justify-center text-[10px] sm:text-xs font-bold transition-all ${cell.zone !== 'empty' ? 'hover:scale-110 hover:-translate-y-1 hover:z-10 cursor-help hover:shadow-lg' : ''} ${bgClass}`}
                                title={cell.zone !== 'empty' ? tooltipText : ''}
                              >
                                {cell.zone === "empty" ? "" : (idx + 1)}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-6 flex flex-wrap gap-4 sm:gap-6 justify-center text-[11px] font-medium text-white/50 bg-black/40 px-6 py-3 rounded-full border border-white/5 shadow-inner">
                      <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded bg-cyan-500/30 border border-cyan-500/50 shadow-[0_0_5px_rgba(6,182,212,0.3)]"></div> Fast Dispatch (Depan)</div>
                      <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded bg-amber-500/30 border border-amber-500/50"></div> Standar (Tengah)</div>
                      <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded bg-red-500/30 border border-red-500/50"></div> Heavy Load (Bawah)</div>
                      <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded bg-transparent border border-dashed border-white/20"></div> Kosong</div>
                    </div>
                  </div>
                )}

                {activeTab === 'table' && (
                  <div className="animate-fade-in-up flex flex-col h-full">
                    <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4 text-center">
                      Tabel Detail Alokasi Rak
                    </h3>
                    <div className="overflow-auto flex-1 custom-scrollbar border border-white/10 rounded-lg bg-black/20">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-gray-900/90 backdrop-blur shadow-sm z-10">
                          <tr className="border-b border-white/10">
                            <th className="text-left py-4 px-5 text-xs font-bold text-white/70 uppercase whitespace-nowrap">Item Kargo</th>
                            <th className="text-left py-4 px-5 text-xs font-bold text-white/70 uppercase">Qty</th>
                            <th className="text-left py-4 px-5 text-xs font-bold text-white/70 uppercase">No. Rak</th>
                            <th className="text-left py-4 px-5 text-xs font-bold text-white/70 uppercase">Zona</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
                            const paginatedData = result.rack_allocation.slice(startIndex, startIndex + ROWS_PER_PAGE);
                            return paginatedData.map((alloc, idx) => (
                              <tr key={idx} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                                <td className="py-3 px-5 font-medium text-white/90 whitespace-nowrap">{alloc.item}</td>
                                <td className="py-3 px-5 text-white/50">{alloc.qty}</td>
                                <td className="py-3 px-5 text-[var(--color-primary-light)] font-mono text-xs whitespace-nowrap">{alloc.assigned_rack}</td>
                                <td className="py-3 px-5 whitespace-nowrap">
                                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider border ${ZONE_COLORS[alloc.zone] || "bg-gray-500/10 text-gray-400 border-gray-500/20"}`}>
                                    {ZONE_LABELS[alloc.zone] || alloc.zone}
                                  </span>
                                </td>
                              </tr>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                    
                    <div className="flex justify-between items-center mt-4 bg-black/20 p-3 rounded-lg border border-white/5">
                      <span className="text-xs text-white/50">
                        Menampilkan {result.rack_allocation.length === 0 ? 0 : (currentPage - 1) * ROWS_PER_PAGE + 1} - {Math.min(currentPage * ROWS_PER_PAGE, result.rack_allocation.length)} dari {result.rack_allocation.length} data
                      </span>
                      <div className="flex gap-2">
                        <button 
                          className="btn-secondary !py-1 !px-3 !text-xs disabled:opacity-50"
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                        >
                          &larr; Prev
                        </button>
                        <button 
                          className="btn-secondary !py-1 !px-3 !text-xs disabled:opacity-50"
                          onClick={() => setCurrentPage(p => p + 1)}
                          disabled={currentPage * ROWS_PER_PAGE >= result.rack_allocation.length}
                        >
                          Next &rarr;
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
