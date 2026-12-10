import { useFocusEffect, useRouter } from 'expo-router';
import {
  Bluetooth,
  CheckCircle2,
  History,
  Image as ImageIcon,
  Printer,
  ReceiptText,
  Unplug,
} from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { usePrinter } from '../../src/context/PrinterContext';
import { loadPrintHistory, PrintHistoryEntry } from '../../src/services/storage';

export default function HomeScreen() {
  const router = useRouter();
  const { connectedPrinter, openConnectModal, disconnectPrinter } = usePrinter();
  const [history, setHistory] = useState<PrintHistoryEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadPrintHistory().then(setHistory);
    }, [])
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {/* Printer Status Card */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <View style={styles.statusIconWrap}>
            {connectedPrinter ? (
              <CheckCircle2 size={22} color="#16A34A" />
            ) : (
              <Bluetooth size={22} color="#0284C7" />
            )}
          </View>
          <View style={styles.statusTextWrap}>
            <Text style={styles.statusLabel}>
              {connectedPrinter ? 'Printer Terhubung' : 'Belum Ada Printer Terhubung'}
            </Text>
            <Text style={styles.statusTitle}>
              {connectedPrinter
                ? `${connectedPrinter.name}`
                : 'Pilih printer thermal 58mm atau 80mm'}
            </Text>
            {connectedPrinter && (
              <Text style={styles.statusMeta}>
                {connectedPrinter.address} • {connectedPrinter.paperWidthMm}mm •{' '}
                {connectedPrinter.connectionType.toUpperCase()}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.statusActions}>
          <Pressable onPress={openConnectModal} style={styles.primaryBtn}>
            <Printer size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>
              {connectedPrinter ? 'Ganti Printer' : 'Konek Printer Thermal'}
            </Text>
          </Pressable>
          {connectedPrinter && (
            <Pressable onPress={disconnectPrinter} style={styles.secondaryBtn}>
              <Unplug size={16} color="#DC2626" />
              <Text style={styles.secondaryBtnText}>Putuskan</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Main Feature Cards */}
      <Text style={styles.sectionTitle}>Menu Cetak Utama</Text>

      <Pressable
        onPress={() => router.push('/(tabs)/image-print')}
        style={({ pressed }) => [styles.featureCard, pressed && styles.cardPressed]}
      >
        <View style={[styles.featureIcon, { backgroundColor: '#E0F2FE' }]}>
          <ImageIcon size={26} color="#0284C7" />
        </View>
        <View style={styles.featureBody}>
          <Text style={styles.featureTitle}>Cetak Gambar & Foto</Text>
          <Text style={styles.featureDesc}>
            Upload gambar, atur ukuran 58mm/80mm, edit tata letak (geser kanan, kiri, atas, bawah), dithering & cetak.
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={() => router.push('/(tabs)/receipt')}
        style={({ pressed }) => [styles.featureCard, pressed && styles.cardPressed]}
      >
        <View style={[styles.featureIcon, { backgroundColor: '#DCFCE7' }]}>
          <ReceiptText size={26} color="#16A34A" />
        </View>
        <View style={styles.featureBody}>
          <Text style={styles.featureTitle}>Cetak Nota / Struk Belanja</Text>
          <Text style={styles.featureDesc}>
            Layout struk ala Indomaret/Alfamart, simpan & muat template, edit item/header/footer, dan geser posisi cetak.
          </Text>
        </View>
      </Pressable>

      {/* Recent Print History */}
      <View style={styles.historyHeader}>
        <History size={16} color="#475569" />
        <Text style={styles.sectionTitle}>Riwayat Cetak Terakhir</Text>
      </View>

      {history.length === 0 ? (
        <View style={styles.emptyHistory}>
          <Text style={styles.emptyText}>
            Belum ada riwayat cetak. Mulai dengan memilih Cetak Gambar atau Nota / Struk.
          </Text>
        </View>
      ) : (
        <View style={styles.historyList}>
          {history.slice(0, 8).map((item) => (
            <View key={item.id} style={styles.historyRow}>
              <View style={styles.historyLeft}>
                <Text style={styles.historyTitle}>
                  {item.jobType === 'image' ? 'Cetak Gambar' : 'Cetak Struk'} • {item.paperWidthMm}mm
                </Text>
                <Text style={styles.historySub}>{item.printerName}</Text>
              </View>
              <View style={styles.historyRight}>
                <Text style={styles.historyBytes}>{item.bytesSent} B</Text>
                <Text
                  style={[
                    styles.historyStatus,
                    item.status === 'simulated' && { color: '#0284C7' },
                  ]}
                >
                  {item.status === 'simulated' ? 'Simulasi' : 'Terkirim'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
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
    paddingBottom: 32,
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 16,
    gap: 14,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTextWrap: {
    flex: 1,
    gap: 2,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  statusMeta: {
    fontSize: 12,
    color: '#0284C7',
    fontVariant: ['tabular-nums'],
  },
  statusActions: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    borderRadius: 10,
    paddingVertical: 12,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  secondaryBtnText: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
  },
  cardPressed: {
    backgroundColor: '#F1F5F9',
  },
  featureIcon: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureBody: {
    flex: 1,
    gap: 4,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  featureDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  emptyHistory: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 16,
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  historyList: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    overflow: 'hidden',
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  historyLeft: {
    gap: 2,
    flex: 1,
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  historySub: {
    fontSize: 11,
    color: '#64748B',
  },
  historyRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  historyBytes: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    fontVariant: ['tabular-nums'],
  },
  historyStatus: {
    fontSize: 11,
    fontWeight: '600',
    color: '#16A34A',
  },
});
