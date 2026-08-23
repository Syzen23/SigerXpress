# 🐳 Panduan Deployment Docker - SIGER-XPRESS AI

Panduan ini berisi cara untuk mengaktifkan dan menjalankan ketiga layanan (Frontend, Backend Proxy, dan AI-Service) secara bersamaan menggunakan Docker Compose.

## 📋 Prasyarat (Prerequisites)

Pastikan sistem/server kamu sudah terinstal:

- [Docker Engine](https://docs.docker.com/engine/install/)
- [Docker Compose](https://docs.docker.com/compose/install/)

## 🚀 Cara Menjalankan Aplikasi (Deployment)

1. Buka Terminal / Command Prompt.
2. Arahkan _directory_ (Cwd) ke folder **root** aplikasi `siger-xpress` (tempat file `docker-compose.yml` berada).
3. Matikan semua server lokal (seperti `npm run dev` atau `uvicorn`) yang mungkin masih berjalan di background agar port 3000, 5000, dan 8000 tidak bentrok.
4. Jalankan perintah ajaib ini:
   ```bash
   docker-compose up -d --build
   ```
