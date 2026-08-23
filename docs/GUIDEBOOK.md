# 🚀 SIGER-XPRESS AI | Smart Logistics Control Center

**COMPFEST 18 AI Innovation Challenge (AIC)**

SIGER-XPRESS AI adalah sebuah purwarupa (prototype) dasbor kendali logistik pintar berbasis kecerdasan buatan. Aplikasi ini dirancang khusus untuk menyelesaikan 4 pilar masalah logistik nyata di Provinsi Lampung: Inefisiensi Rute, Penataan Gudang (Dead Space), Konsolidasi Muatan LTL (Less-than-Truckload), dan Prediksi Lonjakan Permintaan Kargo.

---

## 🛠️ Prasyarat Sistem (Prerequisites)

Untuk menjalankan aplikasi ini dengan lancar di komputer lokal Anda, pastikan sistem sudah terinstal:

1. **[Docker Desktop](https://docs.docker.com/desktop/)** (Rekomendasi utama agar tidak perlu install Python/NodeJS manual)
2. **Koneksi Internet Aktif** (Untuk memuat peta interaktif dari Leaflet/OpenStreetMap di UI)
3. RAM Minimal: 4GB (Rekomendasi 8GB)

---

## 🐳 Panduan Menjalankan Aplikasi (Deployment)

Aplikasi ini menggunakan arsitektur _Microservices_ (Frontend Next.js, Backend Express, dan AI Service FastAPI). Semua layanan sudah dibungkus menggunakan Docker agar mudah dijalankan (Plug & Play).

1. Buka Terminal / Command Prompt.
2. Arahkan direktori (Cwd) ke folder **root** aplikasi (tempat file `docker-compose.yml` berada).
3. Jalankan perintah berikut untuk mengunduh dependensi dan menyalakan server:
   ```bash
   docker-compose up -d --build
   ```
4. Tunggu beberapa saat hingga proses build selesai. Anda bisa mengecek status kontainer melalui aplikasi Docker Desktop.

Jika Docker sudah berjalan, Anda dapat mengakses:

UI Dashboard Utama (Juri Tes Disini): http://localhost:3000
Backend Proxy API: http://localhost:5000
AI Model API (FastAPI Docs): http://localhost:8000/docs

(Untuk mematikan aplikasi, gunakan perintah docker-compose down)
