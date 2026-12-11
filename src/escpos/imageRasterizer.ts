import { decode } from 'fast-png';
import { DitherMode, ImageLayoutConfig, PAPER_SPECS } from '../types/printer';
import { EscPosBuilder } from './commands';

export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8Array; // RGBA, 4 bytes per pixel
}

/**
 * Decodes a base64 PNG string into an RGBA pixel buffer (works in React Native & Node).
 */
export function decodeBase64Png(base64: string): RgbaImage {
  const clean = base64.replace(/^data:image\/\w+;base64,/, '');
  const binaryStr = atob(clean);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const decoded = decode(bytes);
  const { width, height, channels, data } = decoded;
  const rgba = new Uint8Array(width * height * 4);

  if (channels === 4) {
    rgba.set(data as Uint8Array);
  } else if (channels === 3) {
    for (let i = 0, j = 0; i < width * height; i++, j += 3) {
      const k = i * 4;
      rgba[k] = data[j];
      rgba[k + 1] = data[j + 1];
      rgba[k + 2] = data[j + 2];
      rgba[k + 3] = 255;
    }
  } else if (channels === 1) {
    for (let i = 0; i < width * height; i++) {
      const v = data[i];
      const k = i * 4;
      rgba[k] = v;
      rgba[k + 1] = v;
      rgba[k + 2] = v;
      rgba[k + 3] = 255;
    }
  } else if (channels === 2) {
    for (let i = 0, j = 0; i < width * height; i++, j += 2) {
      const v = data[j];
      const a = data[j + 1];
      const k = i * 4;
      rgba[k] = v;
      rgba[k + 1] = v;
      rgba[k + 2] = v;
      rgba[k + 3] = a;
    }
  }

  return { width, height, data: rgba };
}

function clampByte(val: number): number {
  return val < 0 ? 0 : val > 255 ? 255 : val;
}

/**
 * Converts RGBA image to a 1-bit monochrome raster buffer sized to the thermal paper width (384 or 576 dots),
 * respecting scalePercent, align, offsetX (left/right), brightness, contrast, and dithering mode.
 */
export function rasterizeRgbaToMono(
  img: RgbaImage,
  config: ImageLayoutConfig
): { widthDots: number; heightDots: number; packed: Uint8Array } {
  const maxDots = PAPER_SPECS[config.paperWidthMm].maxDots; // 384 or 576
  const scale = Math.max(20, Math.min(150, config.scalePercent)) / 100;
  const targetImgW = Math.max(8, Math.round(maxDots * scale));
  const aspect = img.height / Math.max(1, img.width);
  const targetImgH = Math.max(8, Math.round(targetImgW * aspect));

  // Canvas width is fixed to printer paper dot width (always divisible by 8)
  const canvasW = maxDots;
  const canvasH = targetImgH;

  // Compute base X from alignment + user's offsetX (geser kiri/kanan)
  let baseX = 0;
  if (config.align === 'center') {
    baseX = Math.round((canvasW - targetImgW) / 2);
  } else if (config.align === 'right') {
    baseX = canvasW - targetImgW;
  }
  const startX = baseX + Math.round(config.offsetX);

  // Fill grayscale buffer with white (255)
  const gray = new Float32Array(canvasW * canvasH);
  gray.fill(255);

  const contrastFactor =
    (259 * (config.contrast + 255)) / (255 * (259 - config.contrast));

  for (let dy = 0; dy < targetImgH; dy++) {
    const sy = Math.min(img.height - 1, Math.floor((dy / targetImgH) * img.height));
    for (let dx = 0; dx < targetImgW; dx++) {
      const cx = startX + dx;
      if (cx < 0 || cx >= canvasW) continue;

      const sx = Math.min(img.width - 1, Math.floor((dx / targetImgW) * img.width));
      const idx = (sy * img.width + sx) * 4;
      const r = img.data[idx];
      const g = img.data[idx + 1];
      const b = img.data[idx + 2];
      const a = img.data[idx + 3] / 255;

      // Alpha-blend against white thermal paper
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) * a + 255 * (1 - a);
      const adjusted = clampByte(
        contrastFactor * (lum + config.brightness - 128) + 128
      );
      gray[dy * canvasW + cx] = adjusted;
    }
  }

  applyDithering(gray, canvasW, canvasH, config.ditherMode);

  // Pack 8 pixels per byte (MSB = leftmost pixel, 1 = black dot)
  const bytesPerRow = canvasW / 8;
  const packed = new Uint8Array(bytesPerRow * canvasH);

  for (let y = 0; y < canvasH; y++) {
    const rowOffset = y * canvasW;
    const outRowOffset = y * bytesPerRow;
    for (let bx = 0; bx < bytesPerRow; bx++) {
      let byte = 0;
      const pxBase = rowOffset + bx * 8;
      for (let bit = 0; bit < 8; bit++) {
        if (gray[pxBase + bit] < 128) {
          byte |= 1 << (7 - bit);
        }
      }
      packed[outRowOffset + bx] = byte;
    }
  }

  return { widthDots: canvasW, heightDots: canvasH, packed };
}

