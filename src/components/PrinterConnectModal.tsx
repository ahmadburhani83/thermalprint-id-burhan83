import {
  Bluetooth,
  CheckCircle2,
  Printer,
  RefreshCw,
  Wifi,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { usePrinter } from '../context/PrinterContext';
import { scanThermalPrinters } from '../services/printerTransport';
import { PaperWidthMm, PrinterDevice } from '../types/printer';

export function PrinterConnectModal() {
  const {
    connectedPrinter,
    isConnectModalOpen,
    closeConnectModal,
    connectAndPrintIfPending,
    printTestPage,
  } = usePrinter();

  const [tab, setTab] = useState<'bluetooth' | 'tcp'>('bluetooth');
  const [devices, setDevices] = useState<PrinterDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  const [ipAddress, setIpAddress] = useState('192.168.1.100');
  const [tcpPort, setTcpPort] = useState('9100');
  const [tcpPaperWidth, setTcpPaperWidth] = useState<PaperWidthMm>(80);

  const runScan = async () => {
    setScanning(true);
    try {
      const found = await scanThermalPrinters();
      setDevices(found);
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    if (isConnectModalOpen) {
      runScan();
    }
  }, [isConnectModalOpen]);

  const handleConnect = async (device: PrinterDevice) => {
    setConnectingId(device.id);
    try {
      await connectAndPrintIfPending(device);
    } catch (err) {
      Alert.alert('Gagal Konek', err instanceof Error ? err.message : 'Tidak dapat terhubung ke printer.');
    } finally {
      setConnectingId(null);
    }
  };

  const handleTestPrint = async (device: PrinterDevice) => {
    setTestingId(device.id);
    try {
      const res = await printTestPage(device);
      Alert.alert('Test Print Berhasil', res.message);
    } catch (err) {
      Alert.alert('Test Print Gagal', err instanceof Error ? err.message : 'Periksa koneksi printer.');
    } finally {
      setTestingId(null);
    }
  };

  const handleConnectTcp = async () => {
    const cleanIp = ipAddress.trim();
    const cleanPort = tcpPort.trim() || '9100';
    if (!cleanIp) {
      Alert.alert('IP Kosong', 'Masukkan alamat IP printer thermal WiFi/LAN.');
      return;
    }
    const tcpDevice: PrinterDevice = {
      id: `tcp-${cleanIp}-${cleanPort}`,
      name: `Printer WiFi ${cleanIp}`,
      address: `${cleanIp}:${cleanPort}`,
      connectionType: 'tcp',
      paperWidthMm: tcpPaperWidth,
      isPaired: true,
    };
    await handleConnect(tcpDevice);
  };

  return (
    <Modal
      visible={isConnectModalOpen}
      animationType="slide"
      transparent
      onRequestClose={closeConnectModal}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Printer size={20} color="#0284C7" />
              <Text style={styles.headerTitle}>Konek ke Printer Thermal</Text>
            </View>
            <Pressable onPress={closeConnectModal} style={styles.closeBtn}>
              <X size={20} color="#475569" />
            </Pressable>
          </View>

          <Text style={styles.subtitle}>
            Pilih printer thermal 58mm atau 80mm untuk mulai mencetak.
          </Text>

          <View style={styles.tabs}>
            <Pressable
              onPress={() => setTab('bluetooth')}
              style={[styles.tabBtn, tab === 'bluetooth' && styles.tabBtnActive]}
            >
              <Bluetooth size={16} color={tab === 'bluetooth' ? '#0F172A' : '#64748B'} />
              <Text style={[styles.tabText, tab === 'bluetooth' && styles.tabTextActive]}>
                Bluetooth / Simulasi
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('tcp')}
              style={[styles.tabBtn, tab === 'tcp' && styles.tabBtnActive]}
            >
              <Wifi size={16} color={tab === 'tcp' ? '#0F172A' : '#64748B'} />
              <Text style={[styles.tabText, tab === 'tcp' && styles.tabTextActive]}>
                WiFi / LAN (TCP)
              </Text>
            </Pressable>
          </View>

          {tab === 'bluetooth' ? (
            <>
              <View style={styles.scanRow}>
                <Text style={styles.sectionLabel}>Perangkat Terdeteksi ({devices.length})</Text>
                <Pressable onPress={runScan} disabled={scanning} style={styles.scanBtn}>
                  {scanning ? (
                    <ActivityIndicator size="small" color="#0284C7" />
                  ) : (
                    <RefreshCw size={14} color="#0284C7" />
                  )}
                  <Text style={styles.scanBtnText}>
                    {scanning ? 'Memindai...' : 'Pindai Ulang'}
                  </Text>
                </Pressable>
              </View>

              <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
                {devices.map((dev) => {
                  const isConnected = connectedPrinter?.id === dev.id;
                  const isBusy = connectingId === dev.id;
                  return (
                    <View
                      key={dev.id}
                      style={[styles.deviceCard, isConnected && styles.deviceCardConnected]}
                    >
                      <View style={styles.deviceInfo}>
                        <View style={styles.deviceTopRow}>
                          <Text style={styles.deviceName}>{dev.name}</Text>
                          <View style={styles.widthBadge}>
                            <Text style={styles.widthBadgeText}>{dev.paperWidthMm}mm</Text>
                          </View>
                        </View>
                        <Text style={styles.deviceAddress}>
                          {dev.address} • {dev.connectionType.toUpperCase()}
                        </Text>
                      </View>

                      <View style={styles.deviceActions}>
                        <Pressable
                          onPress={() => handleTestPrint(dev)}
                          disabled={testingId === dev.id}
                          style={styles.testBtn}
                        >
                          <Text style={styles.testBtnText}>
                            {testingId === dev.id ? '...' : 'Test'}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => handleConnect(dev)}
                          disabled={isBusy}
                          style={[styles.connectBtn, isConnected && styles.connectBtnDone]}
                        >
                          {isBusy ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : isConnected ? (
                            <View style={styles.connectedRow}>
                              <CheckCircle2 size={14} color="#FFFFFF" />
                              <Text style={styles.connectBtnText}>Terhubung</Text>
                            </View>
                          ) : (
                            <Text style={styles.connectBtnText}>Konek & Cetak</Text>
                          )}
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            </>
          ) : (
            <View style={styles.tcpForm}>
              <Text style={styles.inputLabel}>Alamat IP Printer</Text>
              <TextInput
                value={ipAddress}
                onChangeText={setIpAddress}
                placeholder="192.168.1.100"
                keyboardType="numeric"
                style={styles.input}
              />
              <Text style={styles.inputLabel}>Port ESC/POS (Default 9100)</Text>
              <TextInput
                value={tcpPort}
                onChangeText={setTcpPort}
                placeholder="9100"
                keyboardType="number-pad"
                style={styles.input}
              />
              <Text style={styles.inputLabel}>Ukuran Kertas Printer</Text>
              <View style={styles.tcpPaperRow}>
                {([58, 80] as PaperWidthMm[]).map((mm) => (
                  <Pressable
                    key={mm}
                    onPress={() => setTcpPaperWidth(mm)}
                    style={[
                      styles.tcpPaperBtn,
                      tcpPaperWidth === mm && styles.tcpPaperBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tcpPaperText,
                        tcpPaperWidth === mm && styles.tcpPaperTextActive,
                      ]}
                    >
                      {mm}mm
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={handleConnectTcp} style={styles.tcpSubmitBtn}>
                <Text style={styles.tcpSubmitText}>Konek WiFi & Cetak</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    maxHeight: '85%',
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#0F172A',
  },
  scanRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#E0F2FE',
  },
  scanBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0284C7',
  },
  list: {
    maxHeight: 340,
  },
  listContent: {
    gap: 8,
    paddingBottom: 12,
  },
  deviceCard: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8FAFC',
    gap: 10,
  },
  deviceCardConnected: {
    borderColor: '#0284C7',
    backgroundColor: '#F0F9FF',
  },
  deviceInfo: {
    gap: 4,
  },
  deviceTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  deviceName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  widthBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  widthBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  deviceAddress: {
    fontSize: 12,
    color: '#64748B',
    fontVariant: ['tabular-nums'],
  },
  deviceActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  testBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  testBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  connectBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#0284C7',
  },
  connectBtnDone: {
    backgroundColor: '#16A34A',
  },
  connectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  connectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  tcpForm: {
    gap: 10,
    paddingBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  tcpPaperRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tcpPaperBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  tcpPaperBtnActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  tcpPaperText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  tcpPaperTextActive: {
    color: '#FFFFFF',
  },
  tcpSubmitBtn: {
    backgroundColor: '#0284C7',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  tcpSubmitText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
