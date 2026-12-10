import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function PrivacyPolicyScreen() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Kebijakan Privasi — ThermalPrint ID</Text>
      <Text style={styles.updated}>Terakhir diperbarui: 11 Desember 2026</Text>

      <View style={styles.section}>
        <Text style={styles.heading}>1. Pemrosesan Data Lokal (Offline-First)</Text>
        <Text style={styles.body}>
          ThermalPrint ID memproses seluruh gambar, template nota/struk, profil printer, dan riwayat cetak 100% secara lokal di perangkat Android Anda. Kami tidak mengunggah gambar, daftar transaksi, maupun data pelanggan Anda ke server eksternal mana pun.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>2. Izin Perangkat yang Digunakan</Text>
        <Text style={styles.body}>
          • Bluetooth & Lokasi: Diperlukan oleh sistem operasi Android untuk memindai dan menghubungkan printer thermal Bluetooth 58mm/80mm.{'\n'}
          • Galeri & Kamera: Hanya digunakan saat Anda memilih atau memotret gambar untuk dicetak ke printer thermal.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>3. Hak Penghapusan Data (UU PDP No. 27/2022 & GDPR)</Text>
        <Text style={styles.body}>
          Anda memiliki hak penuh untuk menghapus seluruh template kustom, profil printer tersimpan, dan riwayat cetak kapan saja melalui menu Pengaturan → Hapus Data Lokal & Riwayat.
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