function applyDithering(
  gray: Float32Array,
  w: number,
  h: number,
  mode: DitherMode
): void {
  if (mode === 'threshold') {
    for (let i = 0; i < gray.length; i++) {
      gray[i] = gray[i] < 128 ? 0 : 255;
    }
    return;
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const oldVal = gray[idx];
      const newVal = oldVal < 128 ? 0 : 255;
      gray[idx] = newVal;
      const err = oldVal - newVal;

      if (mode === 'floyd-steinberg') {
        if (x + 1 < w) gray[idx + 1] += (err * 7) / 16;
        if (y + 1 < h) {
          if (x - 1 >= 0) gray[idx + w - 1] += (err * 3) / 16;
          gray[idx + w] += (err * 5) / 16;
          if (x + 1 < w) gray[idx + w + 1] += (err * 1) / 16;
        }
      } else if (mode === 'atkinson') {
        const eighth = err / 8;
        if (x + 1 < w) gray[idx + 1] += eighth;
        if (x + 2 < w) gray[idx + 2] += eighth;
        if (y + 1 < h) {
          if (x - 1 >= 0) gray[idx + w - 1] += eighth;
          gray[idx + w] += eighth;
          if (x + 1 < w) gray[idx + w + 1] += eighth;
        }
        if (y + 2 < h) {
          gray[idx + 2 * w] += eighth;
        }
      }
    }
  }
}

/**
 * Generates complete ESC/POS payload for printing an image with X/Y offset & clean stop.
 * Splits raster data into 64-row bands to prevent buffer overflow on 58mm printers (e.g. RPP02N).
 */
export function buildImageEscPos(
  img: RgbaImage,
  config: ImageLayoutConfig
): Uint8Array {
  const { widthDots, heightDots, packed } = rasterizeRgbaToMono(img, config);
  const bytesPerRow = widthDots / 8;
  const builder = new EscPosBuilder()
    .initialize()
    .align('left');

  if (config.offsetY > 0) {
    builder.feedDots(config.offsetY);
  }

  const MAX_BAND_HEIGHT = 64;
  for (let y = 0; y < heightDots; y += MAX_BAND_HEIGHT) {
    const bandHeight = Math.min(MAX_BAND_HEIGHT, heightDots - y);
    const startByte = y * bytesPerRow;
    const endByte = (y + bandHeight) * bytesPerRow;
    builder.rasterImage(widthDots, bandHeight, packed.subarray(startByte, endByte));
  }

  // 1 cm (10 mm @ 8 dots/mm = 80 dots) bottom margin before tear bar / cut
  const bottomDots = Math.max(80, config.feedBottom * 28);
  builder.feedDots(bottomDots);

  if (config.autoCut) {
    builder.cut(true);
  }

  return builder.build();
}
