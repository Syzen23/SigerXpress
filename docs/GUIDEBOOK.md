# 📖 GUIDEBOOK SUMMARY: COMPFEST 18 — AI INNOVATION CHALLENGE (AIC)

---

## 🎯 Topic & Theme Context

- **Tema Utama:** AI for the Backbone of the Economy
- **Tujuan:** Merancang dan membangun inovasi berbasis AI untuk menyelesaikan permasalahan nyata di sektor rantai nilai bisnis, industri, dan perdagangan Indonesia.
- **Sub-Tema Terpilih:** Smart Logistics (Gudang & Distribusi) — Penerapan AI pada rantai pasok pasca-produksi untuk mengoptimalkan pergerakan barang, efisiensi gudang, dan distribusi armada darat di Indonesia.

---

## ⛔ Batasan Teknis MVP (Aturan Mutlak Penyisihan)

> Panitia COMPFEST melarang keras sistem yang overbuilt. AI Agent wajib mematuhi batasan MVP berikut:

### Frontend (UI/UX)

- Hanya berfokus pada alur interaksi inti: **Menerima Input pengguna → Menampilkan Output dari AI**.
- **DILARANG** membuat fitur pelengkap seperti:
  - Sistem autentikasi (login/register)
  - Dashboard analitik tingkat lanjut
  - Halaman riwayat penggunaan

### Backend & Arsitektur

- Wajib berfokus pada **pemrosesan interaksi sinkron**.
- **DILARANG** mengimplementasikan:
  - Background jobs (queue/antrean)
  - Pipeline pencatatan data otomatis (automated logging)
  - Database terdistribusi
- Arsitektur wajib **modular** (pemisahan terisolasi antara Frontend, Backend, dan AI-Service).
- Seluruh sistem lokal **WAJIB** dapat dijalankan menggunakan `docker-compose`.

### Model AI & Algoritma

- Berfokus pada **fungsionalitas inferensi utama** (core inference) dengan parameter statis saat demonstrasi.
- **DILARANG** menyertakan:
  - Sistem pembaruan otomatis (auto-tuning)
  - Skrip pengujian massal (bulk testing scripts)
  - Loop umpan balik otomatis (auto-feedback loop) pada repositori penyisihan
- **Diperbolehkan** menggunakan model API / pre-trained model, namun wajib dilakukan fine-tuning / penyesuaian khusus sesuai fitur inovasi tim.

---

## 📦 Deliverables & Git Conventions

> **Batas Akhir: 25 Agustus 2026, 23.55 WIB**

### Aturan Commit Git

Setiap perubahan kode wajib menggunakan standar **Conventional Commits**:

| Prefix | Deskripsi |
|--------|-----------|
| `feat: <deskripsi>` | Penambahan fitur baru |
| `fix: <deskripsi>` | Perbaikan bug |
| `refactor: <deskripsi>` | Perubahan struktur kode tanpa mengubah fungsionalitas |

### Berkas Submisi

1. **Link Repository GitHub** — Visibility Public + `README.md` Setup Guide + `docker-compose.yml`
2. **Link Video Proof of Work** — Maksimal 7 menit, YouTube Unlisted, menunjukkan jalannya MVP secara lokal
3. **Link Video Promosi Inovasi** — Maksimal 5 menit, YouTube Public
4. **PDF Proposal Inovasi** — Maksimal 20 halaman, tanpa menyebut identitas institusi/kampus

---

## 📊 Bobot Penilaian Juri

| Bobot | Aspek Penilaian |
|-------|----------------|
| **25%** | Implementasi Teknologi & Kematangan Arsitektur — Kesesuaian stack, kebersihan core inference, arsitektur modular, dan kejelasan README |
| **20%** | Orisinalitas & Dampak Sosial — Keunikan solusi AI dan relevansi urgensi masalah logistik di Indonesia |
| **15%** | Kesiapan MVP untuk Babak Final — Ruang lingkup MVP pas (tidak overbuilt / underbuilt) dan fleksibilitas arsitektur |
| **15%** | Video Promosi — Kejelasan storytelling dan kemampuan mengomunikasikan solusi AI |
| **15%** | Kualitas Proposal & Proses Pengembangan — Rincian metodologi, alur dataset, alur integrasi model, dan argumen berbasis data |
| **10%** | Relevansi dengan Tema — Relevansi AI terhadap tema Backbone of the Economy |
| **3.5%** | Bonus Value & Governance |
| **1.5%** | Presensi AIC Talks |
