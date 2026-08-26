# SigerXpress

Sistem Cerdas Optimasi Rute & Armada Distribusi Darat untuk Efisiensi Rantai Pasok Produk Pertanian Regional Lampung.

**Kompetisi**: COMPFEST 18 - AI Innovation Challenge  
**Nama Tim**: 3 Trio Web Protek

---

## Ringkasan

SigerXpress adalah sistem smart logistics berbasis AI untuk membantu proses distribusi produk pertanian regional Lampung. Sistem ini berfokus pada pengambilan keputusan operasional: menentukan rute pengiriman paling efisien, mengatur pemanfaatan gudang, mencocokkan kargo dengan armada, dan memprediksi kebutuhan distribusi berdasarkan komoditas atau lintasan.

Arsitektur sistem dibuat modular menggunakan tiga layanan utama:

| Layanan | Peran | Teknologi |
| --- | --- | --- |
| `frontend` | Dashboard web untuk input, simulasi, dan visualisasi hasil | Next.js, TypeScript, Tailwind CSS |
| `backend` | API bridge untuk validasi dan forwarding request | Node.js, Express.js, TypeScript |
| `ai-service` | Mesin komputasi optimasi dan inferensi AI | Python, FastAPI, OR-Tools, NumPy |

---

## Cara Menjalankan Sistem (Quick Start)

Pastikan Docker Desktop sudah aktif, lalu jalankan perintah berikut dari root repository:

```bash
docker-compose up --build
```

Setelah semua service berjalan, akses aplikasi melalui:

```text
http://localhost:3000
```

Endpoint service:

| Service | URL |
| --- | --- |
| Frontend | `http://localhost:3000` |
| Backend API | `http://localhost:5000/api/v1` |
| AI Service | `http://localhost:8000` |

---

## Fitur Utama

### 1. Route & ETA Optimization

Menu ini menghitung rute distribusi paling efisien dari gudang atau hub menuju beberapa titik tujuan di Lampung. Sistem menggunakan koordinat lokasi, membentuk matriks jarak, lalu mengoptimalkan urutan perjalanan agar jarak, waktu tempuh, dan konsumsi BBM lebih efisien.

Output utama:

- Urutan rute optimal.
- Visualisasi peta distribusi.
- Total jarak perjalanan.
- Estimasi waktu tempuh.
- Estimasi penghematan BBM.
- Simulasi kondisi segmen rute.

### 2. Warehouse Management

Menu ini membantu mengatur alokasi barang masuk ke dalam gudang berdasarkan kapasitas ruangan, ukuran barang, jumlah, dan berat. Sistem memakai pendekatan bin packing untuk menentukan rak atau blok penyimpanan yang sesuai.

Output utama:

- Alokasi barang ke rak atau blok gudang.
- Zona penyimpanan berdasarkan karakteristik beban.
- Persentase utilisasi ruang.
- Total rak yang digunakan.
- Sisa kapasitas gudang.

### 3. Vehicle Matching

Menu ini mencocokkan daftar kargo dengan armada yang tersedia berdasarkan jenis barang, kapasitas kendaraan, dan kecocokan operasional. Sistem memberi skor kecocokan untuk membantu pemilihan armada yang paling tepat.

Output utama:

- Rekomendasi armada untuk setiap kargo.
- Match score.
- Alasan pemilihan kendaraan.
- Daftar kargo yang belum mendapat armada.
- Persentase utilisasi armada.

### 4. Demand Forecasting

Menu ini memprediksi volume permintaan atau distribusi beberapa bulan ke depan untuk komoditas dan lintasan tertentu di Lampung. Hasil prediksi ditampilkan sebagai grafik dan rekomendasi strategi distribusi.

Output utama:

- Estimasi volume per bulan.
- Bulan dengan proyeksi tertinggi.
- Rata-rata volume bulanan.
- Indikasi lonjakan permintaan.
- Rekomendasi strategi operasional.

---

## Galeri Tampilan Sistem

Tambahkan screenshot menu aplikasi ke folder `docs/screenshots/`, lalu aktifkan gambar di bawah dengan nama file yang sama.

| Menu | File screenshot yang disarankan | Deskripsi |
| --- | --- | --- |
| Route & ETA Optimization | `docs/screenshots/route-optimization.png` | Tampilan input titik asal/tujuan, peta, dan hasil rute optimal. |
| Warehouse Management | `docs/screenshots/warehouse-management.png` | Tampilan kapasitas gudang, daftar barang, dan hasil alokasi rak. |
| Vehicle Matching | `docs/screenshots/vehicle-matching.png` | Tampilan armada, kargo, skor kecocokan, dan rekomendasi kendaraan. |
| Demand Forecasting | `docs/screenshots/demand-forecasting.png` | Tampilan prediksi volume, grafik demand, dan rekomendasi strategi. |

Contoh format Markdown untuk menampilkan screenshot:

```md
![Route & ETA Optimization](docs/screenshots/route-optimization.png)
![Warehouse Management](docs/screenshots/warehouse-management.png)
![Vehicle Matching](docs/screenshots/vehicle-matching.png)
![Demand Forecasting](docs/screenshots/demand-forecasting.png)
```

---

## API Utama

Backend berjalan pada base path:

```text
http://localhost:5000/api/v1
```

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/health` | Mengecek status backend dan koneksi AI service. |
| `POST` | `/route/optimize` | Mengoptimalkan urutan rute distribusi. |
| `POST` | `/warehouse/optimize` | Mengoptimalkan pemanfaatan ruang gudang. |
| `POST` | `/vehicle/match` | Mencocokkan kargo dengan armada terbaik. |
| `POST` | `/demand/predict` | Membuat prediksi permintaan komoditas/lintasan. |

---

## Struktur Repository

```text
siger-xpress/
+-- ai-service/          # FastAPI service untuk komputasi optimasi dan AI
+-- backend/             # Express.js API bridge
+-- docs/                # Dokumentasi dan screenshot
+-- frontend/            # Next.js dashboard
+-- docker-compose.yml   # Orkestrasi semua service
+-- README.md
```

---

## Alur Sistem

```text
User
  -> Frontend Dashboard
  -> Backend API
  -> AI Service
  -> Backend API
  -> Frontend Result View
```

Backend berperan sebagai penghubung sinkron antara dashboard dan AI service. Semua perhitungan optimasi dilakukan oleh AI service, lalu hasilnya dikembalikan dalam format JSON untuk divisualisasikan di frontend.

---

## Catatan Demo

- Sistem dirancang sebagai MVP untuk kebutuhan kompetisi.
- Tidak menggunakan database, autentikasi kompleks, message queue, atau background job.
- Semua request diproses secara sinkron.
- Skenario demo berfokus pada konteks distribusi komoditas dan jalur regional Lampung.
