import os

def write_file(path, content):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"Wrote {path}")

# 3. Update page.tsx
page_tsx = """"use client";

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
      <div className="w-full max-w-6xl flex flex-col gap-8">
        
        {/* Header Control Center */}
        <header className="w-full flex flex-col sm:flex-row items-center justify-between gap-6 py-4 px-2">
          {/* Logo Section */}
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <div className="relative leading-none text-[#0052d2] select-none">
              <span className="font-[var(--font-audiowide)] text-[36px] tracking-[1.8px] font-normal block leading-none">
                SIGER
              </span>
              <span className="font-[var(--font-michroma)] text-[24px] tracking-[1.2px] font-normal block leading-none ml-[58px] -mt-1">
                X-press
              </span>
            </div>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mt-2">
              Smart Logistics & Distribution Control Center
            </p>
          </div>

          {/* System Health Indicators */}
          <div className="flex items-center gap-4 text-xs font-semibold">
            {/* Backend Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border-2 border-[#0052d2] shadow-sm">
              <span className={`w-2.5 h-2.5 rounded-full transition-colors duration-500 ${
                health.backend === "online" ? "bg-[var(--color-success)] animate-pulse" :
                health.backend === "offline" ? "bg-[var(--color-error)]" :
                "bg-[var(--color-warning)]"
              }`} />
              <span className="text-[#0052d2] font-mono text-[10px]">
                Backend: {health.backend === "online" ? "ONLINE" : health.backend === "offline" ? "OFFLINE" : "CHECKING"}
              </span>
            </div>

            {/* AI-Service Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border-2 border-[#0052d2] shadow-sm">
              <span className={`w-2.5 h-2.5 rounded-full transition-colors duration-500 ${
                health.aiService === "connected" ? "bg-[var(--color-success)] animate-pulse" :
                health.aiService === "disconnected" ? "bg-[var(--color-error)]" :
                "bg-[var(--color-warning)]"
              }`} />
              <span className="text-[#0052d2] font-mono text-[10px]">
                AI Service: {health.aiService === "connected" ? "CONNECTED" : health.aiService === "disconnected" ? "DISCONNECTED" : "CHECKING"}
              </span>
            </div>
          </div>
        </header>

        {/* Tab Switcher & Divider Line */}
        <div className="w-full flex flex-col items-center" data-node-id="1:682">
          <nav className="flex flex-wrap gap-2 justify-center sm:justify-start w-full px-2">
            <button
              onClick={() => setActiveTab("route")}
              className={`tab-button ${activeTab === "route" ? "active" : ""}`}
            >
              Route & ETA Optimization
            </button>
            <button
              onClick={() => setActiveTab("warehouse")}
              className={`tab-button ${activeTab === "warehouse" ? "active" : ""}`}
            >
              Warehouse Management
            </button>
            <button
              onClick={() => setActiveTab("vehicle")}
              className={`tab-button ${activeTab === "vehicle" ? "active" : ""}`}
            >
              Vehicle Matching
            </button>
            <button
              onClick={() => setActiveTab("forecasting")}
              className={`tab-button ${activeTab === "forecasting" ? "active" : ""}`}
            >
              Demand Forecasting
            </button>
          </nav>
          <div className="bg-[#0052d2] h-[4.64px] rounded-[7.734px] w-full" />
        </div>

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
          SIGER-XPRESS AI &copy; 2026. COMPFEST 18 AI Innovation Challenge (AIC).
        </footer>

      </div>
    </div>
  );
}
"""

write_file("frontend/src/app/page.tsx", page_tsx)
