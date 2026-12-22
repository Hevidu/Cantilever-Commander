import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SlotId, TipType } from '../types/cantilever';
import { getTodayDateString, THEME, TIP_TYPES } from '../constants/cantilever';

interface AddTipModalProps {
  visible: boolean;
  slotIds: SlotId[];
  onClose: () => void;
  onConfirm: (params: {
    type: TipType;
    stockDate: string;
    osmiumCoated: boolean;
    comment?: string;
  }) => void;
}

export function AddTipModal({
  visible,
  slotIds,
  onClose,
  onConfirm,
}: AddTipModalProps) {
  const [tipType, setTipType] = useState<TipType>('AC10');
  const [stockDate, setStockDate] = useState<string>(getTodayDateString());
  const [osmiumCoated, setOsmiumCoated] = useState<boolean>(false);
  const [comment, setComment] = useState<string>('');

  useEffect(() => {
    if (visible) {
      setStockDate(getTodayDateString());
      setOsmiumCoated(false);
      setComment('');
    }
  }, [visible]);

  const isBatch = slotIds.length > 1;
  const title = isBatch
    ? `Add ${slotIds.length} Empty Tips`
    : `Add Tip to Slot ${slotIds[0] ?? ''}`;

  const canSubmit = stockDate.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior="padding"
        enabled={Platform.OS !== 'web'}
      >
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          {isBatch && (
            <Text style={styles.subtitle}>
              Slots: {slotIds.join(', ')}
            </Text>
          )}

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {/* Tip Type */}
            <Text style={styles.label}>Cantilever Type</Text>
            <View style={styles.chipRow}>
              {TIP_TYPES.map((t) => {
                const active = tipType === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setTipType(t)}
                    style={[styles.typeChip, active && styles.typeChipActive]}
                  >
                    <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                      {t}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Date taken from stock */}
            <Text style={styles.label}>Date Taken From Cantilever Stock</Text>
            <View style={styles.dateRow}>
              <TextInput
                value={stockDate}
                onChangeText={setStockDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={THEME.textMuted}
                style={[styles.input, { flex: 1 }]}
              />
              <Pressable
                onPress={() => setStockDate(getTodayDateString())}
                style={styles.todayBtn}
              >
                <Text style={styles.todayBtnText}>Today</Text>
              </Pressable>
            </View>

            {/* Osmium coating */}
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Osmium Coated</Text>
                <Text style={styles.switchSubtitle}>
                  Default is Not coated (can be updated after Osmium coating)
                </Text>
              </View>
              <Switch
                value={osmiumCoated}
                onValueChange={setOsmiumCoated}
                trackColor={{ false: '#334155', true: '#3B82F6' }}
                thumbColor="#F8FAFC"
              />
            </View>

            {/* Optional comment */}
            <Text style={styles.label}>Comment (Optional)</Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Lot number, wafer note, observations..."
              placeholderTextColor={THEME.textMuted}
              multiline
              style={[styles.input, styles.textArea]}
            />
          </ScrollView>

          <View style={styles.actions}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              disabled={!canSubmit}
              onPress={() => {
                if (!canSubmit) return;
                onConfirm({
                  type: tipType,
                  stockDate: stockDate.trim(),
                  osmiumCoated,
                  comment: comment.trim() || undefined,
                });
              }}
              style={[styles.confirmBtn, !canSubmit && styles.disabledBtn]}
            >
              <Text style={styles.confirmBtnText}>
                {isBatch ? `Add ${slotIds.length} Tips` : 'Add Tip'}
              </Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    backgroundColor: THEME.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 20,
  },
  title: {
    color: THEME.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },
  subtitle: {
    color: THEME.textSecondary,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  label: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginTop: 14,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 10,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.surfaceElevated,
    alignItems: 'center',
  },
  typeChipActive: {
    borderColor: '#3B82F6',
    backgroundColor: 'rgba(59, 130, 246, 0.22)',
  },
  typeChipText: {
    color: THEME.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  typeChipTextActive: {
    color: '#93C5FD',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  todayBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  todayBtnText: {
    color: THEME.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#0B0F14',
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 12,
  },
  switchTitle: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  switchSubtitle: {
    color: THEME.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    paddingHorizontal: 16,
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
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.45,
  },
});
