import { PermissionsAndroid, Platform } from 'react-native';
import { ThermalBluetooth } from '../../modules/thermal-bluetooth/src';
import { PaperWidthMm, PrinterDevice, PrintJobResult } from '../types/printer';

export const VIRTUAL_PRINTERS: PrinterDevice[] = [
  {
    id: 'virtual-58',
    name: 'Virtual 58mm',
    address: 'SIMULASI:58MM',
    connectionType: 'virtual',
    paperWidthMm: 58,
    isPaired: true,
  },
  {
    id: 'virtual-80',
    name: 'Virtual 80mm',
    address: 'SIMULASI:80MM',
    connectionType: 'virtual',
    paperWidthMm: 80,
    isPaired: true,
  },
];

function inferPaperWidth(name: string): PaperWidthMm {
  const upper = name.toUpperCase();
  if (
    upper.includes('80') ||
    upper.includes('TM-T') ||
    upper.includes('802') ||
    upper.includes('8001')
  ) {
    return 80;
  }
  return 58;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Requests Android 12+ Bluetooth & Location permissions cleanly before scanning.
 */
export async function requestAndroidPrinterPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : 33;
    if (apiLevel >= 31) {
      const results = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
      return (
        results[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] ===
          PermissionsAndroid.RESULTS.GRANTED &&
        results[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] ===
          PermissionsAndroid.RESULTS.GRANTED
      );
    }
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

/**
 * Scans real paired + nearby Bluetooth thermal printers (e.g. RPP02N, Xprinter, Panda).
 */
export async function scanThermalPrinters(deepScan = false): Promise<PrinterDevice[]> {
  const granted = await requestAndroidPrinterPermissions();
  if (!granted && Platform.OS === 'android') {
    throw new Error('Izin Bluetooth diperlukan untuk mencari printer.');
  }

  if (ThermalBluetooth) {
    const rawList = deepScan
      ? await ThermalBluetooth.scanDevices()
      : await ThermalBluetooth.getPairedDevices();

    const btDevices: PrinterDevice[] = rawList.map((d) => ({
      id: `bt-${d.address}`,
      name: d.name || 'Bluetooth Printer',
      address: d.address,
      connectionType: 'bluetooth',
      paperWidthMm: inferPaperWidth(d.name || ''),
      isPaired: d.isPaired,
    }));

    return [...btDevices, ...VIRTUAL_PRINTERS];
  }

  return VIRTUAL_PRINTERS;
}

export async function connectThermalPrinter(device: PrinterDevice): Promise<void> {
  if (device.connectionType === 'virtual' || device.connectionType === 'tcp') {
    return;
  }
  if (!ThermalBluetooth) {
    throw new Error('Modul Bluetooth native tidak tersedia di Expo Go. Gunakan APK build.');
  }
  await ThermalBluetooth.connect(device.address);
}

export async function disconnectThermalPrinter(): Promise<void> {
  if (ThermalBluetooth) {
    await ThermalBluetooth.disconnect();
  }
}

/**
 * Sends raw ESC/POS bytes to RPP02N / Bluetooth SPP or WiFi TCP 9100 printer.
 */
export async function sendEscPosBytes(
  device: PrinterDevice,
  payload: Uint8Array
): Promise<PrintJobResult> {
  if (device.connectionType === 'virtual') {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return {
      success: true,
      bytesSent: payload.length,
      mode: 'virtual',
      message: `Simulasi OK (${payload.length} B)`,
      timestamp: new Date().toISOString(),
    };
  }

  if (!ThermalBluetooth) {
    throw new Error('Modul Bluetooth native tidak aktif. Install APK hasil build.');
  }

  const base64Payload = uint8ArrayToBase64(payload);

  if (device.connectionType === 'tcp') {
    const [host, portStr] = device.address.split(':');
    const port = Number(portStr || 9100);
    if (!host) {
      throw new Error('IP printer tidak valid.');
    }
    const bytesSent = await ThermalBluetooth.printTcp(host, port, base64Payload);
    return {
      success: true,
      bytesSent,
      mode: 'tcp',
      message: `Terkirim ${bytesSent} B ke ${host}:${port}`,
      timestamp: new Date().toISOString(),
    };
  }

  const bytesSent = await ThermalBluetooth.printBluetooth(device.address, base64Payload);
  return {
    success: true,
    bytesSent,
    mode: device.connectionType,
    message: `Tercetak ${bytesSent} B → ${device.name}`,
    timestamp: new Date().toISOString(),
  };
}
