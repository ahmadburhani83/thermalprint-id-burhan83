import { Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePrinter } from '../src/context/PrinterContext';
import { clearAllLocalData } from '../src/services/storage';

export default function DeleteAccountDataScreen() {
  const { disconnectPrinter } = usePrinter();
  const [deleted, setDeleted] = useState(false);

  const handleDelete = () => {
    Alert.alert(
      'Konfirmasi Hapus Data',
      'Semua template kustom, profil printer tersimpan, dan riwayat cetak akan dihapus permanen dari perangkat ini. Lanjutkan?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus Permanen',
          style: 'destructive',
          onPress: async () => {
            await clearAllLocalData();
            disconnectPrinter();
            setDeleted(true);
            Alert.alert('Berhasil', 'Seluruh data lokal aplikasi telah dihapus.');
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Trash2 size={32} color="#DC2626" />
        <Text style={styles.title}>Hapus Data Lokal & Riwayat</Text>
        <Text style={styles.desc}>
          Sesuai regulasi UU PDP No. 27/2022 & Google Play Data Safety, Anda dapat menghapus seluruh data lokal (template struk kustom, perangkat printer tersimpan, dan riwayat cetak) kapan saja.
        </Text>

        <Pressable
          onPress={handleDelete}
          style={({ pressed }) => [styles.deleteBtn, pressed && { opacity: 0.9 }]}
        >
          <Text style={styles.deleteBtnText}>Hapus Semua Data Sekarang</Text>
        </Pressable>

        {deleted && (
          <Text style={styles.doneText}>
            Data lokal telah dibersihkan. Template bawaan tetap tersedia.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  desc: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
  },
  deleteBtn: {
    width: '100%',
    backgroundColor: '#DC2626',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  deleteBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  doneText: {
    fontSize: 12,
    color: '#16A34A',
    fontWeight: '600',
  },
});
