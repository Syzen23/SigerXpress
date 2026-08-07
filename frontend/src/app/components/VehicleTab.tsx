"use client";

import { useState } from "react";
import LoadingSpinner from "./LoadingSpinner";

const API_BASE = "http://localhost:5000/api/v1";

interface VehicleInput {
  name: string;
  type: string;
  max_weight_kg: string;
}

interface CargoInput {
  name: string;
  type: string;
  weight_kg: string;
}

interface MatchItem {
  cargo: string;
  assigned_vehicle: string;
  status: string;
  match_score: number;
  reason: string;
}

interface MatchResult {
  matches: MatchItem[];
  unmatched_cargo: string[];
  fleet_utilization_pct: number;
}

const VEHICLE_TYPES = [
  { value: "refrigerated", label: "Truk Pendingin" },
  { value: "box", label: "Box Truck" },
  { value: "motorcycle", label: "Motor Kurir" },
  { value: "pickup", label: "Pickup" },
  { value: "trailer", label: "Trailer" },
];

const CARGO_TYPES = [
  { value: "frozen", label: "Beku (Sensitif Suhu / Pangan)" },
  { value: "perishable", label: "Mudah Busuk (Sensitif / Pangan)" },
  { value: "fragile", label: "Rapuh (Non-Pangan)" },
  { value: "hazardous", label: "Berbahaya/Kimia (Non-Pangan)" },
  { value: "standard", label: "Standar (Non-Pangan)" },
];

const SIMULATION_SCENARIOS = [
  {
    name: "Skenario 1: Pengiriman Makanan Beku (Cold Chain)",
    vehicles: [
      { name: "Truk Pendingin Alpha", type: "refrigerated", max_weight_kg: "5000" },
      { name: "Truk Pendingin Beta", type: "refrigerated", max_weight_kg: "3000" },
      { name: "Motor Kurir Gamma", type: "motorcycle", max_weight_kg: "50" },
    ],
    cargo: [
      { name: "Ikan Beku", type: "frozen", weight_kg: "2000" },
      { name: "Daging Sapi", type: "frozen", weight_kg: "1500" },
      { name: "Dokumen Pengiriman", type: "standard", weight_kg: "5" },
    ],
  },
  {
    name: "Skenario 2: Distribusi Elektronik & Dokumen",
    vehicles: [
      { name: "Box Truck Delta", type: "box", max_weight_kg: "3000" },
      { name: "Motor Kurir Epsilon", type: "motorcycle", max_weight_kg: "50" },
      { name: "Motor Kurir Zeta", type: "motorcycle", max_weight_kg: "30" },
    ],
    cargo: [
      { name: "TV LED 55 Inch", type: "fragile", weight_kg: "500" },
      { name: "Laptop & Aksesoris", type: "fragile", weight_kg: "200" },
      { name: "Surat Kontrak", type: "standard", weight_kg: "3" },
      { name: "Faktur & Invoice", type: "standard", weight_kg: "2" },
    ],
  },
  {
    name: "Skenario 3: Logistik Campuran (Semua Jenis)",
    vehicles: [
      { name: "Truk Pendingin Eta", type: "refrigerated", max_weight_kg: "5000" },
      { name: "Box Truck Theta", type: "box", max_weight_kg: "3000" },
      { name: "Pickup Iota", type: "pickup", max_weight_kg: "1500" },
      { name: "Motor Kurir Kappa", type: "motorcycle", max_weight_kg: "50" },
      { name: "Motor Kurir Lambda", type: "motorcycle", max_weight_kg: "30" },
    ],
    cargo: [
      { name: "Udang Beku", type: "frozen", weight_kg: "1800" },
      { name: "Karton Elektronik", type: "fragile", weight_kg: "800" },
      { name: "Cat Industri", type: "hazardous", weight_kg: "600" },
      { name: "Paket Reguler", type: "standard", weight_kg: "400" },
      { name: "Dokumen Legal", type: "standard", weight_kg: "5" },
    ],
  },
  {
    name: "Skenario 4: Overload (Kargo Melebihi Armada)",
    vehicles: [
      { name: "Box Truck Mu", type: "box", max_weight_kg: "1000" },
      { name: "Motor Kurir Nu", type: "motorcycle", max_weight_kg: "50" },
    ],
    cargo: [
      { name: "Mesin Pabrik", type: "standard", weight_kg: "3000" },
      { name: "Bahan Kimia", type: "hazardous", weight_kg: "500" },
      { name: "Surat Penting", type: "standard", weight_kg: "5" },
    ],
  },
  {
    name: "Skenario 5: Bahaya Kontaminasi Silang (Pangan vs Kimia)",
    vehicles: [
      { name: "Box Truck Bersama", type: "box", max_weight_kg: "2000" },
    ],
    cargo: [
      { name: "Keripik Pisang & Beras", type: "dry_food", weight_kg: "500" },
      { name: "Pupuk Kimia Pertanian", type: "hazardous", weight_kg: "800" },
      { name: "Kopi Kemasan UKM", type: "dry_food", weight_kg: "200" },
    ],
  },
];

