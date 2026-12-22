import React, { useEffect, useState } from 'react';
import {
  Alert,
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
  PracticeMistake,
  PracticeRun,
  PracticeStation,
  TransferDirection,
} from '../types/practice';
import {
  DEFAULT_TARGET_OPS,
  getCurrentTimeHHMM,
  getDirectionLabel,
  getMistakeTagLabel,
  getSlotCoordinateLabel,
  MISTAKE_TAGS,
  STATION_CONFIG,
  STATION_LIST,
} from '../constants/practice';
import { generateId, getTodayDateString, THEME } from '../constants/cantilever';

interface ManualRunModalProps {
  visible: boolean;
  editingRun: PracticeRun | null; // null = creating new archival run
  defaultStation: PracticeStation;
  getSuggestedAttemptNumber: (station: PracticeStation) => number;
  onClose: () => void;
  onSave: (data: {
    attemptNumber: number;
    station: PracticeStation;
    date: string;
    time: string;
    totalOps: number;
    targetOps?: number;
    durationSeconds?: number;
    mistakes: PracticeMistake[];
    notes?: string;
    isArchival: boolean;
  }) => void;
  onDelete?: (runId: string) => void;
}

export function ManualRunModal({
  visible,
  editingRun,
  defaultStation,
  getSuggestedAttemptNumber,
  onClose,
  onSave,
  onDelete,
}: ManualRunModalProps) {
  const [station, setStation] = useState<PracticeStation>(defaultStation);
  const [attemptText, setAttemptText] = useState(
    String(getSuggestedAttemptNumber(defaultStation))
  );
  const [dateText, setDateText] = useState(getTodayDateString());
  const [timeText, setTimeText] = useState(getCurrentTimeHHMM());
  const [totalOpsText, setTotalOpsText] = useState('');
  const [targetOpsText, setTargetOpsText] = useState('');
  const [minsText, setMinsText] = useState('');
  const [secsText, setSecsText] = useState('');
  const [notes, setNotes] = useState('');
  const [mistakes, setMistakes] = useState<PracticeMistake[]>([]);

  // Inline "add mistake" builder state
  const [addingMistake, setAddingMistake] = useState(false);
  const [mOpText, setMOpText] = useState('');
  const [mSlotText, setMSlotText] = useState('');
  const [mDir, setMDir] = useState<TransferDirection>('box_to_target');
  const [mTag, setMTag] = useState<MistakeTag>('dropped');
  const [mNote, setMNote] = useState('');

  useEffect(() => {
    if (visible) {
      if (editingRun) {
        setStation(editingRun.station);
        setAttemptText(String(editingRun.attemptNumber));
        setDateText(editingRun.date);
        setTimeText(editingRun.time);
        setTotalOpsText(String(editingRun.totalOps));
        setTargetOpsText(editingRun.targetOps ? String(editingRun.targetOps) : '');
        if (editingRun.durationSeconds && editingRun.durationSeconds > 0) {
          setMinsText(String(Math.floor(editingRun.durationSeconds / 60)));
          setSecsText(String(editingRun.durationSeconds % 60));
        } else {
          setMinsText('');
          setSecsText('');
        }
        setNotes(editingRun.notes ?? '');
        setMistakes(editingRun.mistakes);
      } else {
        setStation(defaultStation);
        setAttemptText(String(getSuggestedAttemptNumber(defaultStation)));
        setDateText(getTodayDateString());
        setTimeText(getCurrentTimeHHMM());
        setTotalOpsText('');
        setTargetOpsText('');
        setMinsText('');
        setSecsText('');
        setNotes('');
        setMistakes([]);
      }
      setAddingMistake(false);
      setMOpText('');
      setMSlotText('');
      setMDir('box_to_target');
      setMTag('dropped');
      setMNote('');
    }
  }, [visible, editingRun, defaultStation, getSuggestedAttemptNumber]);

  const parsedTotalOps = parseInt(totalOpsText, 10);
  const canSave =
    !Number.isNaN(parsedTotalOps) &&
    parsedTotalOps >= 0 &&
    dateText.trim().length > 0 &&
    timeText.trim().length > 0;

  const handleAddMistake = () => {
    const opNum = parseInt(mOpText, 10);
    if (Number.isNaN(opNum) || opNum < 1) return;
    const slotNum = parseInt(mSlotText, 10);
    const entry: PracticeMistake = {
      id: generateId('err'),
      opNumber: opNum,
      slotNumber:
        !Number.isNaN(slotNum) && slotNum >= 1 && slotNum <= 25
          ? slotNum
          : undefined,
      direction: mDir,
      tag: mTag,
      note: mNote.trim(),
    };
    setMistakes((prev) => [...prev, entry].sort((a, b) => a.opNumber - b.opNumber));
    setAddingMistake(false);
    setMOpText('');
    setMSlotText('');
    setMNote('');
  };

  const handleDeleteRun = () => {
    if (!editingRun || !onDelete) return;
    if (Platform.OS === 'web') {
      const ok =
        typeof window !== 'undefined'
          ? window.confirm(`Delete Attempt #${editingRun.attemptNumber}?`)
          : true;
      if (ok) {
        onDelete(editingRun.id);
        onClose();
      }
      return;
    }
    Alert.alert(
      'Delete Practice Run?',
      `Permanently remove Attempt #${editingRun.attemptNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDelete(editingRun.id);
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior="padding"
        enabled={Platform.OS !== 'web'}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {editingRun ? `Edit Attempt #${editingRun.attemptNumber}` : 'Log Past / Archival Run'}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            style={{ flexGrow: 0 }}
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {/* Station */}
            <Text style={styles.label}>Station</Text>
            <View style={styles.stationRow}>
              {STATION_LIST.map((st) => {
                const active = station === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => {
                      setStation(st);
                      if (!editingRun) {
                        setAttemptText(String(getSuggestedAttemptNumber(st)));
                      }
                    }}
                    style={[styles.stationBtn, active && styles.stationBtnActive]}
                  >
                    <Text
                      style={[
                        styles.stationText,
                        active && styles.stationTextActive,
                      ]}
                    >
                      {STATION_CONFIG[st].shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Attempt # + Total Ops */}
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Attempt #</Text>
                <TextInput
                  value={attemptText}
                  onChangeText={setAttemptText}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Total Operations *</Text>
                <TextInput
                  value={totalOpsText}
                  onChangeText={setTotalOpsText}
                  keyboardType="number-pad"
                  placeholder="e.g. 200 or 67"
                  placeholderTextColor={THEME.textMuted}
                  style={styles.input}
                />
              </View>
            </View>

            {/* Date + Time (HH:MM) */}
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
                <TextInput
                  value={dateText}
                  onChangeText={setDateText}
                  placeholder="2026-12-22"
                  placeholderTextColor={THEME.textMuted}
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Time (HH:MM)</Text>
                <TextInput
                  value={timeText}
                  onChangeText={setTimeText}
                  placeholder="16:38"
                  placeholderTextColor={THEME.textMuted}
                  style={styles.input}
                />
              </View>
            </View>

            {/* Target + Optional Duration */}
            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Target Ops (Opt.)</Text>
                <TextInput
                  value={targetOpsText}
                  onChangeText={setTargetOpsText}
                  keyboardType="number-pad"
                  placeholder="200 or blank"
                  placeholderTextColor={THEME.textMuted}
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Duration Min : Sec (Opt.)</Text>
                <View style={styles.durRow}>
                  <TextInput
                    value={minsText}
                    onChangeText={setMinsText}
                    keyboardType="number-pad"
                    placeholder="min"
                    placeholderTextColor={THEME.textMuted}
                    style={[styles.input, { flex: 1 }]}
                  />
                  <Text style={styles.colon}>:</Text>
                  <TextInput
                    value={secsText}
                    onChangeText={setSecsText}
                    keyboardType="number-pad"
                    placeholder="sec"
                    placeholderTextColor={THEME.textMuted}
                    style={[styles.input, { flex: 1 }]}
                  />
                </View>
              </View>
            </View>

            {/* Mistakes Section */}
            <View style={styles.mistakeHeader}>
              <Text style={styles.label}>Mistakes ({mistakes.length})</Text>
              {!addingMistake && (
                <Pressable
                  onPress={() => setAddingMistake(true)}
                  style={styles.addMistakeSmallBtn}
                >
                  <Text style={styles.addMistakeSmallText}>+ Add Mistake</Text>
                </Pressable>
              )}
            </View>

            {mistakes.map((m) => (
              <View key={m.id} style={styles.mistakeCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.mistakeTitle}>
                    Op #{m.opNumber}
                    {m.slotNumber ? ` (${getSlotCoordinateLabel(m.slotNumber)})` : ''} •{' '}
                    {getMistakeTagLabel(m.tag)}
                  </Text>
                  <Text style={styles.mistakeSub}>
                    {getDirectionLabel(station, m.direction)}
                    {m.note ? ` — “${m.note}”` : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setMistakes((prev) => prev.filter((item) => item.id !== m.id))
                  }
                  style={styles.removeSmallBtn}
                >
                  <Text style={styles.removeSmallText}>✕</Text>
                </Pressable>
              </View>
            ))}

            {addingMistake && (
              <View style={styles.mistakeBuilder}>
                <Text style={styles.builderTitle}>New Mistake Entry</Text>
                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>Op # *</Text>
                    <TextInput
                      value={mOpText}
                      onChangeText={setMOpText}
                      keyboardType="number-pad"
                      placeholder="e.g. 67"
                      placeholderTextColor={THEME.textMuted}
                      style={styles.input}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>Slot 1–25 (Opt.)</Text>
                    <TextInput
                      value={mSlotText}
                      onChangeText={setMSlotText}
                      keyboardType="number-pad"
                      placeholder="e.g. 17"
                      placeholderTextColor={THEME.textMuted}
                      style={styles.input}
                    />
                  </View>
                </View>

                <Text style={styles.miniLabel}>Direction</Text>
                <View style={styles.twoCol}>
                  <Pressable
                    onPress={() => setMDir('box_to_target')}
                    style={[
                      styles.miniChip,
                      mDir === 'box_to_target' && styles.miniChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.miniChipText,
                        mDir === 'box_to_target' && styles.miniChipTextActive,
                      ]}
                    >
                      {getDirectionLabel(station, 'box_to_target')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setMDir('target_to_box')}
                    style={[
                      styles.miniChip,
                      mDir === 'target_to_box' && styles.miniChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.miniChipText,
                        mDir === 'target_to_box' && styles.miniChipTextActive,
                      ]}
                    >
                      {getDirectionLabel(station, 'target_to_box')}
                    </Text>
                  </Pressable>
                </View>

                <Text style={styles.miniLabel}>Tag</Text>
                <View style={styles.tagWrap}>
                  {MISTAKE_TAGS.map((t) => (
                    <Pressable
                      key={t.key}
                      onPress={() => setMTag(t.key)}
                      style={[
                        styles.tagPill,
                        mTag === t.key && styles.tagPillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.tagPillText,
                          mTag === t.key && styles.tagPillTextActive,
                        ]}
                      >
                        {t.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.miniLabel}>Note</Text>
                <TextInput
                  value={mNote}
                  onChangeText={setMNote}
                  placeholder="What went wrong?"
                  placeholderTextColor={THEME.textMuted}
                  style={styles.input}
                />

                <View style={styles.builderActions}>
                  <Pressable
                    onPress={() => setAddingMistake(false)}
                    style={styles.cancelSmallBtn}
                  >
                    <Text style={styles.cancelSmallText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    disabled={!mOpText.trim()}
                    onPress={handleAddMistake}
                    style={[
                      styles.confirmSmallBtn,
                      !mOpText.trim() && { opacity: 0.4 },
                    ]}
                  >
                    <Text style={styles.confirmSmallText}>Add Mistake</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Notes */}
            <Text style={styles.label}>Run Notes (Optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Any extra context from your lab notebook..."
              placeholderTextColor={THEME.textMuted}
              multiline
              style={[styles.input, { minHeight: 62, textAlignVertical: 'top' }]}
            />

            {/* Save / Delete */}
            <View style={styles.footerActions}>
              <Pressable
                disabled={!canSave}
                onPress={() => {
                  if (!canSave) return;
                  const parsedAttempt = Math.max(
                    1,
                    parseInt(attemptText, 10) || getSuggestedAttemptNumber(station)
                  );
                  const parsedTarget = parseInt(targetOpsText, 10);
                  const mins = parseInt(minsText, 10) || 0;
                  const secs = parseInt(secsText, 10) || 0;
                  const totalDuration = mins * 60 + secs;

                  onSave({
                    attemptNumber: parsedAttempt,
                    station,
                    date: dateText.trim(),
                    time: timeText.trim(),
                    totalOps: parsedTotalOps,
                    targetOps:
                      !Number.isNaN(parsedTarget) && parsedTarget > 0
                        ? parsedTarget
                        : undefined,
                    durationSeconds: totalDuration > 0 ? totalDuration : undefined,
                    mistakes,
                    notes: notes.trim() || undefined,
                    isArchival: editingRun ? Boolean(editingRun.isArchival) : true,
                  });
                  onClose();
                }}
                style={[styles.savePrimaryBtn, !canSave && { opacity: 0.45 }]}
              >
                <Text style={styles.savePrimaryText}>
                  {editingRun ? 'Save Changes' : 'Save Past Run'}
                </Text>
              </Pressable>

              {editingRun && onDelete && (
                <Pressable onPress={handleDeleteRun} style={styles.deleteRunBtn}>
                  <Text style={styles.deleteRunText}>Delete Run</Text>
                </Pressable>
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 540,
    maxHeight: '92%',
    backgroundColor: THEME.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: THEME.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#0E131A',
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  title: {
    color: THEME.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: THEME.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  body: {
    padding: 16,
    paddingBottom: 32,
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
  stationRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stationBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
  },
  stationBtnActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: '#38BDF8',
  },
  stationText: {
    color: THEME.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  stationTextActive: {
    color: '#7DD3FC',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  durRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  colon: {
    color: THEME.textSecondary,
    fontWeight: '800',
  },
  input: {
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    color: THEME.textPrimary,
    fontSize: 14,
  },
  mistakeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  addMistakeSmallBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    borderWidth: 1,
    borderColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  addMistakeSmallText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
  },
  mistakeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: '#7F1D1D',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  mistakeTitle: {
    color: '#FECACA',
    fontSize: 13,
    fontWeight: '700',
  },
  mistakeSub: {
    color: THEME.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  removeSmallBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#7F1D1D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeSmallText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '800',
  },
  mistakeBuilder: {
    backgroundColor: '#0E131A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  builderTitle: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 4,
  },
  miniLabel: {
    color: THEME.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 4,
  },
  miniChip: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
  },
  miniChipActive: {
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
  },
  miniChipText: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  miniChipTextActive: {
    color: '#7DD3FC',
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  tagPillActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderColor: '#EF4444',
  },
  tagPillText: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  tagPillTextActive: {
    color: '#FECACA',
  },
  builderActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  cancelSmallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: THEME.surfaceElevated,
  },
  cancelSmallText: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  confirmSmallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#DC2626',
  },
  confirmSmallText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  footerActions: {
    marginTop: 18,
    gap: 10,
  },
  savePrimaryBtn: {
    backgroundColor: '#0284C7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  savePrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  deleteRunBtn: {
    backgroundColor: 'rgba(220, 38, 38, 0.16)',
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  deleteRunText: {
    color: '#FCA5A5',
    fontSize: 14,
    fontWeight: '800',
  },
});
