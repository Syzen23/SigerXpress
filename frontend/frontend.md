# FRONTEND SPECIFICATION & PRD — MARTA-EXPRESS AI

---

## 📌 Context & Project Goal

This frontend is part of **"MARTA-EXPRESS AI"**, an AI-powered Smart Logistics application for COMPFEST 18 (AI Innovation Challenge).

The goal is to provide a **clean, responsive, single-dashboard UI** for logistics managers to perform:

1. 🛣️ AI Route Optimization
2. 🏭 AI Warehouse Space Optimization
3. 🚛 AI Vehicle-Cargo Matching

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, TypeScript) |
| Styling | Tailwind CSS v4 |
| State Management | React `useState` + `useReducer` |
| HTTP Client | Native `fetch` API |
| Containerization | Docker (Dockerfile) |

---

## ⚠️ Strictly MVP Rules (COMPFEST Requirement)

- **DO NOT** create complex authentication (Login/Register/Auth pages).
- **DO NOT** create advanced analytics, history logs, or user profiles.
- Keep the design clean, minimalist, and focused on **"Single Control Center Dashboard"**.
- Interactions **MUST** be synchronous: Input → Click "Proses AI" → Output Displayed.

---

## 🎨 UI Layout & Components Architecture

**Single Dashboard Page** (`app/page.tsx`) with **3 Tab Views**.

**Design Principles:**
- Dark mode default (tema logistik/industrial)
- Glassmorphism card effects untuk output panels
- Smooth micro-animations pada tab transitions & result loading
- Mobile-responsive (breakpoints di bawah)

### Responsive Breakpoints

| Breakpoint | Screen | Layout |
|-----------|--------|--------|
| `< 640px` | Mobile | Single column, tabs menjadi dropdown/accordion |
| `640px - 1024px` | Tablet | Single column, tabs horizontal |
| `> 1024px` | Desktop | Full dashboard layout, tabs horizontal |

---

### Tab 1: AI Route Optimization (`/components/RouteTab.tsx`)

**Input Form:**
- Origin Warehouse (Text Input + Koordinat Lat/Lng)
- Dynamic Destinations List (Add/Remove input fields — name + lat/lng per item)
- Action Button: **"🚀 Hitung Rute Efisien"**

**Output View:**
- Ordered route sequence list (numbered steps: `1. Gudang → 2. Toko Depok → 3. Toko Bogor → ...`)
- Metric Cards (grid 2×2):
  - 📏 Total Distance (KM)
  - ⏱ Estimated Time (Hours)
  - ⛽ Fuel Saved (Liters)
  - 📊 Fuel Saved (%)

**States:**

| State | UI Behavior |
|-------|------------|
| Idle | Form visible, output area hidden |
| Loading | Button disabled, spinner animation, "Mengkalkulasi rute optimal..." text |
| Success | Form tetap visible, output area muncul dengan slide-in animation |
| Error | Toast notification merah dengan pesan error dari backend |

---

### Tab 2: AI Warehouse Management (`/components/WarehouseTab.tsx`)

**Input Form:**
- Warehouse Capacity Dimensions (Length × Width × Height in meters)
- Incoming Cargo List — dynamic add/remove:
  - Item Name (text)
  - Quantity (number)
  - Size category (dropdown: Small / Medium / Large)
  - Weight per unit (kg)
- Action Button: **"📦 Analisis Ruang Gudang"**

**Output View:**
- Rack Allocation Table (columns: Item Name → Qty → Assigned Rack/Block → Zone)
- Utilization Progress Bar (% Space Efficiency) — animated fill
- Summary Cards: Total Racks Used, Remaining Capacity %

**States:** Same pattern as Tab 1 (Idle / Loading / Success / Error).

---

### Tab 3: AI Vehicle-Cargo Matching (`/components/VehicleTab.tsx`)

**Input Form:**
- Available Fleet — dynamic add/remove:
  - Vehicle Name (text)
  - Vehicle Type (dropdown: Refrigerated / Box / Motorcycle / Pickup / Trailer)
  - Max Weight Capacity (kg)
- Cargo Items — dynamic add/remove:
  - Cargo Name (text)
  - Cargo Type (dropdown: Frozen / Fragile / Hazardous / Standard / Perishable)
  - Weight (kg)
- Action Button: **"🚛 Jodohkan Armada & Kargo"**

**Output View:**
- Match Result Cards (per cargo item):
  - Cargo name → Assigned vehicle name
  - Match score (progress bar / badge)
  - Reason text
- Summary: Fleet Utilization %, Unmatched Cargo list (if any)

**States:** Same pattern as Tab 1 (Idle / Loading / Success / Error).

---

## 🔗 API Integration

**Base URL:** `http://localhost:5000/api/v1` (dev) / `http://backend:5000/api/v1` (Docker)

| Tab | Endpoint | Method |
|-----|----------|--------|
| Route | `/route/optimize` | POST |
| Warehouse | `/warehouse/optimize` | POST |
| Vehicle | `/vehicle/match` | POST |

**Error Handling di Frontend:**
- Network error (backend mati) → Toast: "Layanan backend tidak tersedia. Pastikan semua service berjalan."
- Validation error (400) → Toast: Tampilkan pesan error dari response body
- Server error (500/502) → Toast: "Terjadi kesalahan pada server. Silakan coba lagi."

---

## 📁 Folder Structure (Target)

```
frontend/
├── frontend.md            # PRD & Specification (this file)
├── Dockerfile             # Container build config
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── next.config.ts
├── public/
│   └── (static assets)
└── src/
    └── app/
        ├── layout.tsx         # Root layout (dark mode, fonts, metadata)
        ├── page.tsx           # Single Dashboard Page
        ├── globals.css        # Tailwind + custom styles
        └── components/
            ├── RouteTab.tsx       # Tab 1: Route Optimization
            ├── WarehouseTab.tsx   # Tab 2: Warehouse Management
            ├── VehicleTab.tsx     # Tab 3: Vehicle-Cargo Matching
            ├── TabNavigation.tsx  # Tab header/switcher
            ├── MetricCard.tsx     # Reusable metric display card
            ├── LoadingSpinner.tsx # Loading state component
            └── Toast.tsx          # Error/success notification
```
