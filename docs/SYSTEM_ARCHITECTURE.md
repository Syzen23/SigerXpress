# 🏗️ System Architecture & Workflow — MARTA-EXPRESS AI

Dokumen ini menjelaskan alur kerja, arsitektur sistem, dan logika di balik layar dari **MARTA-EXPRESS AI**, mencakup interaksi antara **Frontend (Next.js)**, **Backend Proxy (Express.js)**, dan **AI-Service (FastAPI)**.

---

## 📐 1. Gambaran Umum Arsitektur (3-Tier Modular Architecture)

Sistem dibangun menggunakan **Arsitektur 3-Tier Terisolasi** yang saling berkomunikasi melalui protokol **HTTP REST API secara sinkron**.

```mermaid
sequenceDiagram
    autonumber
    actor User as Logistics Manager (Browser)
    participant FE as Frontend (Next.js :3000)
    participant BE as Backend Proxy (Express.js :5000)
    participant AI as AI-Service (FastAPI :8000)

    User->>FE: Input data & Klik tombol "Proses AI"
    FE->>BE: POST /api/v1/[feature]/optimize
    Note over BE: Validasi payload & forwarding
    BE->>AI: POST /[feature-endpoint]
    Note over AI: Komputasi Matematika & OR-Tools
    AI-->>BE: Response JSON (Hasil Optimasi)
    BE-->>FE: Response JSON (Status 200 OK)
    FE-->>User: Visualisasi Grafik, Tabel & Kartu Metrik
```

### Mengapa Arsitektur Ini Dipilih?
1. **Pemisahan Peran (Separation of Concerns):**
   - **Frontend:** Fokus pada pengalaman pengguna (UI/UX), manajemen state, dan visualisasi hasil.
   - **Backend:** Bertindak sebagai *API Gateway/Proxy*, mengatur CORS, keamanan, sanitasi payload, dan abstraksi URL service internal.
   - **AI-Service:** Murni pelayan komputasi *stateless* (tidak menyimpan database), mengeksekusi algoritma optimasi matematika secepat mungkin.
2. **Kesesuaian Aturan Lomba COMPFEST 18:**
   - Melarang *background jobs* (antrean/queue seperti Celery/RabbitMQ) dan database terdistribusi.
   - Seluruh pemrosesan wajib dilakukan **sinkron** (Request $\rightarrow$ Compute $\rightarrow$ Response langsung).

---

## 🔄 2. Alur Eksekusi Data dari Depan ke Belakang (End-to-End Flow)

Berikut adalah tahapan perjalanan data ketika pengguna berinteraksi dengan aplikasi:

### Tahap 1: Pengumpulan Input di Frontend (Client Side)
- Pengguna memilih salah satu Tab (Route / Warehouse / Vehicle).
- Pengguna mengisikan data pada form interaktif (misalnya: koordinat gudang asal & daftar toko tujuan).
- Komponen React (`RouteTab.tsx`, `WarehouseTab.tsx`, atau `VehicleTab.tsx`) mengumpulkan data state dan melakukan parsing awal.

### Tahap 2: Pengiriman HTTP Request ke Backend Proxy
- Frontend mengirimkan *HTTP POST Request* ke Backend Proxy:
  `POST http://localhost:5000/api/v1/route/optimize`
- Frontend mengaktifkan indikator *Loading Spinner* pada UI.

### Tahap 3: Backend Proxy & Forwarding
- Backend Express.js (`backend/src/routes/route.ts`) menerima *request body*.
- Melalui modul HTTP Client (`aiServiceClient.ts`), Backend memforward payload tersebut ke AI-Service internal:
  `POST http://localhost:8000/optimize-route`
- Backend menetapkan *timeout limit* (30 detik) dan mengani penanganan error jika AI-Service tidak merespons (*circuit breaking / fallback response*).

