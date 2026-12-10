import {
  BookmarkPlus,
  Eye,
  Plus,
  Printer,
  Scissors,
  ShoppingBag,
  Store,
  Trash2,
  Type,
  Wallet,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LayoutNudgePad } from '../../src/components/LayoutNudgePad';
import { PaperWidthToggle } from '../../src/components/PaperWidthToggle';
import { usePrinter } from '../../src/context/PrinterContext';
import {
  buildReceiptEscPos,
  buildReceiptLines,
  calculateReceiptTotals,
  formatRupiah,
} from '../../src/escpos/receiptBuilder';
import { PRESET_RECEIPT_TEMPLATES } from '../../src/escpos/templates';
import {
  deleteCustomTemplate,
  loadReceiptTemplates,
  saveCustomTemplate,
} from '../../src/services/storage';
import { ReceiptData, ReceiptItem, ReceiptTemplate } from '../../src/types/printer';

type EditorTab = 'preview' | 'header' | 'items' | 'footer';

export default function ReceiptScreen() {
  const { requestPrint, isPrinting, connectedPrinter } = usePrinter();
  const [templates, setTemplates] = useState<ReceiptTemplate[]>(PRESET_RECEIPT_TEMPLATES);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(PRESET_RECEIPT_TEMPLATES[0].id);
  const [receipt, setReceipt] = useState<ReceiptData>(() =>
    JSON.parse(JSON.stringify(PRESET_RECEIPT_TEMPLATES[0].data))
  );
  const [editorTab, setEditorTab] = useState<EditorTab>('preview');
  const [customTemplateName, setCustomTemplateName] = useState('');
  const [showSaveBox, setShowSaveBox] = useState(false);

  const dragStartRef = useRef({ x: 0, y: 0 });
  const layoutRef = useRef(receipt.layout);
  layoutRef.current = receipt.layout;

  useEffect(() => {
    loadReceiptTemplates().then(setTemplates);
  }, []);

  const previewLines = useMemo(() => buildReceiptLines(receipt), [receipt]);
  const totals = useMemo(() => calculateReceiptTotals(receipt), [receipt]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          dragStartRef.current = {
            x: layoutRef.current.offsetX,
            y: layoutRef.current.offsetY,
          };
        },
        onPanResponderMove: (_, gesture) => {
          const nextX = Math.max(0, Math.min(140, Math.round(dragStartRef.current.x + gesture.dx * 1.2)));
          const nextY = Math.max(0, Math.min(200, Math.round(dragStartRef.current.y + gesture.dy * 1.2)));
          setReceipt((prev) => ({
            ...prev,
            layout: { ...prev.layout, offsetX: nextX, offsetY: nextY },
          }));
        },
      }),
    []
  );

  const selectTemplate = (tpl: ReceiptTemplate) => {
    setActiveTemplateId(tpl.id);
    setReceipt(JSON.parse(JSON.stringify(tpl.data)));
  };

  const handleSaveTemplate = async () => {
    const cleanName = customTemplateName.trim();
    if (!cleanName) {
      Alert.alert('Nama Kosong', 'Masukkan nama template terlebih dahulu.');
      return;
    }
    const newTpl: ReceiptTemplate = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      category: 'custom',
      isPreset: false,
      data: JSON.parse(JSON.stringify(receipt)),
      updatedAt: new Date().toISOString(),
    };
    const updated = await saveCustomTemplate(newTpl);
    setTemplates(updated);
    setActiveTemplateId(newTpl.id);
    setCustomTemplateName('');
    setShowSaveBox(false);
    Alert.alert('Template Tersimpan', `Template "${cleanName}" berhasil disimpan.`);
  };

  const handleDeleteTemplate = async (tpl: ReceiptTemplate) => {
    if (tpl.isPreset) return;
    const updated = await deleteCustomTemplate(tpl.id);
    setTemplates(updated);
    if (activeTemplateId === tpl.id) {
      selectTemplate(updated[0]);
    }
  };

  const updateItem = (id: string, patch: Partial<ReceiptItem>) => {
    setReceipt((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const addItem = () => {
    setReceipt((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `${Date.now()}`,
          name: 'PRODUK BARU',
          qty: 1,
          unitPrice: 10000,
          discount: 0,
        },
      ],
    }));
  };

  const removeItem = (id: string) => {
    setReceipt((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== id),
    }));
  };

  const handlePrintReceipt = async () => {
    const bytes = buildReceiptEscPos(receipt);
    await requestPrint(bytes, receipt.layout.paperWidthMm, 'receipt', (res) => {
      Alert.alert('Cetak Nota Selesai', res.message);
    });
  };

  const paperWidthPx = receipt.layout.paperWidthMm === 58 ? 270 : 330;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Template Strip */}
        <View style={styles.templateHeader}>
          <Text style={styles.sectionTitle}>Template Nota / Struk</Text>
          <Pressable
            onPress={() => setShowSaveBox((s) => !s)}
            style={styles.saveTplBtn}
          >
            <BookmarkPlus size={15} color="#0284C7" />
            <Text style={styles.saveTplText}>Simpan Template</Text>
          </Pressable>
        </View>

        {showSaveBox && (
          <View style={styles.saveBox}>
            <TextInput
              value={customTemplateName}
              onChangeText={setCustomTemplateName}
              placeholder="Nama template baru (cth: Toko Berkah)"
              style={styles.saveInput}
            />
            <Pressable onPress={handleSaveTemplate} style={styles.saveConfirmBtn}>
              <Text style={styles.saveConfirmText}>Simpan</Text>
            </Pressable>
          </View>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tplScroll}
        >
          {templates.map((tpl) => {
            const active = tpl.id === activeTemplateId;
            return (
              <View key={tpl.id} style={styles.tplChipWrap}>
                <Pressable
                  onPress={() => selectTemplate(tpl)}
                  style={[styles.tplChip, active && styles.tplChipActive]}
                >
                  <Text style={[styles.tplText, active && styles.tplTextActive]}>
                    {tpl.name}
                  </Text>
                </Pressable>
                {!tpl.isPreset && (
                  <Pressable
                    onPress={() => handleDeleteTemplate(tpl)}
                    style={styles.tplDelBtn}
                  >
                    <Trash2 size={13} color="#DC2626" />
                  </Pressable>
                )}
              </View>
            );
          })}
        </ScrollView>

        {/* Paper Size 58 / 80 */}
        <PaperWidthToggle
          value={receipt.layout.paperWidthMm}
          onChange={(mm) =>
            setReceipt((prev) => ({
              ...prev,
              layout: { ...prev.layout, paperWidthMm: mm },
            }))
          }
        />

        {/* Sub-tabs (Icon-first) */}
        <View style={styles.subTabs}>
          {(
            [
              { key: 'preview', icon: Eye },
              { key: 'header', icon: Store },
              { key: 'items', icon: ShoppingBag },
              { key: 'footer', icon: Wallet },
            ] as { key: EditorTab; icon: typeof Eye }[]
          ).map(({ key, icon: Icon }) => (
            <Pressable
              key={key}
              onPress={() => setEditorTab(key)}
              style={[styles.subTabBtn, editorTab === key && styles.subTabBtnActive]}
            >
              <Icon size={18} color={editorTab === key ? '#0F172A' : '#64748B'} />
            </Pressable>
          ))}
        </View>

        {/* TAB 1: PREVIEW & GESER TATA LETAK */}
        {editorTab === 'preview' && (
          <View style={styles.tabBody}>
            <View style={styles.paperCenter}>
              <View
                {...panResponder.panHandlers}
                style={[styles.receiptPaper, { width: paperWidthPx }]}
              >
                <View
                  style={{
                    paddingLeft: 10 + Math.round(receipt.layout.offsetX * 0.45),
                    paddingTop: 12 + Math.round(receipt.layout.offsetY * 0.45),
                    paddingRight: 10,
                    paddingBottom: 16,
                  }}
                >
                  {previewLines.map((line, idx) => (
                    <Text
                      key={idx}
                      style={[
                        styles.monoLine,
                        {
                          fontSize:
                            receipt.layout.fontSize === 'condensed'
                              ? receipt.layout.paperWidthMm === 58
                                ? 9.5
                                : 8.5
                              : receipt.layout.paperWidthMm === 58
                              ? 11
                              : 9.8,
                          lineHeight: Math.round(receipt.layout.lineSpacing * 0.55),
                          fontWeight: idx === 0 ? '700' : '400',
                        },
                      ]}
                    >
                      {line}
                    </Text>
                  ))}
                  {receipt.showQrCode && (
                    <View style={styles.qrMock}>
                      <Text style={styles.qrMockText}>[ QR CODE STRUK ]</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            <LayoutNudgePad
              offsetX={receipt.layout.offsetX}
              offsetY={receipt.layout.offsetY}
              minX={0}
              maxX={140}
              minY={0}
              maxY={200}
              onChange={(nextX, nextY) =>
                setReceipt((prev) => ({
                  ...prev,
                  layout: { ...prev.layout, offsetX: nextX, offsetY: nextY },
                }))
              }
              onReset={() =>
                setReceipt((prev) => ({
                  ...prev,
                  layout: { ...prev.layout, offsetX: 0, offsetY: 0 },
                }))
              }
              title="Geser Tata Letak Struk (Kanan / Kiri / Atas / Bawah)"
            />

            <View style={styles.card}>
              <View style={styles.switchRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Type size={16} color="#475569" />
                  <Text style={styles.fieldLabel}>Condensed</Text>
                </View>
                <Switch
                  value={receipt.layout.fontSize === 'condensed'}
                  onValueChange={(v) =>
                    setReceipt((p) => ({
                      ...p,
                      layout: { ...p.layout, fontSize: v ? 'condensed' : 'normal' },
                    }))
                  }
                />
              </View>
              <View style={styles.switchRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Scissors size={16} color="#475569" />
                  <Text style={styles.fieldLabel}>Auto-Cut</Text>
                </View>
                <Switch
                  value={receipt.layout.autoCut}
                  onValueChange={(v) =>
                    setReceipt((p) => ({
                      ...p,
                      layout: { ...p.layout, autoCut: v },
                    }))
                  }
                />
              </View>
            </View>
          </View>
        )}

        {/* TAB 2: EDIT TOKO & HEADER */}
        {editorTab === 'header' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Identitas Toko & Header Struk</Text>
            {(
              [
                { key: 'storeName', label: 'Nama Toko / Gerai' },
                { key: 'branch', label: 'Nama Perusahaan / Cabang' },
                { key: 'address', label: 'Alamat Lengkap' },
                { key: 'phone', label: 'Telepon / WhatsApp' },
                { key: 'npwp', label: 'NPWP (Opsional)' },
                { key: 'receiptNumber', label: 'Nomor Struk' },
                { key: 'cashierName', label: 'Nama Kasir' },
                { key: 'dateTime', label: 'Tanggal & Jam' },
              ] as { key: keyof ReceiptData['header']; label: string }[]
            ).map((field) => (
              <View key={field.key} style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>{field.label}</Text>
                <TextInput
                  value={String(receipt.header[field.key])}
                  onChangeText={(val) =>
                    setReceipt((p) => ({
                      ...p,
                      header: { ...p.header, [field.key]: val },
                    }))
                  }
                  style={styles.input}
                />
              </View>
            ))}
          </View>
        )}

        {/* TAB 3: EDIT ITEM BELANJA */}
        {editorTab === 'items' && (
          <View style={styles.tabBody}>
            {receipt.items.map((item, idx) => (
              <View key={item.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <Text style={styles.itemIdx}>Item #{idx + 1}</Text>
                  <Pressable onPress={() => removeItem(item.id)}>
                    <Trash2 size={16} color="#DC2626" />
                  </Pressable>
                </View>
                <TextInput
                  value={item.name}
                  onChangeText={(val) => updateItem(item.id, { name: val })}
                  placeholder="Nama Barang"
                  style={styles.input}
                />
                <View style={styles.itemNumRow}>
                  <View style={styles.numCol}>
                    <Text style={styles.fieldLabel}>Qty</Text>
                    <TextInput
                      value={String(item.qty)}
                      onChangeText={(v) => updateItem(item.id, { qty: Number(v) || 0 })}
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                  </View>
                  <View style={[styles.numCol, { flex: 2 }]}>
                    <Text style={styles.fieldLabel}>Harga Satuan</Text>
                    <TextInput
                      value={String(item.unitPrice)}
                      onChangeText={(v) => updateItem(item.id, { unitPrice: Number(v) || 0 })}
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                  </View>
                  <View style={[styles.numCol, { flex: 1.5 }]}>
                    <Text style={styles.fieldLabel}>Diskon</Text>
                    <TextInput
                      value={String(item.discount)}
                      onChangeText={(v) => updateItem(item.id, { discount: Number(v) || 0 })}
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                  </View>
                </View>
              </View>
            ))}

            <Pressable onPress={addItem} style={styles.addItemBtn}>
              <Plus size={18} color="#0284C7" />
              <Text style={styles.addItemText}>Tambah Barang</Text>
            </Pressable>

            <View style={styles.summaryBox}>
              <Text style={styles.summaryText}>
                Total Belanja: Rp {formatRupiah(totals.grandTotal)} ({totals.totalItems} item)
              </Text>
            </View>
          </View>
        )}

        {/* TAB 4: PEMBAYARAN & FOOTER */}
        {editorTab === 'footer' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pembayaran & Footer Struk</Text>

            <Text style={styles.fieldLabel}>Metode Pembayaran</Text>
            <View style={styles.payRow}>
              {(['TUNAI', 'QRIS', 'DEBIT', 'TRANSFER'] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setReceipt((p) => ({ ...p, paymentMethod: m }))}
                  style={[
                    styles.payChip,
                    receipt.paymentMethod === m && styles.payChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.payText,
                      receipt.paymentMethod === m && styles.payTextActive,
                    ]}
                  >
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.itemNumRow}>
              <View style={styles.numCol}>
                <Text style={styles.fieldLabel}>Dibayar (Rp)</Text>
                <TextInput
                  value={String(receipt.paidAmount)}
                  onChangeText={(v) =>
                    setReceipt((p) => ({ ...p, paidAmount: Number(v) || 0 }))
                  }
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
              <View style={styles.numCol}>
                <Text style={styles.fieldLabel}>PPN (%)</Text>
                <TextInput
                  value={String(receipt.taxPercent)}
                  onChangeText={(v) =>
                    setReceipt((p) => ({ ...p, taxPercent: Number(v) || 0 }))
                  }
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>Pesan Footer (1 baris per enter)</Text>
            <TextInput
              value={receipt.footerLines.join('\n')}
              onChangeText={(txt) =>
                setReceipt((p) => ({ ...p, footerLines: txt.split('\n') }))
              }
              multiline
              numberOfLines={4}
              style={[styles.input, { minHeight: 88, textAlignVertical: 'top' }]}
            />

            <View style={styles.switchRow}>
              <Text style={styles.fieldLabel}>Tampilkan QR Code Struk</Text>
              <Switch
                value={receipt.showQrCode}
                onValueChange={(v) => setReceipt((p) => ({ ...p, showQrCode: v }))}
              />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Print Button */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={handlePrintReceipt}
          disabled={isPrinting}
          style={({ pressed }) => [styles.printBtn, pressed && { opacity: 0.9 }]}
        >
          {isPrinting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Printer size={20} color="#FFFFFF" />
          )}
          <Text style={styles.printBtnText}>
            {connectedPrinter
              ? `Cetak Nota (${receipt.layout.paperWidthMm}mm)`
              : 'Cetak Nota (Pilih Printer)'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    gap: 12,
    paddingBottom: 96,
  },
  templateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  saveTplBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#E0F2FE',
  },
  saveTplText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284C7',
  },
  saveBox: {
    flexDirection: 'row',
    gap: 8,
  },
  saveInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  saveConfirmBtn: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  saveConfirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  tplScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  tplChipWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tplChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  tplChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  tplText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  tplTextActive: {
    color: '#FFFFFF',
  },
  tplDelBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#FEE2E2',
  },
  subTabs: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 10,
    padding: 3,
    gap: 3,
  },
  subTabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  subTabBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  subTabTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
  tabBody: {
    gap: 12,
  },
  hintCenter: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  paperCenter: {
    alignItems: 'center',
  },
  receiptPaper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 3,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  monoLine: {
    fontFamily: 'SpaceMono',
    color: '#0F172A',
  },
  qrMock: {
    marginTop: 10,
    alignSelf: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#94A3B8',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  qrMockText: {
    fontFamily: 'SpaceMono',
    fontSize: 10,
    color: '#475569',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemIdx: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284C7',
  },
  itemNumRow: {
    flexDirection: 'row',
    gap: 8,
  },
  numCol: {
    flex: 1,
    gap: 4,
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#7DD3FC',
    backgroundColor: '#F0F9FF',
    borderRadius: 10,
    paddingVertical: 12,
  },
  addItemText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0284C7',
  },
  summaryBox: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  summaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  payRow: {
    flexDirection: 'row',
    gap: 6,
  },
  payChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  payChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  payText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  payTextActive: {
    color: '#FFFFFF',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    padding: 12,
  },
  printBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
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
