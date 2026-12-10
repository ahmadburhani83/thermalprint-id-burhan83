import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface LayoutNudgePadProps {
  offsetX: number;
  offsetY: number;
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
  onChange: (nextX: number, nextY: number) => void;
  onReset: () => void;
  title?: string;
}

const STEP_OPTIONS = [4, 12, 24] as const;

export function LayoutNudgePad({
  offsetX,
  offsetY,
  minX = -140,
  maxX = 140,
  minY = 0,
  maxY = 200,
  onChange,
  onReset,
  title = 'Geser Tata Letak (Kanan / Kiri / Atas / Bawah)',
}: LayoutNudgePadProps) {
  const [step, setStep] = useState<number>(12);

  const clampX = (val: number) => Math.max(minX, Math.min(maxX, val));
  const clampY = (val: number) => Math.max(minY, Math.min(maxY, val));

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.stepRow}>
          {STEP_OPTIONS.map((opt) => (
            <Pressable
              key={opt}
              onPress={() => setStep(opt)}
              style={[styles.stepChip, step === opt && styles.stepChipActive]}
            >
              <Text style={[styles.stepText, step === opt && styles.stepTextActive]}>
                {opt}px
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.padAndReadout}>
        <View style={styles.dpad}>
          <View style={styles.dpadRow}>
            <Pressable
              accessibilityLabel="Geser Atas"
              onPress={() => onChange(offsetX, clampY(offsetY - step))}
              style={({ pressed }) => [styles.dirBtn, pressed && styles.dirBtnPressed]}
            >
              <ArrowUp size={20} color="#0F172A" />
            </Pressable>
          </View>
          <View style={styles.dpadRow}>
            <Pressable
              accessibilityLabel="Geser Kiri"
              onPress={() => onChange(clampX(offsetX - step), offsetY)}
              style={({ pressed }) => [styles.dirBtn, pressed && styles.dirBtnPressed]}
            >
              <ArrowLeft size={20} color="#0F172A" />
            </Pressable>
            <Pressable
              accessibilityLabel="Reset Posisi"
              onPress={onReset}
              style={({ pressed }) => [styles.centerBtn, pressed && styles.dirBtnPressed]}
            >
              <RotateCcw size={18} color="#0284C7" />
            </Pressable>
            <Pressable
              accessibilityLabel="Geser Kanan"
              onPress={() => onChange(clampX(offsetX + step), offsetY)}
              style={({ pressed }) => [styles.dirBtn, pressed && styles.dirBtnPressed]}
            >
              <ArrowRight size={20} color="#0F172A" />
            </Pressable>
          </View>
          <View style={styles.dpadRow}>
            <Pressable
              accessibilityLabel="Geser Bawah"
              onPress={() => onChange(offsetX, clampY(offsetY + step))}
              style={({ pressed }) => [styles.dirBtn, pressed && styles.dirBtnPressed]}
            >
              <ArrowDown size={20} color="#0F172A" />
            </Pressable>
          </View>
        </View>

        <View style={styles.readoutCard}>
          <Text style={styles.readoutLabel}>Posisi Saat Ini</Text>
          <View style={styles.metricRow}>
            <Text style={styles.metricKey}>Horizontal (X)</Text>
            <Text style={styles.metricValue}>
              {offsetX > 0 ? `+${offsetX}` : offsetX} dots
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricKey}>Vertikal (Y)</Text>
            <Text style={styles.metricValue}>+{offsetY} dots</Text>
          </View>
          <Text style={styles.hintText}>
            Atau sentuh & geser langsung pada kertas struk di atas.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 4,
  },
  stepChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  stepChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  stepText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    fontVariant: ['tabular-nums'],
  },
  stepTextActive: {
    color: '#FFFFFF',
  },
  padAndReadout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  dpad: {
    alignItems: 'center',
    gap: 6,
  },
  dpadRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dirBtn: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBtn: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#7DD3FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dirBtnPressed: {
    backgroundColor: '#E2E8F0',
    transform: [{ scale: 0.96 }],
  },
  readoutCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  readoutLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricKey: {
    fontSize: 12,
    color: '#64748B',
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    fontVariant: ['tabular-nums'],
  },
  hintText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 15,
  },
});