### Tahap 4: Inferensi & Komputasi AI (FastAPI Service)
- FastAPI menerima JSON request dan memvalidasi struktur data menggunakan **Pydantic Schemas** (`route_schema.py`).
- Jika payload valid, request diteruskan ke service kalkulasi (misalnya `services/tsp_solver.py`).
- Modul AI memproses algoritma optimasi (detail di Section 3).
- Hasil akhir dikembalikan dalam bentuk JSON response standar.

### Tahap 5: Rendering Hasil di Frontend
- JSON mengalir kembali: `AI-Service` $\rightarrow$ `Backend` $\rightarrow$ `Frontend`.
- State React diperbarui, menyembunyikan *Loading Spinner* dan menampilkan hasil dalam format visual:
  - **Metrik Card:** Total Jarak (KM), Estimasi Waktu (Jam), Penghematan BBM (Liter & %).
  - **Sequential Timeline:** Urutan titik pengiriman dari titik asal hingga tujuan akhir.

---

## 🧠 3. Pembahasan Algoritma & Logika AI di Belakang Layar

AI-Service menggunakan pendekatan matematis berkinerja tinggi tanpa menggunakan model yang berat, sehingga inferensi dapat selesai dalam waktu kurang dari **1 detik**.

---

### 🛣️ Feature 1: Route Optimization (TSP Solver)
- **File Utama:** `ai-service/services/tsp_solver.py`
- **Tujuan:** Menyelesaikan permasalahan *Traveling Salesperson Problem (TSP)* — mencari urutan rute terpendek yang mengunjungi seluruh destinasi tepat satu kali dan efisien.

#### Cara Kerja:
1. **Kalkulasi Matriks Jarak Lokal (Haversine Formula):**
   Tanpa tergantung API pihak ketiga (seperti Google Maps API yang memerlukan jaringan/API Key), jarak antar koordinat $(\text{lat}_1, \text{lng}_1)$ dan $(\text{lat}_2, \text{lng}_2)$ dihitung di memori lokal menggunakan rumus **Haversine**:
   $$d = 2R \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta \text{lat}}{2}\right) + \cos(\text{lat}_1)\cos(\text{lat}_2)\sin^2\left(\frac{\Delta \text{lng}}{2}\right)}\right)$$
   di mana $R = 6.371\text{ km}$ (jari-jari bumi).

2. **Solver Google OR-Tools:**
   - OR-Tools `RoutingModel` dikonfigurasi dengan strategi **`PATH_CHEAPEST_ARC`** untuk membangun rute awal yang cepat.
   - Refinemen rute menggunakan pencarian metaheuristik **`GUIDED_LOCAL_SEARCH`** untuk menghindari jebakan *local optima*.
   - Waktu maksimal pencarian solver dibatasi **5 detik**.

3. **Kalkulasi Penghematan BBM:**
   - Jarak rute yang dioptimasi dibandingkan dengan rute **Naive** (urutan input asli pengguna).
   - Penghematan dihitung berdasarkan konsumsi rata-rata truk logistik Indonesia (1 Liter / 4 KM) dan kecepatan rata-rata $40\text{ km/jam}$.

---

### 🏭 Feature 2: Warehouse Space Optimization (Bin Packing Algorithm)
- **File Utama:** `ai-service/services/bin_packing.py`
- **Tujuan:** Mengalokasikan barang kargo berbagai ukuran ke rak-rak gudang secara optimal guna memaksimalkan utilisasi ruang.

#### Cara Kerja:
1. **Pendekatan Algoritma First Fit Decreasing (FFD):**
   - Setiap item dihitung volume totalnya ($V = \text{volume\_unit} \times \text{jumlah}$).
   - Seluruh batch barang **diurutkan dari volume terbesar ke terkecil** (*Decreasing Order*).
2. **Penempatan Rak:**
   - Barang dialokasikan ke rak pertama yang masih memiliki sisa kapasitas cukup (*First Fit*).
   - Kapasitas standar rak didefinisikan sebesar $3.0\text{ m}^3$ dengan batas utilisasi efektif gudang $80\%$.
