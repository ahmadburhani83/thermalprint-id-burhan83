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
}: LayoutNudgePadProps) {
  const [step, setStep] = useState<number>(12);

  const clampX = (val: number) => Math.max(minX, Math.min(maxX, val));
  const clampY = (val: number) => Math.max(minY, Math.min(maxY, val));

  return (
    <View style={styles.container}>
      <View style={styles.dpad}>
        <Pressable
          accessibilityLabel="Atas"
          onPress={() => onChange(offsetX, clampY(offsetY - step))}
          style={({ pressed }) => [styles.dirBtn, pressed && styles.dirBtnPressed]}
        >
          <ArrowUp size={20} color="#0F172A" />
        </Pressable>
        <View style={styles.dpadRow}>
          <Pressable
            accessibilityLabel="Kiri"
            onPress={() => onChange(clampX(offsetX - step), offsetY)}
            style={({ pressed }) => [styles.dirBtn, pressed && styles.dirBtnPressed]}
          >
            <ArrowLeft size={20} color="#0F172A" />
          </Pressable>
          <Pressable
            accessibilityLabel="Reset"
            onPress={onReset}
            style={({ pressed }) => [styles.centerBtn, pressed && styles.dirBtnPressed]}
          >
            <RotateCcw size={18} color="#0284C7" />
          </Pressable>
          <Pressable
            accessibilityLabel="Kanan"
            onPress={() => onChange(clampX(offsetX + step), offsetY)}
            style={({ pressed }) => [styles.dirBtn, pressed && styles.dirBtnPressed]}
          >
            <ArrowRight size={20} color="#0F172A" />
          </Pressable>
        </View>
        <Pressable
          accessibilityLabel="Bawah"
          onPress={() => onChange(offsetX, clampY(offsetY + step))}
          style={({ pressed }) => [styles.dirBtn, pressed && styles.dirBtnPressed]}
        >
          <ArrowDown size={20} color="#0F172A" />
        </Pressable>
      </View>

      <View style={styles.rightCol}>
        <View style={styles.stepRow}>
          {STEP_OPTIONS.map((opt) => (
            <Pressable
              key={opt}
              onPress={() => setStep(opt)}
              style={[styles.stepChip, step === opt && styles.stepChipActive]}
            >
              <Text style={[styles.stepText, step === opt && styles.stepTextActive]}>
                {opt}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.coordsBox}>
          <Text style={styles.coordText}>X: {offsetX > 0 ? `+${offsetX}` : offsetX}</Text>
          <Text style={styles.coordText}>Y: +{offsetY}</Text>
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
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  dpad: {
    alignItems: 'center',
    gap: 5,
  },
  dpadRow: {
    flexDirection: 'row',
    gap: 5,
  },
  dirBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBtn: {
    width: 44,
    height: 44,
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
  rightCol: {
    flex: 1,
    gap: 8,
    alignItems: 'flex-end',
  },
  stepRow: {
    flexDirection: 'row',
    gap: 4,
  },
  stepChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  stepChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  stepText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    fontVariant: ['tabular-nums'],
  },
  stepTextActive: {
    color: '#FFFFFF',
  },
  coordsBox: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  coordText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    fontVariant: ['tabular-nums'],
  },
});
