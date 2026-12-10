import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Camera,
  ImagePlus,
  Minus,
  Plus,
  Printer,
  Scissors,
  ZoomIn,
} from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { LayoutNudgePad } from '../../src/components/LayoutNudgePad';
import { PaperWidthToggle } from '../../src/components/PaperWidthToggle';
import { usePrinter } from '../../src/context/PrinterContext';
import { buildImageEscPos, decodeBase64Png } from '../../src/escpos/imageRasterizer';
import {
  DitherMode,
  ImageLayoutConfig,
  PAPER_SPECS,
  TextAlign,
} from '../../src/types/printer';

const INITIAL_CONFIG: ImageLayoutConfig = {
  paperWidthMm: 58,
  offsetX: 0,
  offsetY: 0,
  feedBottom: 1,
  scalePercent: 90,
  align: 'center',
  ditherMode: 'floyd-steinberg',
  brightness: 0,
  contrast: 10,
  autoCut: false,
};

export default function ImagePrintScreen() {
  const { requestPrint, isPrinting, connectedPrinter } = usePrinter();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageAspect, setImageAspect] = useState<number>(1);
  const [config, setConfig] = useState<ImageLayoutConfig>(INITIAL_CONFIG);
  const [preparing, setPreparing] = useState(false);

  const dragStartRef = useRef({ x: 0, y: 0 });
  const configRef = useRef(config);
  configRef.current = config;

  const paperPreviewWidth = config.paperWidthMm === 58 ? 250 : 320;
  const maxDots = PAPER_SPECS[config.paperWidthMm].maxDots;
  const dotToPreviewScale = paperPreviewWidth / maxDots;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          dragStartRef.current = {
            x: configRef.current.offsetX,
            y: configRef.current.offsetY,
          };
        },
        onPanResponderMove: (_, gesture) => {
          const deltaDotsX = Math.round(gesture.dx / dotToPreviewScale);
          const deltaDotsY = Math.round(gesture.dy / dotToPreviewScale);
          const nextX = Math.max(-140, Math.min(140, dragStartRef.current.x + deltaDotsX));
          const nextY = Math.max(0, Math.min(200, dragStartRef.current.y + deltaDotsY));
          setConfig((prev) => ({ ...prev, offsetX: nextX, offsetY: nextY }));
        },
      }),
    [dotToPreviewScale]
  );

  const pickImage = async (fromCamera: boolean) => {
    try {
      const perm = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!perm.granted) {
        Alert.alert('Izin Diperlukan', 'Berikan izin galeri/kamera.');
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setImageUri(asset.uri);
        if (asset.width && asset.height) {
          setImageAspect(asset.height / asset.width);
        }
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Gagal memilih gambar');
    }
  };

  const handlePrintImage = async () => {
    if (!imageUri) {
      Alert.alert('Pilih Gambar', 'Tap ikon Galeri atau Kamera.');
      return;
    }

    setPreparing(true);
    try {
      const targetWidth = Math.max(64, Math.round((maxDots * config.scalePercent) / 100));
      const manipulated = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ resize: { width: targetWidth } }],
        { format: ImageManipulator.SaveFormat.PNG, base64: true }
      );

      if (!manipulated.base64) {
        throw new Error('Gagal memproses PNG.');
      }

      const rgba = decodeBase64Png(manipulated.base64);
      const escposBytes = buildImageEscPos(rgba, config);

      await requestPrint(escposBytes, config.paperWidthMm, 'image', (res) => {
        Alert.alert('Selesai', res.message);
      });
    } catch (err) {
      Alert.alert('Gagal', err instanceof Error ? err.message : 'Error cetak gambar.');
    } finally {
      setPreparing(false);
    }
  };

  const imgPreviewW = (paperPreviewWidth * config.scalePercent) / 100;
  const imgPreviewH = Math.max(40, imgPreviewW * imageAspect);
  let basePreviewX = 0;
  if (config.align === 'center') {
    basePreviewX = (paperPreviewWidth - imgPreviewW) / 2;
  } else if (config.align === 'right') {
    basePreviewX = paperPreviewWidth - imgPreviewW;
  }
  const previewLeft = basePreviewX + config.offsetX * dotToPreviewScale;
  const previewTop = 12 + config.offsetY * dotToPreviewScale;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {/* Icon Action Row */}
      <View style={styles.topRow}>
        <Pressable onPress={() => pickImage(false)} style={styles.iconAction}>
          <ImagePlus size={20} color="#0284C7" />
          <Text style={styles.iconActionText}>Galeri</Text>
        </Pressable>
        <Pressable onPress={() => pickImage(true)} style={styles.iconAction}>
          <Camera size={20} color="#0284C7" />
          <Text style={styles.iconActionText}>Kamera</Text>
        </Pressable>
      </View>

      <PaperWidthToggle
        value={config.paperWidthMm}
        onChange={(mm) => setConfig((prev) => ({ ...prev, paperWidthMm: mm }))}
      />

      {/* Draggable Paper Preview */}
      <View style={styles.previewWrap}>
        <View
          {...panResponder.panHandlers}
          style={[
            styles.thermalPaper,
            {
              width: paperPreviewWidth,
              minHeight: Math.max(200, previewTop + imgPreviewH + 24),
            },
          ]}
        >
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              resizeMode="contain"
              style={{
                position: 'absolute',
                left: previewLeft,
                top: previewTop,
                width: imgPreviewW,
                height: imgPreviewH,
              }}
            />
          ) : (
            <Pressable onPress={() => pickImage(false)} style={styles.emptyPreview}>
              <ImagePlus size={36} color="#94A3B8" />
            </Pressable>
          )}
        </View>
      </View>

      {/* D-Pad */}
      <LayoutNudgePad
        offsetX={config.offsetX}
        offsetY={config.offsetY}
        onChange={(nextX, nextY) =>
          setConfig((prev) => ({ ...prev, offsetX: nextX, offsetY: nextY }))
        }
        onReset={() => setConfig((prev) => ({ ...prev, offsetX: 0, offsetY: 0 }))}
      />

      {/* Compact Controls */}
      <View style={styles.card}>
        <View style={styles.controlRow}>
          <View style={styles.stepper}>
            <ZoomIn size={16} color="#475569" />
            <Pressable
              onPress={() =>
                setConfig((p) => ({ ...p, scalePercent: Math.max(25, p.scalePercent - 10) }))
              }
              style={styles.stepBtn}
            >
              <Minus size={15} color="#0F172A" />
            </Pressable>
            <Text style={styles.stepVal}>{config.scalePercent}%</Text>
            <Pressable
              onPress={() =>
                setConfig((p) => ({ ...p, scalePercent: Math.min(150, p.scalePercent + 10) }))
              }
              style={styles.stepBtn}
            >
              <Plus size={15} color="#0F172A" />
            </Pressable>
          </View>

          <View style={styles.alignRow}>
            {(
              [
                { key: 'left', icon: AlignLeft },
                { key: 'center', icon: AlignCenter },
                { key: 'right', icon: AlignRight },
              ] as { key: TextAlign; icon: typeof AlignLeft }[]
            ).map(({ key, icon: Icon }) => (
              <Pressable
                key={key}
                onPress={() => setConfig((p) => ({ ...p, align: key, offsetX: 0 }))}
                style={[styles.alignBtn, config.align === key && styles.alignBtnActive]}
              >
                <Icon size={16} color={config.align === key ? '#FFFFFF' : '#334155'} />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.ditherRow}>
          {(
            [
              { key: 'floyd-steinberg', label: 'Floyd' },
              { key: 'atkinson', label: 'Atkinson' },
              { key: 'threshold', label: 'Tajam' },
            ] as { key: DitherMode; label: string }[]
          ).map((mode) => (
            <Pressable
              key={mode.key}
              onPress={() => setConfig((p) => ({ ...p, ditherMode: mode.key }))}
              style={[
                styles.ditherChip,
                config.ditherMode === mode.key && styles.ditherChipActive,
              ]}
            >
              <Text
                style={[
                  styles.ditherText,
                  config.ditherMode === mode.key && styles.ditherTextActive,
                ]}
              >
                {mode.label}
              </Text>
            </Pressable>
          ))}

          <View style={styles.cutToggle}>
            <Scissors size={15} color="#475569" />
            <Switch
              value={config.autoCut}
              onValueChange={(v) => setConfig((p) => ({ ...p, autoCut: v }))}
            />
          </View>
        </View>
      </View>

      <Pressable
        onPress={handlePrintImage}
        disabled={preparing || isPrinting}
        style={({ pressed }) => [styles.printBtn, pressed && { opacity: 0.9 }]}
      >
        {preparing || isPrinting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Printer size={20} color="#FFFFFF" />
        )}
        <Text style={styles.printBtnText}>
          {connectedPrinter ? `Cetak (${connectedPrinter.name})` : 'Cetak'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 14,
    gap: 12,
    paddingBottom: 32,
  },
  topRow: {
    flexDirection: 'row',
    gap: 10,
  },
  iconAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 10,
    paddingVertical: 11,
  },
  iconActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0284C7',
  },
  previewWrap: {
    alignItems: 'center',
  },
  thermalPaper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 4,
    overflow: 'hidden',
    position: 'relative',
    elevation: 2,
  },
  emptyPreview: {
    flex: 1,
    minHeight: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    minWidth: 38,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  alignRow: {
    flexDirection: 'row',
    gap: 5,
  },
  alignBtn: {
    width: 34,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alignBtnActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  ditherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ditherChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  ditherChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  ditherText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  ditherTextActive: {
    color: '#FFFFFF',
  },
  cutToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  printBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    borderRadius: 12,
    paddingVertical: 14,
  },
  printBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
