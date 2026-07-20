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
  { value: "frozen", label: "Beku" },
  { value: "perishable", label: "Mudah Busuk" },
  { value: "fragile", label: "Rapuh" },
  { value: "hazardous", label: "Berbahaya" },
  { value: "standard", label: "Standar" },
];

const SCORE_COLORS = (score: number) => {
  if (score >= 0.9) return "text-emerald-400";
  if (score >= 0.7) return "text-amber-400";
  if (score >= 0.4) return "text-orange-400";
  return "text-red-400";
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
      {/* --- FORM --- */}
      <div className="glass-card p-6 mb-6">
        <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-5">
          Input Armada & Kargo
        </h3>

        {/* Vehicles */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-[var(--color-text-muted)]">Armada Kendaraan ({vehicles.length})</label>
            <button className="btn-secondary" onClick={addVehicle}>+ Tambah Armada</button>
          </div>
          <div className="space-y-3 max-h-[200px] overflow-y-auto pr-1">
            {vehicles.map((v, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_0.7fr_0.5fr_auto] gap-2 items-center">
                <input className="input-field" placeholder="Nama kendaraan" value={v.name} onChange={(e) => updateVehicle(idx, "name", e.target.value)} />
                <select className="input-field" value={v.type} onChange={(e) => updateVehicle(idx, "type", e.target.value)}>
                  {VEHICLE_TYPES.map((vt) => (
                    <option key={vt.value} value={vt.value}>{vt.label}</option>
                  ))}
                </select>
                <input className="input-field" placeholder="Maks Kg" type="number" value={v.max_weight_kg} onChange={(e) => updateVehicle(idx, "max_weight_kg", e.target.value)} />
                <button className="btn-danger" onClick={() => removeVehicle(idx)}>&times;</button>
              </div>
            ))}
          </div>
        </div>

        {/* Cargo */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-[var(--color-text-muted)]">Daftar Kargo ({cargo.length})</label>
            <button className="btn-secondary" onClick={addCargo}>+ Tambah Kargo</button>
          </div>
          <div className="space-y-3 max-h-[200px] overflow-y-auto pr-1">
            {cargo.map((c, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_0.7fr_0.5fr_auto] gap-2 items-center">
                <input className="input-field" placeholder="Nama kargo" value={c.name} onChange={(e) => updateCargo(idx, "name", e.target.value)} />
                <select className="input-field" value={c.type} onChange={(e) => updateCargo(idx, "type", e.target.value)}>
                  {CARGO_TYPES.map((ct) => (
                    <option key={ct.value} value={ct.value}>{ct.label}</option>
                  ))}
                </select>
                <input className="input-field" placeholder="Berat Kg" type="number" value={c.weight_kg} onChange={(e) => updateCargo(idx, "weight_kg", e.target.value)} />
                <button className="btn-danger" onClick={() => removeCargo(idx)}>&times;</button>
              </div>
            ))}
          </div>
        </div>

        <button className="btn-primary w-full sm:w-auto" onClick={handleSubmit} disabled={loading}>
          {loading ? "Mencocokkan..." : "\u{1F69B} Jodohkan Armada & Kargo"}
        </button>
      </div>

      {/* --- LOADING --- */}
      {loading && <LoadingSpinner text="Mencocokkan armada dengan kargo menggunakan AI..." />}

      {/* --- RESULT --- */}
      {result && (
        <div className="animate-fade-in-up space-y-6">
          {/* Fleet Utilization */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Utilisasi Armada
              </h3>
              <span className="text-2xl font-bold text-[var(--color-primary-light)]">
                {result.fleet_utilization_pct}%
              </span>
            </div>
            <div className="progress-bar-track">
              <div className="progress-bar-fill" style={{ width: `${Math.min(result.fleet_utilization_pct, 100)}%` }} />
            </div>
          </div>

          {/* Match Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {result.matches.map((match, idx) => (
              <div
                key={idx}
                className={`glass-card p-5 ${match.status === "Unmatched" ? "border-[var(--color-error)]/30" : ""}`}
                style={{ animationDelay: `${idx * 80}ms` }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-base font-semibold text-[var(--color-text)]">{match.cargo}</p>
                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                      {match.status === "Matched"
                        ? `\u2192 ${match.assigned_vehicle}`
                        : "Tidak ada kendaraan cocok"}
                    </p>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className={`text-lg font-bold ${SCORE_COLORS(match.match_score)}`}>
                      {(match.match_score * 100).toFixed(0)}%
                    </span>
                    <span className={`text-[10px] uppercase font-semibold mt-0.5
                      ${match.status === "Matched" ? "text-emerald-400" : "text-red-400"}`}>
                      {match.status}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  {match.reason}
                </p>
              </div>
            ))}
          </div>

          {/* Unmatched */}
          {result.unmatched_cargo.length > 0 && (
            <div className="glass-card p-5 border-[var(--color-warning)]/30">
              <h4 className="text-xs font-semibold text-[var(--color-warning)] uppercase tracking-wider mb-2">
                Kargo Belum Teralokasi
              </h4>
              <ul className="list-disc list-inside text-sm text-[var(--color-text-secondary)]">
                {result.unmatched_cargo.map((name, idx) => (
                  <li key={idx}>{name}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
