import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CantileverTip, SlotId, TipType } from '../types/cantilever';
import { getTodayDateString, THEME, TIP_TYPES } from '../constants/cantilever';

type BatchTab = 'add' | 'osmium' | 'form';

interface BatchActionModalProps {
  visible: boolean;
  selectedSlots: SlotId[];
  slots: Record<SlotId, CantileverTip | null>;
  onClose: () => void;
  onBatchAddEmpty: (params: {
    slotIds: SlotId[];
    type: TipType;
    stockDate: string;
    osmiumCoated: boolean;
    comment?: string;
  }) => void;
  onBatchOsmium: (slotIds: SlotId[], coated: boolean, comment?: string) => void;
  onBatchForm: (params: {
    slotIds: SlotId[];
    qualityFactor: number;
    depositionDate?: string;
    comment?: string;
  }) => void;
}

export function BatchActionModal({
  visible,
  selectedSlots,
  slots,
  onClose,
  onBatchAddEmpty,
  onBatchOsmium,
  onBatchForm,
}: BatchActionModalProps) {
  const emptySlotIds = selectedSlots.filter((id) => slots[id] === null);
  const emptyTipSlotIds = selectedSlots.filter(
    (id) => slots[id] !== null && slots[id]?.condition === 'empty'
  );

  const [tab, setTab] = useState<BatchTab>('add');
  const [tipType, setTipType] = useState<TipType>('AC10');
  const [stockDate, setStockDate] = useState<string>(getTodayDateString());
  const [addOsmiumCoated, setAddOsmiumCoated] = useState<boolean>(false);
  const [batchOsmiumCoated, setBatchOsmiumCoated] = useState<boolean>(true);
  const [qualityFactor, setQualityFactor] = useState<number>(5);
  const [depositionDate, setDepositionDate] = useState<string>('');
  const [comment, setComment] = useState<string>('');

  useEffect(() => {
    if (visible) {
      if (emptySlotIds.length > 0 && emptyTipSlotIds.length === 0) {
        setTab('add');
      } else if (emptyTipSlotIds.length > 0) {
        setTab('osmium');
      } else {
        setTab('add');
      }
      setStockDate(getTodayDateString());
      setAddOsmiumCoated(false);
      setBatchOsmiumCoated(true);
      setQualityFactor(5);
      setDepositionDate('');
      setComment('');
    }
  }, [visible, emptySlotIds.length, emptyTipSlotIds.length]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior="padding"
        enabled={Platform.OS !== 'web'}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Batch Update ({selectedSlots.length} selected)</Text>
          <Text style={styles.subtitle}>
            {emptySlotIds.length} blank slot(s) • {emptyTipSlotIds.length} empty (no EBD) tip(s)
          </Text>

          {/* Action Tabs */}
          <View style={styles.tabRow}>
            <Pressable
              onPress={() => setTab('add')}
              style={[styles.tabBtn, tab === 'add' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, tab === 'add' && styles.tabTextActive]}>
                Add Empty ({emptySlotIds.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('osmium')}
              style={[styles.tabBtn, tab === 'osmium' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, tab === 'osmium' && styles.tabTextActive]}>
                Osmium ({emptyTipSlotIds.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('form')}
              style={[styles.tabBtn, tab === 'form' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, tab === 'form' && styles.tabTextActive]}>
                Mark EBD ({emptyTipSlotIds.length})
              </Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {tab === 'add' && (
              <View>
                {emptySlotIds.length === 0 ? (
                  <Text style={styles.emptyNotice}>
                    None of the selected slots are blank. Select blank slots to add new tips in bulk.
                  </Text>
                ) : (
                  <>
                    <Text style={styles.label}>Cantilever Type</Text>
                    <View style={styles.chipRow}>
                      {TIP_TYPES.map((t) => (
                        <Pressable
                          key={t}
                          onPress={() => setTipType(t)}
                          style={[styles.chip, tipType === t && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, tipType === t && styles.chipTextActive]}>
                            {t}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <Text style={styles.label}>Date Taken From Stock</Text>
                    <TextInput
                      value={stockDate}
                      onChangeText={setStockDate}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={THEME.textMuted}
                      style={styles.input}
                    />

                    <Text style={styles.label}>Initial Osmium Coating</Text>
                    <View style={styles.chipRow}>
                      <Pressable
                        onPress={() => setAddOsmiumCoated(false)}
                        style={[styles.chip, !addOsmiumCoated && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, !addOsmiumCoated && styles.chipTextActive]}>
                          Not Coated
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setAddOsmiumCoated(true)}
                        style={[styles.chip, addOsmiumCoated && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, addOsmiumCoated && styles.chipTextActive]}>
                          Coated
                        </Text>
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            )}

            {tab === 'osmium' && (
              <View>
                {emptyTipSlotIds.length === 0 ? (
                  <Text style={styles.emptyNotice}>
                    No Empty (No EBD) tips selected. Select blue tips to update their Osmium coating.
                  </Text>
                ) : (
                  <>
                    <Text style={styles.label}>Set Osmium Coating Status</Text>
                    <View style={styles.chipRow}>
                      <Pressable
                        onPress={() => setBatchOsmiumCoated(true)}
                        style={[styles.chip, batchOsmiumCoated && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, batchOsmiumCoated && styles.chipTextActive]}>
                          Coated (Os)
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setBatchOsmiumCoated(false)}
                        style={[styles.chip, !batchOsmiumCoated && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, !batchOsmiumCoated && styles.chipTextActive]}>
                          Not Coated
                        </Text>
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            )}

            {tab === 'form' && (
              <View>
                {emptyTipSlotIds.length === 0 ? (
                  <Text style={styles.emptyNotice}>
                    No Empty (No EBD) tips selected. Select blue tips to mark them as Formed (EBD deposited).
                  </Text>
                ) : (
                  <>
                    <Text style={styles.label}>Quality Factor (1 Poor – 10 Excellent)</Text>
                    <View style={styles.qualityGrid}>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((q) => (
                        <Pressable
                          key={q}
                          onPress={() => setQualityFactor(q)}
                          style={[
                            styles.qBtn,
                            qualityFactor === q && styles.qBtnActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.qBtnText,
                              qualityFactor === q && styles.qBtnTextActive,
                            ]}
                          >
                            {q}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <Text style={styles.label}>
                      Deposition Date (Leave blank to default to each tip&apos;s stock date)
                    </Text>
                    <TextInput
                      value={depositionDate}
                      onChangeText={setDepositionDate}
                      placeholder="YYYY-MM-DD (optional)"
                      placeholderTextColor={THEME.textMuted}
                      style={styles.input}
                    />
                  </>
                )}
              </View>
            )}

            <Text style={styles.label}>Batch Comment (Optional)</Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="e.g. Osmium coat 40s, SEM batch #3..."
              placeholderTextColor={THEME.textMuted}
              style={styles.input}
            />
          </ScrollView>

          <View style={styles.actions}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              disabled={
                (tab === 'add' && (emptySlotIds.length === 0 || !stockDate.trim())) ||
                (tab === 'osmium' && emptyTipSlotIds.length === 0) ||
                (tab === 'form' && emptyTipSlotIds.length === 0)
              }
              onPress={() => {
                const note = comment.trim() || undefined;
                if (tab === 'add') {
                  onBatchAddEmpty({
                    slotIds: emptySlotIds,
                    type: tipType,
                    stockDate: stockDate.trim(),
                    osmiumCoated: addOsmiumCoated,
                    comment: note,
                  });
                } else if (tab === 'osmium') {
                  onBatchOsmium(emptyTipSlotIds, batchOsmiumCoated, note);
                } else {
                  onBatchForm({
                    slotIds: emptyTipSlotIds,
                    qualityFactor,
                    depositionDate: depositionDate.trim() || undefined,
                    comment: note,
                  });
                }
                onClose();
              }}
              style={[
                styles.confirmBtn,
                ((tab === 'add' && emptySlotIds.length === 0) ||
                  (tab !== 'add' && emptyTipSlotIds.length === 0)) &&
                  styles.disabledBtn,
              ]}
            >
              <Text style={styles.confirmBtnText}>Apply Batch Update</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.74)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '88%',
    backgroundColor: THEME.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 20,
  },
  title: {
    color: THEME.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    color: THEME.textSecondary,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#0B0F14',
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: THEME.selectAccent,
  },
  tabText: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  tabTextActive: {
    color: THEME.selectAccent,
  },
  emptyNotice: {
    color: THEME.textMuted,
    fontSize: 13,
    paddingVertical: 16,
    lineHeight: 19,
  },
  label: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 12,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: '#0B0F14',
    alignItems: 'center',
  },
  chipActive: {
    borderColor: '#3B82F6',
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
  },
  chipText: {
    color: THEME.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#93C5FD',
  },
  qualityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  qBtn: {
    width: '18%',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: '#0B0F14',
    alignItems: 'center',
  },
  qBtnActive: {
    borderColor: '#86EFAC',
    backgroundColor: 'rgba(134, 239, 172, 0.2)',
  },
  qBtnText: {
    color: THEME.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  qBtnTextActive: {
    color: '#86EFAC',
  },
  input: {
    backgroundColor: '#0B0F14',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: THEME.textPrimary,
    fontSize: 14,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: THEME.surfaceElevated,
  },
  cancelBtnText: {
    color: THEME.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  confirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#0284C7',
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.4,
  },
});
