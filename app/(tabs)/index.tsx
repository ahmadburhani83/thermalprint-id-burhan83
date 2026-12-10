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
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
      {/* Compact Printer Bar */}
      <View style={styles.statusCard}>
        <View style={styles.statusLeft}>
          {connectedPrinter ? (
            <CheckCircle2 size={22} color="#16A34A" />
          ) : (
            <Bluetooth size={22} color="#0284C7" />
          )}
          <View style={styles.statusText}>
            <Text style={styles.statusTitle} numberOfLines={1}>
              {connectedPrinter ? connectedPrinter.name : 'Printer Belum Terhubung'}
            </Text>
            {connectedPrinter && (
              <Text style={styles.statusMeta}>
                {connectedPrinter.paperWidthMm}mm • {connectedPrinter.address}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.statusActions}>
          <Pressable onPress={openConnectModal} style={styles.iconActionBtn}>
            <Printer size={18} color="#FFFFFF" />
          </Pressable>
          {connectedPrinter && (
            <Pressable onPress={disconnectPrinter} style={styles.disconnectBtn}>
              <Unplug size={18} color="#DC2626" />
            </Pressable>
          )}
        </View>
      </View>

      {/* Icon Grid Actions */}
      <View style={styles.grid}>
        <Pressable
          onPress={() => router.push('/(tabs)/image-print')}
          style={({ pressed }) => [styles.gridCard, pressed && styles.cardPressed]}
        >
          <View style={[styles.gridIcon, { backgroundColor: '#E0F2FE' }]}>
            <ImageIcon size={30} color="#0284C7" />
          </View>
          <Text style={styles.gridLabel}>Cetak Gambar</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(tabs)/receipt')}
          style={({ pressed }) => [styles.gridCard, pressed && styles.cardPressed]}
        >
          <View style={[styles.gridIcon, { backgroundColor: '#DCFCE7' }]}>
            <ReceiptText size={30} color="#16A34A" />
          </View>
          <Text style={styles.gridLabel}>Nota / Struk</Text>
        </Pressable>
      </View>

      {/* Compact History */}
      {history.length > 0 && (
        <View style={styles.historyWrap}>
          <View style={styles.historyHead}>
            <History size={15} color="#64748B" />
            <Text style={styles.historyHeadText}>Riwayat</Text>
          </View>
          <View style={styles.historyList}>
            {history.slice(0, 6).map((item) => (
              <View key={item.id} style={styles.historyRow}>
                {item.jobType === 'image' ? (
                  <ImageIcon size={16} color="#0284C7" />
                ) : (
                  <ReceiptText size={16} color="#16A34A" />
                )}
                <Text style={styles.historyName} numberOfLines={1}>
                  {item.printerName} ({item.paperWidthMm}mm)
                </Text>
                <Text style={styles.historyBytes}>{item.bytesSent} B</Text>
              </View>
            ))}
          </View>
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
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  statusText: {
    flex: 1,
    gap: 2,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  statusMeta: {
    fontSize: 11,
    color: '#64748B',
    fontVariant: ['tabular-nums'],
  },
  statusActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconActionBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disconnectBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
  },
  gridCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    gap: 10,
  },
  cardPressed: {
    backgroundColor: '#F1F5F9',
  },
  gridIcon: {
    width: 58,
    height: 58,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  historyWrap: {
    gap: 8,
  },
  historyHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyHeadText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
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
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  historyName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  historyBytes: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    fontVariant: ['tabular-nums'],
  },
});
