import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function TermsScreen() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Syarat & Ketentuan — ThermalPrint ID</Text>
      <Text style={styles.updated}>Terakhir diperbarui: 11 Desember 2026</Text>

      <View style={styles.section}>
        <Text style={styles.heading}>1. Penggunaan Aplikasi</Text>
        <Text style={styles.body}>
          ThermalPrint ID disediakan sebagai alat bantu cetak gambar dan nota/struk untuk printer thermal 58mm dan 80mm berbasis protokol ESC/POS. Pengguna bertanggung jawab penuh atas isi teks, gambar, merek dagang, serta keabsahan dokumen/struk yang dicetak.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>2. Kompatibilitas Perangkat Keras</Text>
        <Text style={styles.body}>
          Aplikasi mendukung printer thermal standar ESC/POS melalui Bluetooth Classic/BLE maupun WiFi/LAN (TCP Port 9100). Fitur pemotongan kertas otomatis (Auto-Cut) bergantung pada dukungan perangkat keras printer Anda.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>3. Batasan Tanggung Jawab</Text>
        <Text style={styles.body}>
          Pengembang tidak bertanggung jawab atas kehilangan data lokal akibat penghapusan aplikasi atau reset perangkat. Lakukan pencadangan data transaksi penting secara berkala.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 18, gap: 14 },
  title: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  updated: { fontSize: 12, color: '#64748B' },
  section: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  heading: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  body: { fontSize: 13, color: '#334155', lineHeight: 20 },
});
