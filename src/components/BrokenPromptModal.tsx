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
import { BrokenReasonKey } from '../types/cantilever';
import { BROKEN_REASONS, THEME } from '../constants/cantilever';

interface BrokenPromptModalProps {
  visible: boolean;
  slotLabel: string;
  tipType: string;
  onClose: () => void;
  onConfirm: (params: {
    reasonCategory: BrokenReasonKey;
    reason: string;
    comment: string;
  }) => void;
}

export function BrokenPromptModal({
  visible,
  slotLabel,
  tipType,
  onClose,
  onConfirm,
}: BrokenPromptModalProps) {
  const [selectedKey, setSelectedKey] = useState<BrokenReasonKey | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [otherReason, setOtherReason] = useState<string>('');
  const [comment, setComment] = useState<string>('');

  useEffect(() => {
    if (visible) {
      setSelectedKey(null);
      setDropdownOpen(false);
      setOtherReason('');
      setComment('');
    }
  }, [visible]);

  const selectedOption = BROKEN_REASONS.find((r) => r.key === selectedKey);
  const resolvedReason =
    selectedKey === 'other'
      ? otherReason.trim()
      : selectedOption?.label ?? '';

  const isValid =
    selectedKey !== null &&
    resolvedReason.length > 0 &&
    comment.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior="padding"
        enabled={Platform.OS !== 'web'}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Mark Tip as Broken</Text>
          <Text style={styles.subtitle}>
            Slot {slotLabel} ({tipType}) will be moved to the Broken Archive and this slot will be freed.
          </Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {/* Reason dropdown */}
            <Text style={styles.label}>Reason for Breakage (Required)</Text>
            <Pressable
              onPress={() => setDropdownOpen((open) => !open)}
              style={styles.dropdownTrigger}
            >
              <Text
                style={[
                  styles.dropdownText,
                  !selectedOption && { color: THEME.textMuted },
                ]}
              >
                {selectedOption ? selectedOption.label : 'Select a reason...'}
              </Text>
              <Text style={styles.chevron}>{dropdownOpen ? '▲' : '▼'}</Text>
            </Pressable>

            {dropdownOpen && (
              <View style={styles.dropdownMenu}>
                {BROKEN_REASONS.map((opt) => {
                  const active = opt.key === selectedKey;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => {
                        setSelectedKey(opt.key);
                        setDropdownOpen(false);
                      }}
                      style={[styles.dropdownItem, active && styles.dropdownItemActive]}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          active && styles.dropdownItemTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {selectedKey === 'other' && (
              <>
                <Text style={styles.label}>Specify Other Reason (Required)</Text>
                <TextInput
                  value={otherReason}
                  onChangeText={setOtherReason}
                  placeholder="Describe what happened..."
                  placeholderTextColor={THEME.textMuted}
                  style={styles.input}
                />
              </>
            )}

            {/* Required comment */}
            <Text style={styles.label}>Comment (Required)</Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Add details about the failure, sample, or setup..."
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
              disabled={!isValid}
              onPress={() => {
                if (!isValid || !selectedKey) return;
                onConfirm({
                  reasonCategory: selectedKey,
                  reason: resolvedReason,
                  comment: comment.trim(),
                });
              }}
              style={[styles.confirmBtn, !isValid && styles.disabledBtn]}
            >
              <Text style={styles.confirmBtnText}>Archive Broken Tip</Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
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
    borderColor: '#7F1D1D',
    padding: 20,
  },
  title: {
    color: '#FCA5A5',
    fontSize: 19,
    fontWeight: '800',
  },
  subtitle: {
    color: THEME.textSecondary,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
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
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0B0F14',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  dropdownText: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  chevron: {
    color: THEME.textSecondary,
    fontSize: 12,
  },
  dropdownMenu: {
    marginTop: 6,
    backgroundColor: '#0B0F14',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  dropdownItemActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
  },
  dropdownItemText: {
    color: THEME.textPrimary,
    fontSize: 14,
  },
  dropdownItemTextActive: {
    color: '#FCA5A5',
    fontWeight: '700',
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
    minHeight: 82,
    textAlignVertical: 'top',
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
    backgroundColor: '#DC2626',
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