const SCORE_COLOR = (score: number) => {
  if (score >= 0.9) return "text-emerald-400";
  if (score >= 0.7) return "text-amber-400";
  if (score >= 0.4) return "text-orange-400";
  return "text-red-400";
};

const SCORE_BG = (score: number) => {
  if (score >= 0.9) return "bg-emerald-500/10 border-emerald-500/20";
  if (score >= 0.7) return "bg-amber-500/10 border-amber-500/20";
  if (score >= 0.4) return "bg-orange-500/10 border-orange-500/20";
  return "bg-red-500/10 border-red-500/20";
};

const VEHICLE_ICON: Record<string, string> = {
  refrigerated: "🧊",
  box: "📦",
  motorcycle: "🏍️",
  pickup: "🛻",
  trailer: "🚛",
};

export default function VehicleTab({ onError }: { onError: (msg: string) => void }) {
  const [vehicles, setVehicles] = useState<VehicleInput[]>([
    { name: "Truk Pendingin Alpha", type: "refrigerated", max_weight_kg: "5000" },
    { name: "Box Truck Beta", type: "box", max_weight_kg: "3000" },
    { name: "Motor Kurir Gamma", type: "motorcycle", max_weight_kg: "50" },
  ]);
  const [cargo, setCargo] = useState<CargoInput[]>([
    { name: "Ikan Beku", type: "frozen", weight_kg: "2000" },
    { name: "TV LED", type: "fragile", weight_kg: "500" },
    { name: "Dokumen", type: "standard", weight_kg: "5" },
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MatchResult | null>(null);

  const addVehicle = () => setVehicles([...vehicles, { name: "", type: "box", max_weight_kg: "" }]);
  const removeVehicle = (idx: number) => setVehicles(vehicles.filter((_, i) => i !== idx));
  const updateVehicle = (idx: number, field: keyof VehicleInput, value: string) => {
    const updated = [...vehicles];
    updated[idx] = { ...updated[idx], [field]: value };
    setVehicles(updated);
  };

  const addCargo = () => setCargo([...cargo, { name: "", type: "standard", weight_kg: "" }]);
  const removeCargo = (idx: number) => setCargo(cargo.filter((_, i) => i !== idx));
  const updateCargo = (idx: number, field: keyof CargoInput, value: string) => {
    const updated = [...cargo];
    updated[idx] = { ...updated[idx], [field]: value };
    setCargo(updated);
  };

  const handleSubmit = async () => {
    if (vehicles.length < 1) { onError("Minimal 1 kendaraan diperlukan."); return; }
    if (cargo.length < 1) { onError("Minimal 1 kargo diperlukan."); return; }

    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(`${API_BASE}/vehicle/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicles: vehicles.map((v) => ({
            name: v.name,
            type: v.type,
            max_weight_kg: parseFloat(v.max_weight_kg),
          })),
          cargo: cargo.map((c) => ({
            name: c.name,
            type: c.type,
            weight_kg: parseFloat(c.weight_kg),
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* ===================== KOLOM KIRI: FORM INPUT ===================== */}
        <div className="glass-card p-6 flex flex-col h-full">
          <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-5">
            Input Armada & Kargo
          </h3>

          {/* Scenario Selector */}
          <div className="mb-6 p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]">
            <label className="text-xs font-bold text-[var(--color-primary-light)] uppercase tracking-wider block mb-2">
              🧪 Simulasi Skenario Demo
            </label>
            <select
              className="text-xs bg-gray-900 border border-gray-700 text-white rounded p-2 outline-none w-full cursor-pointer font-semibold"
              onChange={(e) => {
                if (!e.target.value) return;
                setResult(null);
                const sc = SIMULATION_SCENARIOS[parseInt(e.target.value)];
                setVehicles(sc.vehicles);
                setCargo(sc.cargo);
              }}
              defaultValue=""
            >
              <option value="" disabled className="bg-gray-900 text-gray-400">-- Pilih Skenario Simulasi --</option>
              {SIMULATION_SCENARIOS.map((sc, i) => (
                <option key={i} value={i} className="bg-gray-900 text-white">{sc.name}</option>
              ))}
            </select>
          </div>

          {/* Vehicles Section */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-[var(--color-text-muted)]">Armada Kendaraan ({vehicles.length})</label>
              <button className="btn-secondary" onClick={addVehicle}>+ Tambah Armada</button>
            </div>
            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
              {vehicles.map((v, idx) => (
                <div key={idx} className="flex flex-col gap-2 p-3 bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)]">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium text-[var(--color-text-secondary)]">Armada {idx + 1}</span>
                    <button className="text-red-500 hover:text-red-400 text-lg leading-none" onClick={() => removeVehicle(idx)} title="Hapus">&times;</button>
                  </div>
                  <input className="input-field !py-1.5" placeholder="Nama kendaraan" value={v.name} onChange={(e) => updateVehicle(idx, "name", e.target.value)} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-[var(--color-text-muted)]">Tipe Kendaraan</label>
                      <select className="input-field !py-1.5 text-xs" value={v.type} onChange={(e) => updateVehicle(idx, "type", e.target.value)}>
                        {VEHICLE_TYPES.map((vt) => (
                          <option key={vt.value} value={vt.value}>{vt.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-[var(--color-text-muted)]">Maks Berat (Kg)</label>
                      <input className="input-field !py-1.5" placeholder="Kg" value={v.max_weight_kg} onChange={(e) => updateVehicle(idx, "max_weight_kg", e.target.value)} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cargo Section */}
          <div className="mb-5 flex-1">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-[var(--color-text-muted)]">Daftar Kargo ({cargo.length})</label>
              <button className="btn-secondary" onClick={addCargo}>+ Tambah Kargo</button>
            </div>
            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
              {cargo.map((c, idx) => (
                <div key={idx} className="flex flex-col gap-2 p-3 bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)]">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium text-[var(--color-text-secondary)]">Kargo {idx + 1}</span>
                    <button className="text-red-500 hover:text-red-400 text-lg leading-none" onClick={() => removeCargo(idx)} title="Hapus">&times;</button>
                  </div>
                  <input className="input-field !py-1.5" placeholder="Nama kargo" value={c.name} onChange={(e) => updateCargo(idx, "name", e.target.value)} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-[var(--color-text-muted)]">Jenis Kargo</label>
                      <select className="input-field !py-1.5 text-xs" value={c.type} onChange={(e) => updateCargo(idx, "type", e.target.value)}>
                        {CARGO_TYPES.map((ct) => (
                          <option key={ct.value} value={ct.value}>{ct.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] text-[var(--color-text-muted)]">Berat (Kg)</label>
                      <input className="input-field !py-1.5" placeholder="Kg" value={c.weight_kg} onChange={(e) => updateCargo(idx, "weight_kg", e.target.value)} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button className="btn-primary w-full sm:w-auto mt-auto flex items-center justify-center gap-2" onClick={handleSubmit} disabled={loading}>
            {loading ? "Mencocokkan..." : "\u{1F69B} Jodohkan Armada & Kargo"}
          </button>
        </div>

        {/* ===================== KOLOM KANAN: DASHBOARD HASIL ===================== */}
        <div className="flex flex-col gap-6 h-full">
          {/* Loading */}
          {loading && <LoadingSpinner text="Mencocokkan armada dengan kargo menggunakan AI..." />}

          {/* Empty State */}
          {!result && !loading && (
            <div className="glass-card p-6 flex flex-col items-center justify-center h-full min-h-[500px] text-gray-500 text-sm text-center">
              <div className="text-4xl mb-4 opacity-50">🚛</div>
              <p>Belum ada analisis.<br/>Silakan pilih skenario dan klik Jodohkan Armada & Kargo di sebelah kiri.</p>
            </div>
          )}

          {result && (
            <>
              {/* KPI: Fleet Utilization */}
              <div className="glass-card p-6">
                <div className="flex justify-between items-end mb-4">
                  <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                    Utilisasi Armada
                  </h3>
                  <div className="text-3xl font-bold text-[var(--color-primary-light)]">{result.fleet_utilization_pct}%</div>
                </div>
                <div className="w-full bg-black/40 rounded-full h-3 mb-2 border border-white/10 overflow-hidden shadow-inner">
                  <div className="bg-[var(--color-primary-light)] h-3 rounded-full transition-all duration-1000 shadow-[0_0_10px_var(--color-primary-light)]" style={{ width: `${Math.min(result.fleet_utilization_pct, 100)}%` }}></div>
                </div>
                <div className="flex justify-between text-xs text-white/40">
                  <span>{result.matches.filter(m => m.status === "Matched").length} kargo teralokasi</span>
                  <span>{result.unmatched_cargo.length > 0 ? `${result.unmatched_cargo.length} kargo gagal` : "Semua kargo terpenuhi"}</span>
                </div>
              </div>

              {/* Match Result Cards */}
              <div className="glass-card p-6 flex-1">
                <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4 text-center">
                  Rekomendasi Pencocokan AI
                </h3>
                <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                  {result.matches.map((match, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border transition-all hover:scale-[1.01] ${
                        match.status === "Matched" ? SCORE_BG(match.match_score) : "bg-red-500/10 border-red-500/30"
                      }`}
                      style={{ animationDelay: `${idx * 80}ms` }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{match.cargo}</p>
                          {match.status === "Matched" ? (
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="text-xs text-white/30">→</span>
                              <span className="text-xs font-medium text-[var(--color-primary-light)]">{match.assigned_vehicle}</span>
                            </div>
                          ) : (
                            <p className="text-xs text-red-400 mt-1">Tidak ada kendaraan yang cocok</p>
                          )}
                        </div>
                        <div className="flex flex-col items-end ml-3 shrink-0">
                          <span className={`text-lg font-bold ${SCORE_COLOR(match.match_score)}`}>
                            {(match.match_score * 100).toFixed(0)}%
                          </span>
                          <span className={`text-[10px] uppercase font-bold tracking-wider mt-0.5 px-2 py-0.5 rounded-full ${
                            match.status === "Matched"
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : "bg-red-500/20 text-red-400 border border-red-500/30"
                          }`}>
                            {match.status === "Matched" ? "✓ Matched" : "✗ Unmatched"}
                          </span>
                        </div>
                      </div>
                      <p className={`text-[11px] leading-relaxed mt-2 ${
                        match.reason.includes("Safety Warning") 
                          ? "text-red-400 font-bold" 
                          : match.reason.includes("LTL") 
                            ? "text-[var(--color-primary-light)] font-semibold" 
                            : "text-white/40"
                      }`}>
                        {match.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Unmatched Warning */}
              {result.unmatched_cargo.length > 0 && (
                <div className="glass-card p-5 border-[var(--color-warning)]/30 bg-amber-500/5">
                  <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <span>⚠️</span> Kargo Belum Teralokasi
                  </h4>
                  <ul className="list-disc list-inside text-sm text-white/60 space-y-1">
                    {result.unmatched_cargo.map((name, idx) => (
                      <li key={idx}>{name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
