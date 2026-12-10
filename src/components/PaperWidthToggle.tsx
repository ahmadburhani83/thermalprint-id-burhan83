import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PAPER_SPECS, PaperWidthMm } from '../types/printer';

interface PaperWidthToggleProps {
  value: PaperWidthMm;
  onChange: (width: PaperWidthMm) => void;
}

export function PaperWidthToggle({ value, onChange }: PaperWidthToggleProps) {
  return (
    <View style={styles.container}>
      {([58, 80] as PaperWidthMm[]).map((mm) => {
        const active = value === mm;
        const spec = PAPER_SPECS[mm];
        return (
          <Pressable
            key={mm}
            onPress={() => onChange(mm)}
            style={[styles.option, active && styles.optionActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>
              Kertas {mm}mm
            </Text>
            <Text style={[styles.sub, active && styles.subActive]}>
              {spec.maxDots}px • {spec.charsPerLine} kol
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 10,
    padding: 3,
    gap: 4,
  },
  option: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  optionActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  labelActive: {
    color: '#0F172A',
  },
  sub: {
    fontSize: 11,
    color: '#64748B',
    fontVariant: ['tabular-nums'],
  },
  subActive: {
    color: '#0284C7',
  },
});
