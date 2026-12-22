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
import {
  MistakeTag,
  PracticeStation,
  TransferDirection,
} from '../types/practice';
import {
  getDirectionLabel,
  getSlotCoordinateLabel,
  MISTAKE_TAGS,
  PRACTICE_TIP_COUNT,
} from '../constants/practice';
import { THEME } from '../constants/cantilever';

interface PracticeMistakeModalProps {
  visible: boolean;
  station: PracticeStation;
  defaultDirection: TransferDirection;
  defaultSlotNumber: number; // 1..25
  passBaseOps: number; // ops completed before the current pass/round
  currentTotalOps: number;
  onClose: () => void;
  onConfirm: (params: {
    slotNumber: number;
    opNumber: number;
    direction: TransferDirection;
    tag: MistakeTag;
    note: string;
    endRunAfter: boolean;
  }) => void;
}

export function PracticeMistakeModal({
  visible,
  station,
  defaultDirection,
  defaultSlotNumber,
  passBaseOps,
  currentTotalOps,
  onClose,
  onConfirm,
}: PracticeMistakeModalProps) {
  const isHolder = station === 'cantilever_holder';
  const [slotText, setSlotText] = useState(String(defaultSlotNumber));
  const [direction, setDirection] = useState<TransferDirection>(defaultDirection);
  const [opText, setOpText] = useState('');
  const [tag, setTag] = useState<MistakeTag>('dropped');
  const [note, setNote] = useState('');

  const computeSuggestedOp = (slotNum: number, dir: TransferDirection): number => {
    const safeSlot = Math.max(1, Math.min(PRACTICE_TIP_COUNT, slotNum));
    if (isHolder) {
      // Each prior tip in round = 2 ops; mounting = +1, unmounting = +2
      const calc = passBaseOps + (safeSlot - 1) * 2 + (dir === 'box_to_target' ? 1 : 2);
      return Math.max(1, calc);
    }
    const calc = passBaseOps + safeSlot;
    return Math.max(1, calc);
  };

  useEffect(() => {
    if (visible) {
      const clampedSlot = Math.max(1, Math.min(PRACTICE_TIP_COUNT, defaultSlotNumber));
      setSlotText(String(clampedSlot));
      setDirection(defaultDirection);
      const suggested = computeSuggestedOp(clampedSlot, defaultDirection);
      setOpText(String(Math.max(suggested, currentTotalOps + 1)));
      setTag('dropped');
      setNote('');
    }
  }, [visible, defaultSlotNumber, defaultDirection, passBaseOps, currentTotalOps]);

  const parsedSlot = Math.max(
    1,
    Math.min(PRACTICE_TIP_COUNT, parseInt(slotText, 10) || defaultSlotNumber)
  );
  const parsedOp = Math.max(1, parseInt(opText, 10) || currentTotalOps + 1);

  const handleSlotChange = (val: string) => {
    setSlotText(val);
    const num = parseInt(val, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= PRACTICE_TIP_COUNT) {
      setOpText(String(computeSuggestedOp(num, direction)));
    }
  };

  const handleDirectionChange = (dir: TransferDirection) => {
    setDirection(dir);
    if (isHolder) {
      setOpText(String(computeSuggestedOp(parsedSlot, dir)));
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior="padding"
        enabled={Platform.OS !== 'web'}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Log Mistake</Text>
          <Text style={styles.subtitle}>
            Slot #{parsedSlot} ({getSlotCoordinateLabel(parsedSlot)}) • Operation #{parsedOp}
          </Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {/* Slot & Op # */}
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Tip Slot (1–25)</Text>
                <TextInput
                  value={slotText}
                  onChangeText={handleSlotChange}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Operation #</Text>
                <TextInput
                  value={opText}
                  onChangeText={setOpText}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
            </View>

            {/* Direction */}
            <Text style={styles.label}>Transfer Direction</Text>
            <View style={styles.dirRow}>
              <Pressable
                onPress={() => handleDirectionChange('box_to_target')}
                style={[
                  styles.dirChip,
                  direction === 'box_to_target' && styles.dirChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.dirChipText,
                    direction === 'box_to_target' && styles.dirChipTextActive,
                  ]}
                >
                  {getDirectionLabel(station, 'box_to_target')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handleDirectionChange('target_to_box')}
                style={[
                  styles.dirChip,
                  direction === 'target_to_box' && styles.dirChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.dirChipText,
                    direction === 'target_to_box' && styles.dirChipTextActive,
                  ]}
                >
                  {getDirectionLabel(station, 'target_to_box')}
                </Text>
              </Pressable>
            </View>

            {/* Mistake Tag */}
            <Text style={styles.label}>What Happened?</Text>
            <View style={styles.tagWrap}>
              {MISTAKE_TAGS.map((m) => {
                const active = tag === m.key;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => setTag(m.key)}
                    style={[styles.tagChip, active && styles.tagChipActive]}
                  >
                    <Text
                      style={[
                        styles.tagChipText,
                        active && styles.tagChipTextActive,
                      ]}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Optional Note */}
            <Text style={styles.label}>Details / Note (Optional)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Dropped onto stage while moving too fast"
              placeholderTextColor={THEME.textMuted}
              multiline
              style={[styles.input, styles.textArea]}
            />
          </ScrollView>

          <View style={styles.actionsCol}>
            <Pressable
              onPress={() =>
                onConfirm({
                  slotNumber: parsedSlot,
                  opNumber: parsedOp,
                  direction,
                  tag,
                  note: note.trim(),
                  endRunAfter: false,
                })
              }
              style={styles.continueBtn}
            >
              <Text style={styles.continueBtnText}>Log Mistake &amp; Continue Run</Text>
            </Pressable>

            <View style={styles.bottomRow}>
              <Pressable onPress={onClose} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  onConfirm({
                    slotNumber: parsedSlot,
                    opNumber: parsedOp,
                    direction,
                    tag,
                    note: note.trim(),
                    endRunAfter: true,
                  })
                }
                style={styles.endRunBtn}
              >
                <Text style={styles.endRunBtnText}>Log &amp; Finish Run</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    backgroundColor: THEME.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#7F1D1D',
    padding: 18,
  },
  title: {
    color: '#FCA5A5',
    fontSize: 19,
    fontWeight: '800',
  },
  subtitle: {
    color: THEME.textSecondary,
    fontSize: 12,
    marginTop: 3,
    marginBottom: 8,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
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
  input: {
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: THEME.textPrimary,
    fontSize: 14,
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  dirRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dirChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
  },
  dirChipActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: '#38BDF8',
  },
  dirChipText: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  dirChipTextActive: {
    color: '#7DD3FC',
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  tagChip: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  tagChipActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.22)',
    borderColor: '#EF4444',
  },
  tagChipText: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  tagChipTextActive: {
    color: '#FECACA',
  },
  actionsCol: {
    marginTop: 16,
    gap: 10,
  },
  continueBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  bottomRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: THEME.surfaceElevated,
    borderRadius: 11,
    paddingVertical: 11,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: THEME.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  endRunBtn: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: 11,
    paddingVertical: 11,
    alignItems: 'center',
  },
  endRunBtnText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '800',
  },
});
