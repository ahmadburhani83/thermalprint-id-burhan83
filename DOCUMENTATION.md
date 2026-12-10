# Dokumentasi Teknis — ThermalPrint ID

## 1. Arsitektur Proyek
Aplikasi dibangun menggunakan **React Native + Expo (SDK 53+)** dengan **Expo Router v4**, **TypeScript strict**, dan engine **ESC/POS** murni TypeScript (`src/escpos/`).

```
apk-orinter-thermal/
├── app/                          # Expo Router v4 screens
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Bottom tab navigation
│   │   ├── index.tsx             # Beranda & Quick Status Printer
│   │   ├── image-print.tsx       # Editor Cetak Gambar + Geser Tata Letak
│   │   ├── receipt.tsx           # Editor Nota/Struk ala Indomaret + Template
│   │   └── settings.tsx          # Pengaturan & Link Legal/Privasi
│   ├── privacy.tsx               # Kebijakan Privasi
│   ├── terms.tsx                 # Syarat & Ketentuan
│   ├── delete-account.tsx        # Hapus Data Lokal
│   └── _layout.tsx               # Root Stack + PrinterProvider
├── src/
│   ├── escpos/
│   │   ├── commands.ts           # Konstanta & builder perintah ESC/POS (58mm/80mm)
│   │   ├── imageRasterizer.ts    # Dithering (Floyd-Steinberg/Atkinson/Threshold) + GS v 0 + Offset X/Y
│   │   ├── receiptBuilder.ts     # Formatter struk Indomaret/ritel + Offset X/Y
│   │   └── templates.ts          # Preset template (Indomaret, Alfamart, Cafe, Laundry)
│   ├── services/
│   │   ├── printerTransport.ts   # Abstraksi Bluetooth / WiFi TCP 9100 / Virtual Printer
│   │   └── storage.ts            # Penyimpanan lokal template & profil printer
│   ├── components/
│   │   ├── PrinterConnectModal.tsx # Dialog Connect Printer Thermal
│   │   ├── LayoutNudgePad.tsx      # Kontrol geser Kanan/Kiri/Atas/Bawah
│   │   └── ThermalPaperPreview.tsx # Kanvas preview kertas 58mm/80mm
│   └── types/
│       └── printer.ts            # Tipe data TypeScript
├── __tests__/                    # Unit tests (Vitest)
├── .github/workflows/
│   └── build-android-apk.yml     # CI otomatis build Android APK
├── PRD.md
├── ERD.md
└── DOCUMENTATION.md
```

## 2. Perintah ESC/POS yang Didukung
- `ESC @` (`0x1B 0x40`): Inisialisasi printer.
- `ESC a n` (`0x1B 0x61 n`): Alignment (0=Kiri, 1=Tengah, 2=Kanan).
- `ESC ! n`: Mode font (Normal, Bold, Double Height/Width, Condensed).
- `ESC 3 n`: Line spacing.
- `GS L nL nH`: Left margin (digunakan untuk geser kiri/kanan pada struk).
- `GS v 0 m xL xH yL yH d1...dk`: Cetak gambar raster 1-bit monochrome dengan dukungan offset X/Y.
- `GS V m`: Potong kertas (cut paper untuk printer 80mm yang mendukung auto-cutter).

## 3. Cara Build APK Android
1. **Via EAS Build (Cloud Expo)**:
   ```bash
   npm install -g eas-cli
   eas login
   eas build -p android --profile preview
   ```
2. **Via GitHub Actions**:
   Push repo ke GitHub, workflow `.github/workflows/build-android-apk.yml` akan otomatis menjalankan `npx expo prebuild --platform android` dan `./gradlew assembleRelease` lalu menghasilkan artifact `app-release.apk`.
3. **Via Android Studio / Gradle Lokal**:
   ```bash
   npx expo prebuild --platform android
   cd android
   ./gradlew assembleRelease
   ```
   File APK berada di `android/app/build/outputs/apk/release/app-release.apk`.