3. **Pengelompokan Zona Beban (Weight Zone Classification):**
   Setiap alokasi diberi label zona berdasarkan total berat batch:
   - 🔴 **Heavy Load:** Total berat $\ge 500\text{ kg}$
   - 🟡 **Medium Load:** Total berat $\ge 100\text{ kg}$
   - 🟢 **Light Load:** Total berat $< 100\text{ kg}$

---

### 🚛 Feature 3: Vehicle-Cargo Matching (Constraint Satisfaction & Scoring)
- **File Utama:** `ai-service/services/constraint_matcher.py`
- **Tujuan:** Memasangkan jenis kargo dengan kendaraan armada yang paling tepat berdasarkan berbagai batasan fisik dan operasional.

#### Cara Kerja:
Sistem mengevaluasi setiap pasangan Kargo $\leftrightarrow$ Kendaraan menggunakan **Multi-Constraint Weighted Scoring System**:

1. **Hard Constraints (Batasan Mutlak - Pass/Fail):**
   - **Kesesuaian Suhu:** Kargo Beku (*Frozen*) dan Mudah Busuk (*Perishable*) **WAJIB** menggunakan Truk Pendingin (*Refrigerated*). Jika pasangan tidak sesuai, skor langsung $0.0$ (gagal match).
   - **Kapasitas Berat:** Berat kargo tidak boleh melebihi `max_weight_kg` kendaraan.

2. **Soft Constraints & Bobot Penilaian (Weighted Scoring):**
   Jika lolos *Hard Constraints*, skor dinilai berdasarkan rumus:
   $$\text{Total Score} = (0.40 \times S_{\text{temp}}) + (0.30 \times S_{\text{weight}}) + (0.30 \times S_{\text{type}})$$

   - **$S_{\text{temp}}$ (Suhu - 40%):** Kepasitas kontrol suhu.
   - **$S_{\text{weight}}$ (Utilisasi Kapasitas - 30%):** Nilai tertinggi ($1.0$) diberikan jika kargo mengisi $40\% \text{--} 80\%$ kapasitas kendaraan (efisien & tidak overloaded).
   - **$S_{\text{type}}$ (Kesesuaian Tipe - 30%):** Matriks kesesuaian fisik (contoh: Dokumen $\rightarrow$ Motor Kurir score $0.9$, Barang Berbahaya $\rightarrow$ Trailer score $1.0$).

3. **Alokasi Greedy 1-to-1:**
   - Kargo dipasangkan secara bergantian ke kendaraan dengan skor tertinggi yang masih **tersedia**.
   - Kendaraan yang sudah terpakai dihilangkan dari pool armada yang tersedia.

---

## 🛠️ 4. Ringkasan Spesifikasi Komponen

| Service | Technology Stack | Port | Tanggung Jawab Utama |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript | `3000` | UI Dashboard, Pengelolaan Form, Notifikasi Toast, Monitoring Status Server |
| **Backend Proxy** | Express.js, TypeScript, Native Fetch | `5000` | API Gateway, Validasi Request, Forwarding ke AI-Service, Handling Timeout & Error |
| **AI-Service** | Python 3.10+, FastAPI, Google OR-Tools, Pydantic v2 | `8000` | Inferensi Matematika (TSP Solver, FFD Bin Packing, Constraint Satisfaction) |

---

## 🚀 5. Kesimpulan

Arsitektur **MARTA-EXPRESS AI** dirancang sangat ringkas, efisien, dan modular. Dengan memisahkan layer pemrosesan AI dari backend proxy dan antarmuka frontend, aplikasi tidak hanya memenuhi seluruh aturan kompetisi COMPFEST 18, tetapi juga mudah dirawat (*maintainable*) dan memiliki respon waktu inferensi yang sangat cepat.
