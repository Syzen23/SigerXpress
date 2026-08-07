"use client";

import { useEffect, useState } from "react";
import RouteTab from "./components/RouteTab";
import WarehouseTab from "./components/WarehouseTab";
import VehicleTab from "./components/VehicleTab";
import ForecastingTab from "./components/ForecastingTab";
import Toast from "./components/Toast";

type Tab = "route" | "warehouse" | "vehicle" | "forecasting";

interface HealthStatus {
  backend: "online" | "offline" | "checking";
  aiService: "connected" | "disconnected" | "checking";
}

const API_BASE = "http://localhost:5000/api/v1";

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("route");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error" | "info">("info");
  const [health, setHealth] = useState<HealthStatus>({
    backend: "checking",
    aiService: "checking",
  });

  // Check health on mount and periodically
  const checkHealth = async () => {
    try {
      const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        const data = await res.json();
        setHealth({
          backend: "online",
          aiService: data.ai_service_status === "connected" ? "connected" : "disconnected",
        });
      } else {
        setHealth({ backend: "offline", aiService: "disconnected" });
      }
    } catch {
      setHealth({ backend: "offline", aiService: "disconnected" });
    }
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const triggerToast = (message: string, type: "success" | "error" | "info" = "error") => {
    setToastMessage(message);
    setToastType(type);
  };

  return (
    <div className="flex-1 w-full min-h-screen bg-grid-pattern p-4 sm:p-6 lg:p-8 flex flex-col items-center">
      {/* Toast Notification */}
      {toastMessage && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() => setToastMessage(null)}
        />
      )}

      {/* Main Wrapper */}
      <div className="w-full max-w-6xl flex flex-col gap-6">
        
        {/* Header Control Center */}
        <header className="glass-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-[var(--color-primary-light)] to-[var(--color-accent)] bg-clip-text text-transparent">
              MARTA-EXPRESS AI
            </h1>
            <p className="text-xs text-[var(--color-text-muted)] font-medium mt-1">
              Smart Logistics & Distribution Control Center
            </p>
          </div>

          {/* System Health Indicators */}
          <div className="flex items-center gap-4 text-xs font-semibold">
            {/* Backend Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)]">
              <span className={`w-2.5 h-2.5 rounded-full transition-colors duration-500 ${
                health.backend === "online" ? "bg-[var(--color-success)] animate-pulse" :
                health.backend === "offline" ? "bg-[var(--color-error)]" :
                "bg-[var(--color-warning)]"
              }`} />
              <span className="text-[var(--color-text-secondary)]">
                Backend: {health.backend === "online" ? "ONLINE" : health.backend === "offline" ? "OFFLINE" : "CHECKING"}
              </span>
            </div>

            {/* AI-Service Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)]">
              <span className={`w-2.5 h-2.5 rounded-full transition-colors duration-500 ${
                health.aiService === "connected" ? "bg-[var(--color-success)] animate-pulse" :
                health.aiService === "disconnected" ? "bg-[var(--color-error)]" :
                "bg-[var(--color-warning)]"
              }`} />
              <span className="text-[var(--color-text-secondary)]">
                AI Service: {health.aiService === "connected" ? "CONNECTED" : health.aiService === "disconnected" ? "DISCONNECTED" : "CHECKING"}
              </span>
            </div>
          </div>
        </header>

        {/* Tab Switcher */}
        <nav className="glass-card p-2 flex flex-wrap gap-2 justify-center sm:justify-start">
          <button
            onClick={() => setActiveTab("route")}
            className={`tab-button ${activeTab === "route" ? "active" : ""}`}
          >
            🛣️ Route & ETA Optimization
          </button>
          <button
            onClick={() => setActiveTab("warehouse")}
            className={`tab-button ${activeTab === "warehouse" ? "active" : ""}`}
          >
            🏭 Warehouse Management
          </button>
          <button
            onClick={() => setActiveTab("vehicle")}
            className={`tab-button ${activeTab === "vehicle" ? "active" : ""}`}
          >
            🚛 Vehicle Matching
          </button>
          <button
            onClick={() => setActiveTab("forecasting")}
            className={`tab-button ${activeTab === "forecasting" ? "active" : ""}`}
          >
            📈 Demand Forecasting
          </button>
        </nav>

        {/* Dynamic Tab Content Area */}
        <main className="w-full">
          {activeTab === "route" && (
            <RouteTab onError={(msg) => triggerToast(msg, "error")} />
          )}
          {activeTab === "warehouse" && (
            <WarehouseTab onError={(msg) => triggerToast(msg, "error")} />
          )}
          {activeTab === "vehicle" && (
            <VehicleTab onError={(msg) => triggerToast(msg, "error")} />
          )}
          {activeTab === "forecasting" && (
            <ForecastingTab onError={(msg) => triggerToast(msg, "error")} />
          )}
        </main>

        {/* Footer */}
        <footer className="text-center py-4 text-xs text-[var(--color-text-muted)] font-medium">
          MARTA-EXPRESS AI &copy; 2026. COMPFEST 18 AI Innovation Challenge (AIC).
        </footer>

      </div>
    </div>
  );
}
