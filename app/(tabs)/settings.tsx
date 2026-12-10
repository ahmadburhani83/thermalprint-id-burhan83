import { useRouter } from 'expo-router';
import {
  ChevronRight,
  FileText,
  Printer,
  ShieldCheck,
  Trash2,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { usePrinter } from '../../src/context/PrinterContext';

export default function SettingsScreen() {
  const router = useRouter();
  const { connectedPrinter, openConnectModal } = usePrinter();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Perangkat Printer</Text>
        <Pressable onPress={openConnectModal} style={styles.row}>
          <View style={styles.rowLeft}>
            <Printer size={18} color="#0284C7" />
            <View>
              <Text style={styles.rowTitle}>Koneksi Printer Thermal</Text>
              <Text style={styles.rowSub}>
                {connectedPrinter ? connectedPrinter.name : 'Belum terhubung'}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color="#94A3B8" />
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Privasi, Ketentuan & Data Pengguna</Text>
        <Pressable onPress={() => router.push('/privacy')} style={styles.row}>
          <View style={styles.rowLeft}>
            <ShieldCheck size={18} color="#16A34A" />
            <Text style={styles.rowTitle}>Kebijakan Privasi</Text>
          </View>
          <ChevronRight size={18} color="#94A3B8" />
        </Pressable>

        <Pressable onPress={() => router.push('/terms')} style={styles.row}>
          <View style={styles.rowLeft}>
            <FileText size={18} color="#0F172A" />
            <Text style={styles.rowTitle}>Syarat & Ketentuan</Text>
          </View>
          <ChevronRight size={18} color="#94A3B8" />
        </Pressable>

        <Pressable onPress={() => router.push('/delete-account')} style={styles.row}>
          <View style={styles.rowLeft}>
            <Trash2 size={18} color="#DC2626" />
            <Text style={[styles.rowTitle, { color: '#DC2626' }]}>
              Hapus Data Lokal & Riwayat
            </Text>
          </View>
          <ChevronRight size={18} color="#94A3B8" />
        </Pressable>
      </View>

      <Text style={styles.version}>ThermalPrint ID v1.0.0 • ESC/POS 58mm & 80mm</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  rowSub: {
    fontSize: 12,
    color: '#64748B',
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 8,
  },
});
