import { describe, expect, it } from 'vitest';
import { buildImageEscPos, rasterizeRgbaToMono } from '../src/escpos/imageRasterizer';
import {
  buildReceiptEscPos,
  buildReceiptLines,
  calculateReceiptTotals,
  formatRupiah,
} from '../src/escpos/receiptBuilder';
import { PRESET_RECEIPT_TEMPLATES } from '../src/escpos/templates';
import { ImageLayoutConfig } from '../src/types/printer';

function createSolidRgba(w: number, h: number, r: number, g: number, b: number) {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return { width: w, height: h, data };
}

describe('ESC/POS Image Rasterizer (58mm & 80mm)', () => {
  const baseConfig: ImageLayoutConfig = {
    paperWidthMm: 58,
    offsetX: 0,
    offsetY: 0,
    feedBottom: 3,
    scalePercent: 100,
    rotationDeg: 0,
    align: 'center',
    ditherMode: 'threshold',
    brightness: 0,
    contrast: 0,
    autoCut: true,
  };

  it('produces 384-dot width for 58mm and 576-dot width for 80mm', () => {
    const img = createSolidRgba(16, 16, 0, 0, 0);
    const mono58 = rasterizeRgbaToMono(img, { ...baseConfig, paperWidthMm: 58 });
    const mono80 = rasterizeRgbaToMono(img, { ...baseConfig, paperWidthMm: 80 });

    expect(mono58.widthDots).toBe(384);
    expect(mono80.widthDots).toBe(576);
    // All black dots -> packed bytes should be 0xff
    expect(mono58.packed[0]).toBe(0xff);
  });

  it('shifts image right/left using offsetX without buffer overflow', () => {
    const img = createSolidRgba(16, 16, 0, 0, 0);
    const shiftedRight = rasterizeRgbaToMono(img, {
      ...baseConfig,
      scalePercent: 25,
      align: 'left',
      offsetX: 80,
    });
    // Leftmost bytes (x=0..79) must be white (0x00)
    expect(shiftedRight.packed[0]).toBe(0x00);
    // At byte index 10 (dot 80..87), pixels should be black (0xff)
    expect(shiftedRight.packed[10]).toBe(0xff);
  });

  it('emits ESC J feedDots when offsetY > 0 and GS v 0 raster command', () => {
    const img = createSolidRgba(16, 16, 0, 0, 0);
    const bytes = buildImageEscPos(img, { ...baseConfig, offsetY: 24, feedBottom: 1 });

    // Starts with ESC @ (0x1B 0x40)
    expect(bytes[0]).toBe(0x1b);
    expect(bytes[1]).toBe(0x40);
    // Contains ESC J 24 (0x1B 0x4A 0x18)
    const hasFeed = bytes.some(
      (_, i) => bytes[i] === 0x1b && bytes[i + 1] === 0x4a && bytes[i + 2] === 24
    );
    expect(hasFeed).toBe(true);
    // Contains GS v 0 (0x1D 0x76 0x30)
    const hasRaster = bytes.some(
      (_, i) => bytes[i] === 0x1d && bytes[i + 1] === 0x76 && bytes[i + 2] === 0x30
    );
    expect(hasRaster).toBe(true);
    // Contains 1 cm (80 dots) bottom feed ESC J 80 (0x1B 0x4A 0x50)
    const hasBottom1Cm = bytes.some(
      (_, i) => bytes[i] === 0x1b && bytes[i + 1] === 0x4a && bytes[i + 2] === 80
    );
    expect(hasBottom1Cm).toBe(true);
  });
});

describe('Indomaret-style Receipt Builder & Templates', () => {
  it('formats Rupiah and calculates totals accurately', () => {
    expect(formatRupiah(18500)).toBe('18.500');
    const indomaret = PRESET_RECEIPT_TEMPLATES[0].data;
    const totals = calculateReceiptTotals(indomaret);

    // 2*6500 + 1*18500 + 3*4000 + 1*11500 = 13000 + 18500 + 12000 + 11500 = 55000
    expect(totals.subtotal).toBe(55000);
    expect(totals.itemDiscounts).toBe(1500);
    expect(totals.grandTotal).toBe(53500);
    expect(totals.changeAmount).toBe(6500);
  });

  it('respects 32-column (58mm) and 48-column (80mm) widths', () => {
    const base = JSON.parse(JSON.stringify(PRESET_RECEIPT_TEMPLATES[0].data));
    base.layout.paperWidthMm = 58;
    const lines58 = buildReceiptLines(base);
    expect(lines58.every((l) => l.length <= 32)).toBe(true);

    base.layout.paperWidthMm = 80;
    const lines80 = buildReceiptLines(base);
    expect(lines80.some((l) => l.length === 48)).toBe(true);
    expect(lines80.every((l) => l.length <= 48)).toBe(true);
  });

  it('encodes offsetX (GS L) and offsetY (ESC J) in receipt ESC/POS stream', () => {
    const base = JSON.parse(JSON.stringify(PRESET_RECEIPT_TEMPLATES[0].data));
    base.layout.offsetX = 32;
    base.layout.offsetY = 16;
    const bytes = buildReceiptEscPos(base);

    const hasLeftMargin = bytes.some(
      (_, i) => bytes[i] === 0x1d && bytes[i + 1] === 0x4c && bytes[i + 2] === 32
    );
    const hasTopFeed = bytes.some(
      (_, i) => bytes[i] === 0x1b && bytes[i + 1] === 0x4a && bytes[i + 2] === 16
    );
    expect(hasLeftMargin).toBe(true);
    expect(hasTopFeed).toBe(true);
  });
});
