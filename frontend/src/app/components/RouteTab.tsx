"use client";

import { useState, useEffect } from "react";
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
  start_idx: number;
  end_idx: number;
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
    name: "Skenario 1: Kemacetan (Gudang B. Lampung \u2794 Bakauheni \u2794 Metro)",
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
  const [simulationStep, setSimulationStep] = useState<number | null>(null);

  useEffect(() => {
    if (simulationStep !== null && result?.traffic_segments) {
      if (simulationStep < result.traffic_segments.length) {
        const timer = setTimeout(() => {
          setSimulationStep((s) => (s !== null ? s + 1 : null));
        }, 1500); // 1.5 detik per segment
        return () => clearTimeout(timer);
      } else {
        const timer = setTimeout(() => {
          setSimulationStep(null); // Selesai, kembali tampilkan semua
        }, 3000);
        return () => clearTimeout(timer);
      }
    }
  }, [simulationStep, result]);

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
    setSimulationStep(null);
    const updated = [...destinations];
    updated[idx] = { ...updated[idx], [field]: value };
    setDestinations(updated);
  };
  const updateOrigin = (field: keyof Location, value: string) => {
    setResult(null); // Clear map lines
    setSimulationStep(null);
    setOrigin({ ...origin, [field]: value });
  };

  const handleSubmit = async () => {
    if (destinations.length < 2) { onError("Minimal 2 titik tujuan diperlukan."); return; }

    setLoading(true);
    setResult(null);
    setSimulationStep(null);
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
      {/* --- ROW 1: FORM & MAP --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN: FORM */}
        <div className="glass-card p-6 flex flex-col">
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

        {/* RIGHT COLUMN: MAP */}
        <div className="glass-card h-full min-h-[500px] overflow-hidden relative">
          <RouteMap 
            origin={origin} 
            destinations={destinations} 
            optimalSequence={result?.optimal_sequence} 
            trafficSegments={simulationStep === null ? result?.traffic_segments : result?.traffic_segments.slice(0, simulationStep)}
          />
          
          {/* SIMULATION BUTTON */}
          {result && simulationStep === null && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[400] animate-fade-in-up">
              <button 
                onClick={() => setSimulationStep(1)}
                className="bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] text-white font-bold py-2 px-5 rounded-full shadow-[0_0_15px_var(--color-primary)] transition-all flex items-center gap-2 text-sm"
              >
                ▶ Simulasi Step-by-Step
              </button>
            </div>
          )}
          {result && simulationStep !== null && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[400]">
              <div className="bg-gray-900/90 border border-[var(--color-primary)] text-white font-bold py-2 px-5 rounded-full shadow-[0_0_15px_rgba(0,0,0,0.5)] flex items-center gap-2 text-sm">
                ⏳ Rute {Math.min(simulationStep, result.traffic_segments.length)} / {result.traffic_segments.length}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* --- ROW 2: RESULTS --- */}
      {/* LOADING */}
      {loading && <div className="mt-6"><LoadingSpinner text="Mengkalkulasi rute optimal dengan AI..." /></div>}

      {/* RESULT */}
      {result && (
        <div className="animate-fade-in-up mt-6 space-y-6">
          {/* Metrics - Full Width */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard icon={"\u{1F4CF}"} label="Total Jarak" value={result.total_distance_km} unit="KM" />
            <MetricCard icon={"\u{23F1}\u{FE0F}"} label="Topographical ETA" value={result.estimated_time_hours} unit="Jam" />
            <MetricCard icon={"\u26FD"} label="BBM Dihemat" value={result.fuel_saved_liters} unit="Liter" />
            <MetricCard icon={"\u{1F4CA}"} label="Efisiensi BBM" value={result.fuel_saved_pct} unit="%" />
          </div>

          {/* Route Sequence - Pure Inline */}
          <div className="glass-card p-6 overflow-x-auto">
            <h3 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-4">
              Urutan Rute Optimal
            </h3>
            <div className="flex items-center min-w-max gap-4 pb-2">
              {result.optimal_sequence.map((stop, idx) => (
                <div key={idx} className="flex items-center gap-4">
                  <div className="flex items-center gap-3 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-full pr-4 p-1.5 shadow-sm">
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                      ${stop.type === "origin"
                        ? "bg-[var(--color-primary)] text-white shadow-[0_0_10px_var(--color-primary)]"
                        : "bg-gray-800 text-[var(--color-text-secondary)]"}`}>
                      {stop.order}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[var(--color-text)] whitespace-nowrap">{stop.name}</p>
                      <p className="text-[10px] text-[var(--color-text-muted)] uppercase tracking-wide">
                        {stop.type === "origin" ? "Titik Asal" : `Tujuan ke-${stop.order - 1}`}
                      </p>
                    </div>
                  </div>
                  {/* Arrow to next stop */}
                  {idx < result.optimal_sequence.length - 1 && (
                    <div className="text-[var(--color-primary)] opacity-70">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
