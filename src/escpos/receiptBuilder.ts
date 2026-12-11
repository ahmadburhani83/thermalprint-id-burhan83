import { PAPER_SPECS, ReceiptData } from '../types/printer';
import { EscPosBuilder } from './commands';

export interface ReceiptTotals {
  totalItems: number;
  subtotal: number;
  itemDiscounts: number;
  taxAmount: number;
  grandTotal: number;
  changeAmount: number;
}

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const absStr = Math.abs(rounded).toString();
  const formatted = absStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${formatted}`;
}

export function calculateReceiptTotals(data: ReceiptData): ReceiptTotals {
  let totalItems = 0;
  let subtotal = 0;
  let itemDiscounts = 0;

  for (const item of data.items) {
    totalItems += item.qty;
    subtotal += item.qty * item.unitPrice;
    itemDiscounts += item.discount;
  }

  const afterDiscount = Math.max(0, subtotal - itemDiscounts - data.globalDiscount);
  const taxAmount = Math.round((afterDiscount * Math.max(0, data.taxPercent)) / 100);
  const grandTotal = afterDiscount + taxAmount;
  const changeAmount = Math.max(0, data.paidAmount - grandTotal);

  return {
    totalItems,
    subtotal,
    itemDiscounts,
    taxAmount,
    grandTotal,
    changeAmount,
  };
}

function padTwoCol(left: string, right: string, width: number): string {
  const maxLeft = Math.max(1, width - right.length - 1);
  const clippedLeft = left.length > maxLeft ? left.slice(0, maxLeft) : left;
  const spaces = Math.max(1, width - clippedLeft.length - right.length);
  return `${clippedLeft}${' '.repeat(spaces)}${right}`;
}

function centerText(text: string, width: number): string {
  if (text.length >= width) return text.slice(0, width);
  const pad = Math.floor((width - text.length) / 2);
  return `${' '.repeat(pad)}${text}`;
}

function wrapText(text: string, width: number): string[] {
  if (!text) return [];
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word.slice(0, width);
    } else if (current.length + 1 + word.length <= width) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word.slice(0, width);
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates plain-text lines matching Indomaret/retail receipt layout for 58mm or 80mm.
 * Used identically by both the live preview and the ESC/POS printer stream.
 */
export function buildReceiptLines(data: ReceiptData): string[] {
  const spec = PAPER_SPECS[data.layout.paperWidthMm];
  const width =
    data.layout.fontSize === 'condensed' ? spec.charsCondensed : spec.charsPerLine;
  const divider = data.header.dividerChar.repeat(width);
  const lines: string[] = [];

  // Header
  if (data.header.storeName) lines.push(centerText(data.header.storeName.toUpperCase(), width));
  if (data.header.branch) lines.push(centerText(data.header.branch.toUpperCase(), width));
  for (const addrLine of wrapText(data.header.address.toUpperCase(), width)) {
    lines.push(centerText(addrLine, width));
  }
  if (data.header.phone) lines.push(centerText(data.header.phone.toUpperCase(), width));
  if (data.header.npwp) lines.push(centerText(data.header.npwp.toUpperCase(), width));

  lines.push(divider);
  lines.push(padTwoCol(data.header.dateTime, data.header.cashierName, width));
  lines.push(padTwoCol(`NO: ${data.header.receiptNumber}`, `${data.layout.paperWidthMm}MM`, width));
  lines.push(divider);

  // Items (Indomaret style: Item name on line 1, Qty x Price + Line Total on line 2)
  for (const item of data.items) {
    const lineTotal = Math.max(0, item.qty * item.unitPrice - item.discount);
    lines.push(item.name.toUpperCase().slice(0, width));
    const qtyPrice = `  ${item.qty} x ${formatRupiah(item.unitPrice)}`;
    lines.push(padTwoCol(qtyPrice, formatRupiah(lineTotal), width));
    if (item.discount > 0) {
      lines.push(padTwoCol('  DISKON ITEM', `-${formatRupiah(item.discount)}`, width));
    }
  }

  lines.push(divider);

  const totals = calculateReceiptTotals(data);
  lines.push(padTwoCol(`TOTAL ITEM (${totals.totalItems})`, formatRupiah(totals.subtotal), width));

  if (totals.itemDiscounts + data.globalDiscount > 0) {
    lines.push(
      padTwoCol(
        'TOTAL DISKON',
        `-${formatRupiah(totals.itemDiscounts + data.globalDiscount)}`,
        width
      )
    );
  }
  if (data.taxPercent > 0) {
    lines.push(padTwoCol(`PPN (${data.taxPercent}%)`, formatRupiah(totals.taxAmount), width));
  }

  lines.push(padTwoCol('TOTAL BELANJA', `Rp ${formatRupiah(totals.grandTotal)}`, width));
  lines.push(padTwoCol(data.paymentMethod, `Rp ${formatRupiah(data.paidAmount)}`, width));
  lines.push(padTwoCol('KEMBALI', `Rp ${formatRupiah(totals.changeAmount)}`, width));
  lines.push(divider);

  // Footer
  for (const fLine of data.footerLines) {
    for (const wrapped of wrapText(fLine.toUpperCase(), width)) {
      lines.push(centerText(wrapped, width));
    }
  }

  return lines;
}

/**
 * Generates full ESC/POS byte stream for the receipt, including X/Y layout shifting,
 * line spacing, condensed/normal font, optional QR code, and paper cut.
 */
export function buildReceiptEscPos(data: ReceiptData): Uint8Array {
  const { layout } = data;
  const builder = new EscPosBuilder()
    .initialize()
    .setLeftMarginDots(layout.offsetX)
    .setLineSpacing(layout.lineSpacing)
    .align(layout.align)
    .setFont({ condensed: layout.fontSize === 'condensed' });

  if (layout.offsetY > 0) {
    builder.feedDots(layout.offsetY);
  }

  const lines = buildReceiptLines(data);
  for (let i = 0; i < lines.length; i++) {
    // Bold store title on first line
    if (i === 0) {
      builder.setFont({ bold: true, condensed: layout.fontSize === 'condensed' });
      builder.line(lines[i]);
      builder.setFont({ bold: false, condensed: layout.fontSize === 'condensed' });
    } else {
      builder.line(lines[i]);
    }
  }

  if (data.showQrCode && data.qrValue.trim().length > 0) {
    builder.feedLines(1).align('center').qrCode(data.qrValue.trim(), 5).feedLines(1);
  }

  // Ensure at least 1 cm (80 dots) bottom margin before tear bar / cut
  builder.feedDots(Math.max(80, layout.feedBottom * 28));

  if (layout.autoCut) {
    builder.cut(true);
  }

  return builder.build();
}
