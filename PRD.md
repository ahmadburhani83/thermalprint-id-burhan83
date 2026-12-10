# Product Requirements Document (PRD) — ThermalPrint ID (Android 58mm & 80mm)

## 1. Ringkasan Produk
**ThermalPrint ID** adalah aplikasi Android untuk mencetak gambar dan nota/struk belanja pada printer thermal ukuran **58mm (384 dots / 32 kolom)** dan **80mm (576 dots / 48 kolom)** melalui koneksi Bluetooth maupun WiFi/LAN (TCP Port 9100).

## 2. Target Pengguna
- Pemilik toko ritel / minimarket, warung, UMKM, kasir, kafe, dan jasa laundry.
- Pengguna yang membutuhkan cetak gambar/logo/label serta struk transaksi ala Indomaret/Alfamart dengan kontrol tata letak presisi.

## 3. Fitur Utama & Spesifikasi Teknis

### 3.1 Pemilihan Ukuran Kertas
- **58mm**: Lebar cetak efektif 384 px (48mm printable area), 32 karakter per baris (Font A).
- **80mm**: Lebar cetak efektif 576 px (72mm printable area), 48 karakter per baris (Font A).

### 3.2 Mode Cetak Gambar (Image Print & Layout Editor)
- Upload / pilih gambar dari Galeri atau Kamera (`expo-image-picker`).
- **Kontrol Tata Letak (Geser Kanan, Kiri, Atas, Bawah)**:
  - D-Pad interaktif & gesture geser langsung pada kanvas kertas thermal.
  - Offset X (`-120` s/d `+120` dots) dan Offset Y (`0` s/d `+200` dots / feed).
  - Skala / Zoom (`25%` – `150%`) dan tombol cepat Fit Width.
  - Alignment cepat: Kiri, Tengah, Kanan.
- **Pengolahan Citra Thermal**:
  - Mode konversi 1-bit monochrome: **Floyd-Steinberg Dithering**, **Atkinson Dithering**, dan **Threshold**.
  - Pengaturan Brightness & Contrast sebelum konversi ke perintah ESC/POS `GS v 0` (raster bit image).
- Tombol **Cetak** memicu **Dialog Connect Printer Thermal** jika belum terhubung, lalu mengirim byte ESC/POS ke printer.

### 3.3 Mode Cetak Nota / Struk (Receipt Editor Ala Indomaret)
- **Layout Struk Indomaret / Ritel Modern**:
  - Header: Nama Toko, Cabang, Alamat, Telepon, NPWP, Pemisah garis `================================` / `--------------------------------`.
  - Metadata Transaksi: No. Struk, Tanggal & Jam, Nama Kasir.
  - Daftar Item: Nama Produk, Qty x Harga Satuan, Diskon item, Total per baris rata kanan.
  - Ringkasan Pembayaran: Total Item, Subtotal, Diskon, PPN (opsional), Total Belanja, Tunai/QRIS/Debit, Kembalian.
  - Footer: Ucapan terima kasih, info promo/layanan konsumen, QR Code transaksi (opsional).
- **Fitur Template**:
  - Preset bawaan: *Indomaret Minimarket*, *Alfamart Ritel*, *Cafe & Resto*, *Laundry Kiloan*, *Struk Polos*.
  - Simpan template kustom ke penyimpanan lokal (`AsyncStorage`), muat ulang, duplikasi, dan hapus.
- **Editor Tata Letak Nota (Geser Kanan, Kiri, Atas, Bawah)**:
  - Offset X (margin kiri/kanan dalam dots/spasi) dan Offset Y (margin atas & feed bawah).
  - D-Pad geser atas/bawah/kiri/kanan + preview langsung di kertas thermal 58mm/80mm.
  - Pengaturan jarak baris (*line spacing*) dan ukuran teks (*Normal / Condensed*).
- Tombol **Cetak** memicu **Dialog Connect Printer Thermal**, konek, lalu cetak.

### 3.4 Dialog Connect Printer Thermal
- Pemindaian & koneksi **Bluetooth** (Bluetooth Classic SPP / BLE) serta **WiFi / LAN (IP + Port 9100)**.
- Mode **Virtual Printer Preview** untuk simulasi cetak tanpa perangkat keras.
- Menampilkan status koneksi, nama perangkat, alamat MAC/IP, tombol **Test Print**, dan **Konek & Cetak**.

### 3.5 Kepatuhan Hukum & Privasi
- Halaman **Kebijakan Privasi** (`/privacy`), **Syarat & Ketentuan** (`/terms`), dan **Hapus Data Lokal** (`/delete-account`) sesuai UU PDP No. 27/2022, GDPR, dan kebijakan Google Play.

## 4. Non-Functional Requirements (NFR)
- **Offline-first**: Seluruh template, riwayat, dan generator ESC/POS berjalan 100% lokal di perangkat Android tanpa ketergantungan server.
- **Responsivitas**: Preview kanvas 60fps; generasi byte ESC/POS untuk gambar 576x576px selesai < 400ms.
- **Keamanan & Izin Android**: Hanya meminta izin Bluetooth (`BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, `ACCESS_FINE_LOCATION`) dan Galeri/Kamera saat dibutuhkan.
