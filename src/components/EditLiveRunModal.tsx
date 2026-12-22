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
import { PracticeStation, TransferDirection } from '../types/practice';
import { getDirectionLabel } from '../constants/practice';
import { THEME } from '../constants/cantilever';

interface EditLiveRunModalProps {
  visible: boolean;
  station: PracticeStation;
  attemptNumber: number;
  date: string;
  time: string;
  totalOps: number;
  targetOps?: number;
  direction: TransferDirection;
  onClose: () => void;
  onApply: (params: {
    attemptNumber: number;
    date: string;
    time: string;
    totalOps: number;
    targetOps?: number;
    direction: TransferDirection;
  }) => void;
}

export function EditLiveRunModal({
  visible,
  station,
  attemptNumber,
  date,
  time,
  totalOps,
  targetOps,
  direction,
  onClose,
  onApply,
}: EditLiveRunModalProps) {
  const [attemptText, setAttemptText] = useState(String(attemptNumber));
  const [dateText, setDateText] = useState(date);
  const [timeText, setTimeText] = useState(time);
  const [opsText, setOpsText] = useState(String(totalOps));
  const [targetText, setTargetText] = useState(targetOps ? String(targetOps) : '');
  const [dir, setDir] = useState<TransferDirection>(direction);

  useEffect(() => {
    if (visible) {
      setAttemptText(String(attemptNumber));
      setDateText(date);
      setTimeText(time);
      setOpsText(String(totalOps));
      setTargetText(targetOps ? String(targetOps) : '');
      setDir(direction);
    }
  }, [visible, attemptNumber, date, time, totalOps, targetOps, direction]);

  const isHolder = station === 'cantilever_holder';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior="padding"
        enabled={Platform.OS !== 'web'}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Edit Live Run Details</Text>
          <Text style={styles.subtitle}>
            Adjust numbers, target, time, or direction at any stage of your run.
          </Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <View style={styles.row}>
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
                <Text style={styles.label}>Current Ops</Text>
                <TextInput
                  value={opsText}
                  onChangeText={setOpsText}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
                <TextInput
                  value={dateText}
                  onChangeText={setDateText}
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

            <Text style={styles.label}>Run Target Ops (Leave blank for open-ended)</Text>
            <TextInput
              value={targetText}
              onChangeText={setTargetText}
              keyboardType="number-pad"
              placeholder="e.g. 200 (optional)"
              placeholderTextColor={THEME.textMuted}
              style={styles.input}
            />

            {!isHolder && (
              <>
                <Text style={styles.label}>Current Transfer Direction</Text>
                <View style={styles.row}>
                  <Pressable
                    onPress={() => setDir('box_to_target')}
                    style={[
                      styles.dirBtn,
                      dir === 'box_to_target' && styles.dirBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dirText,
                        dir === 'box_to_target' && styles.dirTextActive,
                      ]}
                    >
                      {getDirectionLabel(station, 'box_to_target')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setDir('target_to_box')}
                    style={[
                      styles.dirBtn,
                      dir === 'target_to_box' && styles.dirBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dirText,
                        dir === 'target_to_box' && styles.dirTextActive,
                      ]}
                    >
                      {getDirectionLabel(station, 'target_to_box')}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </ScrollView>

          <View style={styles.actions}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                const parsedAttempt = Math.max(1, parseInt(attemptText, 10) || attemptNumber);
                const parsedOps = Math.max(0, parseInt(opsText, 10) || 0);
                const parsedTarget = parseInt(targetText, 10);
                onApply({
                  attemptNumber: parsedAttempt,
                  date: dateText.trim() || date,
                  time: timeText.trim() || time,
                  totalOps: parsedOps,
                  targetOps:
                    !Number.isNaN(parsedTarget) && parsedTarget > 0
                      ? parsedTarget
                      : undefined,
                  direction: dir,
                });
                onClose();
              }}
              style={styles.saveBtn}
            >
              <Text style={styles.saveText}>Apply Changes</Text>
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
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    backgroundColor: THEME.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 18,
  },
  title: {
    color: THEME.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    color: THEME.textSecondary,
    fontSize: 12,
    marginTop: 3,
    marginBottom: 8,
  },
  row: {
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
    marginBottom: 5,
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
  dirBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
  },
  dirBtnActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: '#38BDF8',
  },
  dirText: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  dirTextActive: {
    color: '#7DD3FC',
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
  cancelText: {
    color: THEME.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#0284C7',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
