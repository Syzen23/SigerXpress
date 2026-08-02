"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import LoadingSpinner from "./LoadingSpinner";
import MetricCard from "./MetricCard";

// Dynamically import Map to prevent SSR window is not defined error
const RouteMap = dynamic(() => import("./RouteMap"), { ssr: false, loading: () => <LoadingSpinner text="Memuat Peta..." /> });

const API_BASE = "http://localhost:5000/api/v1";

interface Location {
  name: string;
  lat: string;
  lng: string;
}

interface RouteStop {
  order: number;
  name: string;
  type: string;
  lat?: number;
  lng?: number;
}

interface TrafficSegment {
  start_idx: int;
  end_idx: int;
  start_name: string;
  end_name: string;
  status: "clear" | "warning" | "congested";
  distance_km: number;
}

interface RouteResult {
  optimal_sequence: RouteStop[];
  traffic_segments: TrafficSegment[];
  total_distance_km: number;
  estimated_time_hours: number;
  fuel_saved_liters: number;
  fuel_saved_pct: number;
}

const EMPTY_DEST = (): Location => ({ name: "", lat: "", lng: "" });

const LOCATION_PRESETS = [
  { name: "Gudang Bandar Lampung", lat: "-5.4292", lng: "105.2611" },
  { name: "Hub Bakauheni", lat: "-5.8708", lng: "105.7533" },
  { name: "Toko Metro", lat: "-5.1131", lng: "105.3067" },
  { name: "Pasar Kotabumi", lat: "-4.8286", lng: "104.8829" },
  { name: "Sentra Kopi Liwa", lat: "-5.0345", lng: "104.0754" }
];

const SIMULATION_SCENARIOS = [
  {
    name: "Skenario 1: Hanya Kemacetan (Gudang B. Lampung <-> Hub Bakauheni)",
    origin: { name: "Gudang Bandar Lampung", lat: "-5.4292", lng: "105.2611" },
    destinations: [
      { name: "Hub Bakauheni", lat: "-5.8708", lng: "105.7533" },
      { name: "Toko Metro", lat: "-5.1131", lng: "105.3067" }
    ]
  },
  {
    name: "Skenario 2: Kemacetan & Renovasi Jalan Sekaligus (Hub Bakauheni -> Metro -> Kotabumi -> Liwa)",
    origin: { name: "Hub Bakauheni", lat: "-5.8708", lng: "105.7533" },
    destinations: [
      { name: "Toko Metro", lat: "-5.1131", lng: "105.3067" },
      { name: "Pasar Kotabumi", lat: "-4.8286", lng: "104.8829" },
      { name: "Sentra Kopi Liwa", lat: "-5.0345", lng: "104.0754" }
    ]
  },
  {
    name: "Skenario 3: Demonstrasi Penghematan BBM Tinggi (Optimasi Rute Acak / Zig-Zag)",
    origin: { name: "Gudang Bandar Lampung", lat: "-5.4292", lng: "105.2611" },
    destinations: [
      { name: "Hub Bakauheni", lat: "-5.8708", lng: "105.7533" },
      { name: "Toko Metro", lat: "-5.1131", lng: "105.3067" },
      { name: "Pasar Kotabumi", lat: "-4.8286", lng: "104.8829" },
      { name: "Sentra Kopi Liwa", lat: "-5.0345", lng: "104.0754" }
    ]
  }
];

