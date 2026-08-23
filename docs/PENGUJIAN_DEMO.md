# 🧪 Panduan Pengujian Skenario Demo (Untuk Juri)

Kami telah menyediakan **preset skenario simulasi nyata** di setiap menu untuk mempermudah proses penjurian. Berikut panduan cara mengujinya:

---

## 🚚 Tab 1: Route & ETA Optimization

**Fokus Masalah:**
Kemacetan di jalur lintas Sumatera dan inefisiensi penggunaan BBM.

### Cara Uji

1. Pilih **"Skenario 1: Kemacetan (Gudang B. Lampung ➔ Bakauheni ➔ Metro)"** dari dropdown.
2. Klik tombol **Hitung Rute Efisien**.
3. AI akan menghitung rute zig-zag yang paling menghemat BBM sekaligus menghindari kemacetan (**garis merah**).
4. Klik **Simulasi Step-by-Step** untuk melihat pergerakan visual logistik secara langsung di peta.

---

## 🏭 Tab 2: Warehouse Management (3D Bin Packing)

**Fokus Masalah:**
_Dead space_ atau ruang kosong yang terbuang pada penataan kargo.

### Cara Uji

1. Pilih **"Skenario 4: Kargo Ringan, Sedang & Berat"** dari dropdown.
2. Klik tombol **Analisis Ruang Gudang**.
3. AI menggunakan algoritma **First-Fit Decreasing** untuk menyusun kargo secara padat ke dalam **53 rak fisik**.
4. Perhatikan **Peta Grid Spasial**:
   - 🔴 **Heavy Load** ditempatkan di bagian belakang/bawah.
   - 🟦 **Fast Dispatch** ditempatkan di bagian depan dekat pintu.

5. Penempatan tersebut dilakukan untuk meningkatkan efisiensi proses _loading_ dan _dispatch_.

---

## 🚛 Tab 3: Vehicle Matching & LTL Consolidation

**Fokus Masalah:**
Bahaya kontaminasi silang antara makanan dan bahan kimia, serta efisiensi penggunaan armada melalui konsep **LTL (Less Than Truckload)**.

### Cara Uji

1. Pilih **"Skenario 5: Bahaya Kontaminasi Silang"** dari dropdown.
2. Klik tombol **Jodohkan Armada & Kargo**.
3. AI akan mendeteksi potensi bahaya dan menampilkan notifikasi merah:

   > ⚠️ **AI Safety Warning**

4. Sistem akan menolak penggabungan **"Pupuk Kimia"** dengan produk makanan **"Keripik Pisang"** dalam **Box Truck** yang sama.

---

## 📈 Tab 4: Regional Demand Forecasting

**Fokus Masalah:**
Kelangkaan armada pada musim panen atau saat periode arus mudik/balik di penyeberangan Bakauheni.

### Cara Uji

1. Pilih salah satu komoditas, misalnya **Arus Truk Penyeberangan Bakauheni**.
2. Geser slider **Horizon Prediksi** hingga mencapai **12 Bulan**.
3. Klik tombol **Prediksi Demand**.
4. AI berbasis **Time-Series** akan memproyeksikan potensi lonjakan kargo di masa depan.
5. Perhatikan **rekomendasi aksi strategis** yang ditampilkan di sisi kanan bawah.
