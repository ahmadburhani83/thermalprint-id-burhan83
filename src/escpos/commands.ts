import { TextAlign } from '../types/printer';

export const ESC = 0x1b;
export const GS = 0x1d;
export const LF = 0x0a;

/**
 * Low-level ESC/POS byte stream builder.
 * Compatible with 58mm and 80mm thermal printers (Epson, Xprinter, Panda, Zjiang, Blueprint, Eppos).
 */
export class EscPosBuilder {
  private chunks: number[] = [];

  initialize(): this {
    this.chunks.push(ESC, 0x40); // ESC @
    return this;
  }

  align(alignment: TextAlign): this {
    const code = alignment === 'left' ? 0 : alignment === 'center' ? 1 : 2;
    this.chunks.push(ESC, 0x61, code); // ESC a n
    return this;
  }

  setLeftMarginDots(dots: number): this {
    const clamped = Math.max(0, Math.min(575, Math.round(dots)));
    const nL = clamped & 0xff;
    const nH = (clamped >> 8) & 0xff;
    this.chunks.push(GS, 0x4c, nL, nH); // GS L nL nH
    return this;
  }

  setLineSpacing(dots: number): this {
    const clamped = Math.max(16, Math.min(80, Math.round(dots)));
    this.chunks.push(ESC, 0x33, clamped); // ESC 3 n
    return this;
  }

  feedDots(dots: number): this {
    const remaining = Math.max(0, Math.round(dots));
    // ESC J n feeds n dots (max 255 per command)
    let left = remaining;
    while (left > 0) {
      const step = Math.min(255, left);
      this.chunks.push(ESC, 0x4a, step);
      left -= step;
    }
    return this;
  }

  feedLines(lines = 1): this {
    const count = Math.max(0, Math.min(20, Math.round(lines)));
    for (let i = 0; i < count; i++) {
      this.chunks.push(LF);
    }
    return this;
  }

  setFont(options: { bold?: boolean; condensed?: boolean; doubleWidth?: boolean; doubleHeight?: boolean }): this {
    let mode = 0;
    if (options.condensed) mode |= 0x01; // Font B (9x17)
    if (options.bold) mode |= 0x08;
    if (options.doubleHeight) mode |= 0x10;
    if (options.doubleWidth) mode |= 0x20;
    this.chunks.push(ESC, 0x21, mode); // ESC ! n
    return this;
  }

  text(content: string): this {
    for (let i = 0; i < content.length; i++) {
      const code = content.charCodeAt(i);
      // ASCII printable + newline, fallback '?' for unsupported high-unicode
      if (code <= 0x7f) {
        this.chunks.push(code);
      } else {
        this.chunks.push(0x3f);
      }
    }
    return this;
  }

  line(content = ''): this {
    return this.text(content).feedLines(1);
  }

  /**
   * Native ESC/POS QR Code (GS ( k) supported by most 58mm/80mm thermal printers.
   */
  qrCode(data: string, moduleSize = 5): this {
    if (!data) return this;
    const bytes: number[] = [];
    for (let i = 0; i < data.length; i++) {
      bytes.push(data.charCodeAt(i) & 0x7f);
    }
    const len = bytes.length + 3;
    const pL = len & 0xff;
    const pH = (len >> 8) & 0xff;

    // Model 2
    this.chunks.push(GS, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00);
    // Module size
    this.chunks.push(GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, Math.max(3, Math.min(8, moduleSize)));
    // Error correction level M (49)
    this.chunks.push(GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x31);
    // Store data
    this.chunks.push(GS, 0x28, 0x6b, pL, pH, 0x31, 0x50, 0x30, ...bytes);
    // Print QR
    this.chunks.push(GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30);
    return this;
  }

  /**
   * Raster Bit Image: GS v 0 m xL xH yL yH d1...dk
   * widthDots MUST be divisible by 8.
   */
  rasterImage(widthDots: number, heightDots: number, packedBytes: Uint8Array): this {
    const bytesPerRow = Math.ceil(widthDots / 8);
    const xL = bytesPerRow & 0xff;
    const xH = (bytesPerRow >> 8) & 0xff;
    const yL = heightDots & 0xff;
    const yH = (heightDots >> 8) & 0xff;

    this.chunks.push(GS, 0x76, 0x30, 0x00, xL, xH, yL, yH);
    for (let i = 0; i < packedBytes.length; i++) {
      this.chunks.push(packedBytes[i]);
    }
    return this;
  }

  cut(partial = true): this {
    this.chunks.push(GS, 0x56, partial ? 0x01 : 0x00);
    return this;
  }

  raw(bytes: number[]): this {
    this.chunks.push(...bytes);
    return this;
  }

  build(): Uint8Array {
    return new Uint8Array(this.chunks);
  }
}
