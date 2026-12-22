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
import { PracticeStation } from '../types/practice';
import { formatDurationMMSS, STATION_CONFIG } from '../constants/practice';
import { THEME } from '../constants/cantilever';

interface PracticeFinishModalProps {
  visible: boolean;
  attemptNumber: number;
  station: PracticeStation;
  date: string;
  time: string;
  totalOps: number;
  mistakeCount: number;
  durationSeconds: number;
  onKeepPracticing: () => void;
  onConfirmSave: (notes?: string) => void;
  onDiscard: () => void;
}

export function PracticeFinishModal({
  visible,
  attemptNumber,
  station,
  date,
  time,
  totalOps,
  mistakeCount,
  durationSeconds,
  onKeepPracticing,
  onConfirmSave,
  onDiscard,
}: PracticeFinishModalProps) {
  const [notes, setNotes] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (visible) {
      setNotes('');
      setConfirmDiscard(false);
    }
  }, [visible]);

  const cfg = STATION_CONFIG[station];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onKeepPracticing}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior="padding"
        enabled={Platform.OS !== 'web'}
      >
        <View style={styles.card}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <Text style={styles.title}>Finish &amp; Save Run?</Text>
          <Text style={styles.subtitle}>
            Attempt #{attemptNumber} • {cfg.label} • {date} {time}
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: '#4ADE80' }]}>{totalOps}</Text>
              <Text style={styles.statLbl}>Ops</Text>
            </View>
            <View style={styles.statBox}>
              <Text
                style={[
                  styles.statVal,
                  { color: mistakeCount > 0 ? '#FCA5A5' : '#4ADE80' },
                ]}
              >
                {mistakeCount}
              </Text>
              <Text style={styles.statLbl}>Mistakes</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: '#38BDF8' }]}>
                {formatDurationMMSS(durationSeconds)}
              </Text>
              <Text style={styles.statLbl}>Time</Text>
            </View>
          </View>

          <Text style={styles.label}>Optional Run Note</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. Felt steady until pass 3, good lighting..."
            placeholderTextColor={THEME.textMuted}
            multiline
            style={styles.input}
          />

          <View style={styles.btnStack}>
            <Pressable
              onPress={() => onConfirmSave(notes.trim() || undefined)}
              style={styles.saveBtn}
            >
              <Text style={styles.saveBtnText}>✓ Save &amp; Finish Run</Text>
            </Pressable>

            <Pressable onPress={onKeepPracticing} style={styles.keepBtn}>
              <Text style={styles.keepBtnText}>← Keep Practicing</Text>
            </Pressable>

            {!confirmDiscard ? (
              <Pressable
                onPress={() => setConfirmDiscard(true)}
                style={styles.discardLink}
              >
                <Text style={styles.discardLinkText}>Discard Run Without Saving</Text>
              </Pressable>
            ) : (
              <Pressable onPress={onDiscard} style={styles.discardConfirmBtn}>
                <Text style={styles.discardConfirmText}>
                  Tap Again to Confirm Discard
                </Text>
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
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: THEME.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 20,
  },
  title: {
    color: THEME.textPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  subtitle: {
    color: THEME.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 19,
    fontWeight: '900',
  },
  statLbl: {
    color: THEME.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  label: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 16,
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
    minHeight: 64,
    textAlignVertical: 'top',
  },
  btnStack: {
    marginTop: 18,
    gap: 12,
  },
  saveBtn: {
    backgroundColor: '#0284C7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  keepBtn: {
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  keepBtnText: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  discardLink: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  discardLinkText: {
    color: THEME.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  discardConfirmBtn: {
    backgroundColor: 'rgba(220, 38, 38, 0.2)',
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  discardConfirmText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '800',
  },
});
