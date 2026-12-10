import AsyncStorage from '@react-native-async-storage/async-storage';
import { PRESET_RECEIPT_TEMPLATES } from '../escpos/templates';
import { PrinterDevice, ReceiptTemplate } from '../types/printer';

const KEYS = {
  TEMPLATES: '@thermalprint/templates_v1',
  SAVED_PRINTERS: '@thermalprint/printers_v1',
  LAST_PRINTER_ID: '@thermalprint/last_printer_v1',
  PRINT_HISTORY: '@thermalprint/history_v1',
};

export interface PrintHistoryEntry {
  id: string;
  jobType: 'image' | 'receipt';
  printerName: string;
  paperWidthMm: 58 | 80;
  bytesSent: number;
  status: 'success' | 'simulated' | 'failed';
  createdAt: string;
}

export async function loadReceiptTemplates(): Promise<ReceiptTemplate[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.TEMPLATES);
    if (!raw) return PRESET_RECEIPT_TEMPLATES;
    const customTemplates: ReceiptTemplate[] = JSON.parse(raw);
    return [...PRESET_RECEIPT_TEMPLATES, ...customTemplates.filter((t) => !t.isPreset)];
  } catch {
    return PRESET_RECEIPT_TEMPLATES;
  }
}

export async function saveCustomTemplate(template: ReceiptTemplate): Promise<ReceiptTemplate[]> {
  const all = await loadReceiptTemplates();
  const customOnly = all.filter((t) => !t.isPreset && t.id !== template.id);
  const nextCustom = [{ ...template, isPreset: false, updatedAt: new Date().toISOString() }, ...customOnly];
  await AsyncStorage.setItem(KEYS.TEMPLATES, JSON.stringify(nextCustom));
  return [...PRESET_RECEIPT_TEMPLATES, ...nextCustom];
}

export async function deleteCustomTemplate(id: string): Promise<ReceiptTemplate[]> {
  const all = await loadReceiptTemplates();
  const nextCustom = all.filter((t) => !t.isPreset && t.id !== id);
  await AsyncStorage.setItem(KEYS.TEMPLATES, JSON.stringify(nextCustom));
  return [...PRESET_RECEIPT_TEMPLATES, ...nextCustom];
}

export async function loadSavedPrinters(): Promise<PrinterDevice[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SAVED_PRINTERS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function savePrinterDevice(device: PrinterDevice): Promise<PrinterDevice[]> {
  const existing = await loadSavedPrinters();
  const filtered = existing.filter((d) => d.id !== device.id);
  const next = [device, ...filtered].slice(0, 10);
  await AsyncStorage.setItem(KEYS.SAVED_PRINTERS, JSON.stringify(next));
  await AsyncStorage.setItem(KEYS.LAST_PRINTER_ID, device.id);
  return next;
}

export async function loadPrintHistory(): Promise<PrintHistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.PRINT_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function appendPrintHistory(entry: PrintHistoryEntry): Promise<void> {
  const current = await loadPrintHistory();
  const next = [entry, ...current].slice(0, 50);
  await AsyncStorage.setItem(KEYS.PRINT_HISTORY, JSON.stringify(next));
}

export async function clearAllLocalData(): Promise<void> {
  await AsyncStorage.multiRemove([
    KEYS.TEMPLATES,
    KEYS.SAVED_PRINTERS,
    KEYS.LAST_PRINTER_ID,
    KEYS.PRINT_HISTORY,
  ]);
}
