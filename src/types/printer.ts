export type PaperWidthMm = 58 | 80;

export interface PaperSpec {
  widthMm: PaperWidthMm;
  maxDots: number;
  charsPerLine: number;
  charsCondensed: number;
}

export const PAPER_SPECS: Record<PaperWidthMm, PaperSpec> = {
  58: {
    widthMm: 58,
    maxDots: 384,
    charsPerLine: 32,
    charsCondensed: 42,
  },
  80: {
    widthMm: 80,
    maxDots: 576,
    charsPerLine: 48,
    charsCondensed: 64,
  },
};

export type PrinterConnectionType = 'bluetooth' | 'ble' | 'tcp' | 'virtual';

export interface PrinterDevice {
  id: string;
  name: string;
  address: string; // MAC address or IP:port
  connectionType: PrinterConnectionType;
  paperWidthMm: PaperWidthMm;
  rssi?: number;
  isPaired?: boolean;
}

export type TextAlign = 'left' | 'center' | 'right';
export type DitherMode = 'floyd-steinberg' | 'atkinson' | 'threshold';

export interface ImageLayoutConfig {
  paperWidthMm: PaperWidthMm;
  offsetX: number; // in dots (-160 .. +160)
  offsetY: number; // top feed in dots (0 .. +240)
  feedBottom: number; // bottom feed lines (1 .. 8)
  scalePercent: number; // 20 .. 150
  rotationDeg: number; // -180 .. +180
  align: TextAlign;
  ditherMode: DitherMode;
  brightness: number; // -80 .. +80
  contrast: number; // -80 .. +80
  autoCut: boolean;
}

export interface ReceiptItem {
  id: string;
  name: string;
  qty: number;
  unitPrice: number;
  discount: number;
}

export interface ReceiptStoreHeader {
  storeName: string;
  branch: string;
  address: string;
  phone: string;
  npwp: string;
  receiptNumber: string;
  cashierName: string;
  dateTime: string;
  dividerChar: '=' | '-';
}

export interface ReceiptLayoutConfig {
  paperWidthMm: PaperWidthMm;
  offsetX: number; // left margin in dots (0 .. 160), can shift left/right
  offsetY: number; // top feed in dots (0 .. 200)
  feedBottom: number; // bottom feed lines (1 .. 10)
  lineSpacing: number; // ESC 3 n (20 .. 50)
  fontSize: 'normal' | 'condensed';
  align: TextAlign;
  autoCut: boolean;
}

export type ReceiptCategory = 'indomaret' | 'alfamart' | 'cafe' | 'laundry' | 'custom';

export interface ReceiptData {
  header: ReceiptStoreHeader;
  items: ReceiptItem[];
  taxPercent: number;
  globalDiscount: number;
  paymentMethod: 'TUNAI' | 'QRIS' | 'DEBIT' | 'TRANSFER';
  paidAmount: number;
  footerLines: string[];
  showQrCode: boolean;
  qrValue: string;
  layout: ReceiptLayoutConfig;
}

export interface ReceiptTemplate {
  id: string;
  name: string;
  category: ReceiptCategory;
  isPreset: boolean;
  data: ReceiptData;
  updatedAt: string;
}

export interface PrintJobResult {
  success: boolean;
  bytesSent: number;
  mode: PrinterConnectionType;
  message: string;
  timestamp: string;
}