export default function RouteTab({ onError }: { onError: (msg: string) => void }) {
  const [origin, setOrigin] = useState<Location>({ name: "Gudang Bandar Lampung", lat: "-5.4292", lng: "105.2611" });
  const [destinations, setDestinations] = useState<Location[]>([
    { name: "Hub Bakauheni", lat: "-5.8708", lng: "105.7533" },
    { name: "Toko Metro", lat: "-5.1131", lng: "105.3067" },
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RouteResult | null>(null);

  const addDest = () => {
    setResult(null); // Clear map lines
    setDestinations([...destinations, EMPTY_DEST()]);
  };
  const removeDest = (idx: number) => {
    setResult(null); // Clear map lines
    setDestinations(destinations.filter((_, i) => i !== idx));
  };
  const updateDest = (idx: number, field: keyof Location, value: string) => {
    setResult(null); // Clear map lines
    const updated = [...destinations];
    updated[idx] = { ...updated[idx], [field]: value };
    setDestinations(updated);
  };
  const updateOrigin = (field: keyof Location, value: string) => {
    setResult(null); // Clear map lines
    setOrigin({ ...origin, [field]: value });
  };

  const handleSubmit = async () => {
    if (destinations.length < 2) { onError("Minimal 2 titik tujuan diperlukan."); return; }

    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(`${API_BASE}/route/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: { name: origin.name, lat: parseFloat(origin.lat), lng: parseFloat(origin.lng) },
          destinations: destinations.map((d) => ({
            name: d.name,
            lat: parseFloat(d.lat),
            lng: parseFloat(d.lng),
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
        {/* --- FORM --- */}
        <div className="glass-card p-6 flex flex-col h-full">
          <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-5">
            Input Data Rute
          </h3>

          {/* Quick Scenario Selector */}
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
                setOrigin(scenario.origin);
                setDestinations(scenario.destinations);
              }}
              defaultValue=""
            >
              <option value="" disabled className="bg-gray-900 text-gray-400">-- Pilih Skenario Simulasi Lampung --</option>
              {SIMULATION_SCENARIOS.map((sc, i) => (
                <option key={i} value={i} className="bg-gray-900 text-white">{sc.name}</option>
              ))}
            </select>
          </div>

          {/* Origin */}
          <div className="mb-5">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-[var(--color-text-muted)] block">Titik Asal (Gudang)</label>
              <select 
                className="text-xs bg-gray-900 border border-gray-700 text-gray-200 rounded p-1 outline-none"
                value=""
                onChange={(e) => {
                  if(!e.target.value) return;
                  setResult(null);
                  const loc = LOCATION_PRESETS[parseInt(e.target.value)];
                  setOrigin({ name: loc.name, lat: loc.lat, lng: loc.lng });
                }}
              >
                <option value="" className="bg-gray-900 text-gray-400">Pilih dari Preset...</option>
                {LOCATION_PRESETS.map((p, i) => <option key={i} value={i} className="bg-gray-900 text-white">{p.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input className="input-field" placeholder="Nama lokasi" value={origin.name} onChange={(e) => updateOrigin("name", e.target.value)} />
              <input className="input-field" placeholder="Lat (misal: -5.4292)" value={origin.lat} onChange={(e) => updateOrigin("lat", e.target.value)} />
              <input className="input-field" placeholder="Lng (misal: 105.2611)" value={origin.lng} onChange={(e) => updateOrigin("lng", e.target.value)} />
            </div>
          </div>

          {/* Destinations */}
          <div className="mb-5 flex-1">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-[var(--color-text-muted)]">Titik Tujuan ({destinations.length})</label>
              <button className="btn-secondary" onClick={addDest}>+ Tambah Tujuan</button>
            </div>
            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {destinations.map((dest, idx) => (
                <div key={idx} className="flex flex-col gap-2 p-3 bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)]">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-[var(--color-text-secondary)]">Tujuan {idx + 1}</span>
                    <div className="flex items-center gap-2">
                      <select 
                        className="text-xs bg-gray-900 border border-gray-700 text-gray-200 rounded p-1 outline-none"
                        value=""
                        onChange={(e) => {
                          if(!e.target.value) return;
                          setResult(null); // Clear map lines
                          const loc = LOCATION_PRESETS[parseInt(e.target.value)];
                          const updated = [...destinations];
                          updated[idx] = { name: loc.name, lat: loc.lat, lng: loc.lng };
                          setDestinations(updated);
                        }}
                      >
                        <option value="" className="bg-gray-900 text-gray-400">Pilih Preset...</option>
                        {LOCATION_PRESETS.map((p, i) => <option key={i} value={i} className="bg-gray-900 text-white">{p.name}</option>)}
                      </select>
                      <button className="text-red-500 hover:text-red-400 text-lg leading-none" onClick={() => removeDest(idx)} title="Hapus">&times;</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input className="input-field !py-1.5" placeholder={`Nama Lokasi`} value={dest.name} onChange={(e) => updateDest(idx, "name", e.target.value)} />
                    <input className="input-field !py-1.5" placeholder="Lat (misal: -6.2088)" value={dest.lat} onChange={(e) => updateDest(idx, "lat", e.target.value)} />
                    <input className="input-field !py-1.5" placeholder="Lng (misal: 106.8456)" value={dest.lng} onChange={(e) => updateDest(idx, "lng", e.target.value)} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button className="btn-primary w-full sm:w-auto mt-auto" onClick={handleSubmit} disabled={loading}>
            {loading ? "Mengkalkulasi..." : "\u{1F680} Hitung Rute Efisien"}
          </button>
        </div>

        {/* --- MAP --- */}
        <div className="flex flex-col h-full">
          <RouteMap 
            origin={origin} 
            destinations={destinations} 
            optimalSequence={result?.optimal_sequence} 
            trafficSegments={result?.traffic_segments}
          />
        </div>
      </div>

      {/* --- LOADING --- */}
      {loading && <LoadingSpinner text="Mengkalkulasi rute optimal dengan AI..." />}

      {/* --- RESULT --- */}
      {result && (
        <div className="animate-fade-in-up">
          {/* Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <MetricCard icon={"\u{1F4CF}"} label="Total Jarak" value={result.total_distance_km} unit="KM" />
            <MetricCard icon={"\u{23F1}\u{FE0F}"} label="Estimasi Waktu" value={result.estimated_time_hours} unit="Jam" />
            <MetricCard icon={"\u26FD"} label="BBM Dihemat" value={result.fuel_saved_liters} unit="Liter" />
            <MetricCard icon={"\u{1F4CA}"} label="Efisiensi BBM" value={result.fuel_saved_pct} unit="%" />
          </div>

          {/* Route Sequence */}
          <div className="glass-card p-6">
            <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4">
              Urutan Rute Optimal
            </h3>
            <div className="space-y-3">
              {result.optimal_sequence.map((stop, idx) => (
                <div key={idx} className="flex items-center gap-4">
                  <div className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold
                    ${stop.type === "origin"
                      ? "bg-[var(--color-primary)] text-white"
                      : "bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)]"}`}>
                    {stop.order}
                  </div>
                  {idx > 0 && (
                    <div className="absolute ml-[17px] -mt-8 w-px h-4 bg-[var(--color-border)]" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text)]">{stop.name}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {stop.type === "origin" ? "Titik Asal" : `Tujuan ke-${stop.order - 1}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
