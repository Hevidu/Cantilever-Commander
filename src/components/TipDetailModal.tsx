import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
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
import * as ImagePicker from 'expo-image-picker';
import { BrokenReasonKey, CantileverTip, TipImage } from '../types/cantilever';
import {
  CONDITION_COLORS,
  formatTimestamp,
  THEME,
} from '../constants/cantilever';
import { persistTipImageUri } from '../storage/boxStorage';
import { CantileverIcon } from './CantileverIcon';
import { BrokenPromptModal } from './BrokenPromptModal';

interface TipDetailModalProps {
  tip: CantileverTip | null;
  visible: boolean;
  readOnly?: boolean;
  onClose: () => void;
  onToggleInUse?: (inUse: boolean) => void;
  onToggleOsmium?: (coated: boolean) => void;
  onMarkFormed?: (params: {
    qualityFactor: number;
    depositionDate: string;
    comment?: string;
  }) => void;
  onUpdateFormed?: (params: {
    qualityFactor?: number;
    depositionDate?: string;
  }) => void;
  onAttachImage?: (kind: 'SEM' | 'AFM', uri: string, fileName?: string) => void;
  onDeleteImage?: (kind: 'SEM' | 'AFM', imageId: string) => void;
  onAddComment?: (comment: string) => void;
  onMarkBroken?: (params: {
    reasonCategory: BrokenReasonKey;
    reason: string;
    comment: string;
  }) => void;
  onRemoveFromSlot?: () => void;
  onUpdateBrokenComment?: (comment: string) => void;
  canRestoreToBox?: boolean;
  onRestoreToBox?: () => void;
  onDeleteArchived?: () => void;
}

export function TipDetailModal({
  tip,
  visible,
  readOnly = false,
  onClose,
  onToggleInUse,
  onToggleOsmium,
  onMarkFormed,
  onUpdateFormed,
  onAttachImage,
  onDeleteImage,
  onAddComment,
  onMarkBroken,
  onRemoveFromSlot,
  onUpdateBrokenComment,
  canRestoreToBox = false,
  onRestoreToBox,
  onDeleteArchived,
}: TipDetailModalProps) {
  const [showFormPanel, setShowFormPanel] = useState(false);
  const [formQuality, setFormQuality] = useState(5);
  const [formDepDate, setFormDepDate] = useState('');
  const [formComment, setFormComment] = useState('');

  const [editDepDate, setEditDepDate] = useState('');
  const [newComment, setNewComment] = useState('');
  const [editingBrokenComment, setEditingBrokenComment] = useState(false);
  const [brokenCommentDraft, setBrokenCommentDraft] = useState('');
  const [brokenModalOpen, setBrokenModalOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<TipImage | null>(null);

  useEffect(() => {
    if (tip && visible) {
      setShowFormPanel(false);
      setFormQuality(5);
      setFormDepDate(tip.emptyTraits.stockDate);
      setFormComment('');
      setEditDepDate(tip.formedTraits?.depositionDate ?? tip.emptyTraits.stockDate);
      setNewComment('');
      setEditingBrokenComment(false);
      setBrokenCommentDraft(tip.brokenTraits?.comment ?? '');
      setBrokenModalOpen(false);
      setPreviewImage(null);
    }
  }, [tip?.id, tip?.condition, tip?.formedTraits?.depositionDate, tip?.brokenTraits?.comment, visible]);

  if (!tip) return null;

  const condColor = CONDITION_COLORS[tip.condition];

  const handlePickImage = async (kind: 'SEM' | 'AFM') => {
    if (readOnly || !onAttachImage) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.92,
        allowsMultipleSelection: false,
      });
      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }
      const asset = result.assets[0];
      const savedUri = await persistTipImageUri(asset.uri, kind);
      onAttachImage(kind, savedUri, asset.fileName ?? `${kind.toLowerCase()}.png`);
    } catch (err) {
      console.warn('Image pick failed:', err);
      if (Platform.OS !== 'web') {
        Alert.alert('Image Error', 'Could not load the selected image.');
      }
    }
  };

  const handleClearSlot = () => {
    if (!onRemoveFromSlot) return;
    if (Platform.OS === 'web') {
      onRemoveFromSlot();
      onClose();
      return;
    }
    Alert.alert(
      'Clear Slot?',
      `Remove ${tip.type} from slot ${tip.slotId} without archiving? Use "Mark as Broken" if the tip broke.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Slot',
          style: 'destructive',
          onPress: () => {
            onRemoveFromSlot();
            onClose();
          },
        },
      ]
    );
  };

  const handleDeleteArchived = () => {
    if (!onDeleteArchived) return;
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined'
          ? window.confirm(
              `Permanently remove ${tip.type} (Slot ${tip.slotId}) from the Broken Archive?`
            )
          : true;
      if (confirmed) {
        onDeleteArchived();
        onClose();
      }
      return;
    }
    Alert.alert(
      'Delete Archived Tip?',
      `Permanently remove ${tip.type} (Slot ${tip.slotId}) from the Broken Archive? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDeleteArchived();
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
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconBox}>
                <CantileverIcon
                  type={tip.type}
                  condition={tip.condition}
                  width={30}
                  height={44}
                  osmiumCoated={tip.emptyTraits.osmiumCoated}
                  inUse={tip.inUse}
                />
              </View>
              <View>
                <View style={styles.titleRow}>
                  <Text style={styles.title}>
                    Slot {tip.slotId} • {tip.type}
                  </Text>
                  {tip.inUse && (
                    <View style={styles.inUseBadge}>
                      <Text style={styles.inUseBadgeText}>IN USE</Text>
                    </View>
                  )}
                </View>
                <View
                  style={[
                    styles.conditionBadge,
                    { backgroundColor: condColor.badgeBg },
                  ]}
                >
                  <Text style={[styles.conditionBadgeText, { color: condColor.badgeText }]}>
                    {condColor.label}
                  </Text>
                </View>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollBody}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            {/* Active In-Use Toggle */}
            {!readOnly && tip.condition !== 'broken' && onToggleInUse && (
              <View style={[styles.card, tip.inUse && styles.inUseCard]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.cardTitle}>In-Use Status</Text>
                    <Text style={styles.cardSubtext}>
                      {tip.inUse
                        ? 'Currently mounted on the HS-AFM scanner'
                        : 'Resting in the 4×6 tip box'}
                    </Text>
                  </View>
                  <Switch
                    value={tip.inUse}
                    onValueChange={onToggleInUse}
                    trackColor={{ false: '#334155', true: THEME.inUseAccent }}
                    thumbColor="#F8FAFC"
                  />
                </View>
              </View>
            )}

            {/* Broken Info Card (Archive) */}
            {tip.condition === 'broken' && tip.brokenTraits && (
              <View style={[styles.card, styles.brokenCard]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.brokenTitle}>Broken Record</Text>
                  {onUpdateBrokenComment && !editingBrokenComment && (
                    <Pressable
                      onPress={() => {
                        setBrokenCommentDraft(tip.brokenTraits?.comment ?? '');
                        setEditingBrokenComment(true);
                      }}
                      style={styles.editCommentBtn}
                    >
                      <Text style={styles.editCommentBtnText}>Edit Comment</Text>
                    </Pressable>
                  )}
                </View>
                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>Reason</Text>
                  <Text style={styles.brokenValue}>{tip.brokenTraits.reason}</Text>
                </View>
                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>Comment</Text>
                  {editingBrokenComment && onUpdateBrokenComment ? (
                    <View style={{ marginTop: 6, gap: 8 }}>
                      <TextInput
                        value={brokenCommentDraft}
                        onChangeText={setBrokenCommentDraft}
                        placeholder="Update breakage comment..."
                        placeholderTextColor={THEME.textMuted}
                        multiline
                        style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
                      />
                      <View style={styles.inlineActions}>
                        <Pressable
                          onPress={() => {
                            setEditingBrokenComment(false);
                            setBrokenCommentDraft(tip.brokenTraits?.comment ?? '');
                          }}
                          style={styles.secondaryBtn}
                        >
                          <Text style={styles.secondaryBtnText}>Cancel</Text>
                        </Pressable>
                        <Pressable
                          disabled={!brokenCommentDraft.trim()}
                          onPress={() => {
                            if (!brokenCommentDraft.trim()) return;
                            onUpdateBrokenComment(brokenCommentDraft.trim());
                            setEditingBrokenComment(false);
                          }}
                          style={[
                            styles.addNoteBtn,
                            !brokenCommentDraft.trim() && { opacity: 0.4 },
                          ]}
                        >
                          <Text style={styles.addNoteBtnText}>Save</Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <Text style={styles.metaValue}>{tip.brokenTraits.comment}</Text>
                  )}
                </View>
                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>Archived</Text>
                  <Text style={styles.metaValue}>
                    {formatTimestamp(tip.brokenTraits.brokenAt)}
                  </Text>
                </View>
              </View>
            )}

            {/* Empty / Stock Traits */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Cantilever Stock & Coating</Text>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Date taken from stock</Text>
                <Text style={styles.metaValue}>{tip.emptyTraits.stockDate}</Text>
              </View>
              <View style={[styles.rowBetween, { marginTop: 10 }]}>
                <View>
                  <Text style={styles.metaLabel}>Osmium Coating</Text>
                  <Text style={styles.metaValue}>
                    {tip.emptyTraits.osmiumCoated ? 'Coated (Os)' : 'Not coated'}
                  </Text>
                </View>
                {!readOnly && tip.condition === 'empty' && onToggleOsmium && (
                  <Switch
                    value={tip.emptyTraits.osmiumCoated}
                    onValueChange={onToggleOsmium}
                    trackColor={{ false: '#334155', true: '#3B82F6' }}
                    thumbColor="#F8FAFC"
                  />
                )}
              </View>

              {/* Transition Empty -> Formed */}
              {!readOnly && tip.condition === 'empty' && onMarkFormed && (
                <View style={{ marginTop: 14 }}>
                  {!showFormPanel ? (
                    <Pressable
                      onPress={() => setShowFormPanel(true)}
                      style={styles.formTriggerBtn}
                    >
                      <Text style={styles.formTriggerBtnText}>
                        + Mark as Formed (EBD Deposited)
                      </Text>
                    </Pressable>
                  ) : (
                    <View style={styles.formPanel}>
                      <Text style={styles.formPanelTitle}>EBD Deposition Details</Text>

                      <Text style={styles.fieldLabel}>
                        Quality Factor (1 Poor – 10 Excellent)
                      </Text>
                      <View style={styles.qualityGrid}>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((q) => (
                          <Pressable
                            key={q}
                            onPress={() => setFormQuality(q)}
                            style={[
                              styles.qBtn,
                              formQuality === q && styles.qBtnActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.qBtnText,
                                formQuality === q && styles.qBtnTextActive,
                              ]}
                            >
                              {q}
                            </Text>
                          </Pressable>
                        ))}
                      </View>

                      <Text style={styles.fieldLabel}>
                        Deposition Date (defaults to stock date)
                      </Text>
                      <TextInput
                        value={formDepDate}
                        onChangeText={setFormDepDate}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={THEME.textMuted}
                        style={styles.input}
                      />

                      <Text style={styles.fieldLabel}>Comment (Optional)</Text>
                      <TextInput
                        value={formComment}
                        onChangeText={setFormComment}
                        placeholder="EBD length, growth time, SEM note..."
                        placeholderTextColor={THEME.textMuted}
                        style={styles.input}
                      />

                      <View style={styles.inlineActions}>
                        <Pressable
                          onPress={() => setShowFormPanel(false)}
                          style={styles.secondaryBtn}
                        >
                          <Text style={styles.secondaryBtnText}>Cancel</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            onMarkFormed({
                              qualityFactor: formQuality,
                              depositionDate: formDepDate.trim() || tip.emptyTraits.stockDate,
                              comment: formComment.trim() || undefined,
                            });
                            setShowFormPanel(false);
                          }}
                          style={styles.primaryGreenBtn}
                        >
                          <Text style={styles.primaryGreenBtnText}>Confirm EBD Formed</Text>
                        </Pressable>
                      </View>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Formed EBD Traits */}
            {tip.formedTraits && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Formed EBD Properties</Text>

                <Text style={styles.fieldLabel}>
                  Quality Factor: {tip.formedTraits.qualityFactor} / 10
                </Text>
                {!readOnly && tip.condition === 'formed' && onUpdateFormed ? (
                  <View style={styles.qualityGrid}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((q) => {
                      const active = tip.formedTraits?.qualityFactor === q;
                      const handleDeleteArchived = () => {
    if (!onDeleteArchived) return;
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined'
          ? window.confirm(
              `Permanently remove ${tip.type} (Slot ${tip.slotId}) from the Broken Archive?`
            )
          : true;
      if (confirmed) {
        onDeleteArchived();
        onClose();
      }
      return;
    }
    Alert.alert(
      'Delete Archived Tip?',
      `Permanently remove ${tip.type} (Slot ${tip.slotId}) from the Broken Archive? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDeleteArchived();
            onClose();
          },
        },
      ]
    );
  };

  return (
                        <Pressable
                          key={q}
                          onPress={() => onUpdateFormed({ qualityFactor: q })}
                          style={[styles.qBtn, active && styles.qBtnActive]}
                        >
                          <Text style={[styles.qBtnText, active && styles.qBtnTextActive]}>
                            {q}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={styles.metaValue}>
                    {tip.formedTraits.qualityFactor} / 10
                  </Text>
                )}

                <Text style={styles.fieldLabel}>Deposition Date</Text>
                {!readOnly && tip.condition === 'formed' && onUpdateFormed ? (
                  <View style={styles.dateEditRow}>
                    <TextInput
                      value={editDepDate}
                      onChangeText={setEditDepDate}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={THEME.textMuted}
                      style={[styles.input, { flex: 1 }]}
                    />
                    {editDepDate.trim() !== tip.formedTraits.depositionDate && (
                      <Pressable
                        onPress={() =>
                          onUpdateFormed({ depositionDate: editDepDate.trim() })
                        }
                        style={styles.saveDateBtn}
                      >
                        <Text style={styles.saveDateBtnText}>Save</Text>
                      </Pressable>
                    )}
                  </View>
                ) : (
                  <Text style={styles.metaValue}>{tip.formedTraits.depositionDate}</Text>
                )}

                {/* SEM Images */}
                <View style={styles.imageSection}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.fieldLabel}>
                      SEM Images ({tip.formedTraits.semImages.length})
                    </Text>
                    {!readOnly && tip.condition === 'formed' && onAttachImage && (
                      <Pressable
                        onPress={() => handlePickImage('SEM')}
                        style={styles.addImgBtn}
                      >
                        <Text style={styles.addImgBtnText}>+ Add SEM PNG</Text>
                      </Pressable>
                    )}
                  </View>
                  {tip.formedTraits.semImages.length === 0 ? (
                    <Text style={styles.mutedSmall}>No SEM images attached.</Text>
                  ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.thumbRow}>
                        {tip.formedTraits.semImages.map((img) => (
                          <View key={img.id} style={styles.thumbWrap}>
                            <Pressable onPress={() => setPreviewImage(img)}>
                              <Image source={{ uri: img.uri }} style={styles.thumb} />
                            </Pressable>
                            {!readOnly && onDeleteImage && (
                              <Pressable
                                onPress={() => onDeleteImage('SEM', img.id)}
                                style={styles.thumbDelete}
                              >
                                <Text style={styles.thumbDeleteText}>✕</Text>
                              </Pressable>
                            )}
                          </View>
                        ))}
                      </View>
                    </ScrollView>
                  )}
                </View>

                {/* AFM Images */}
                <View style={styles.imageSection}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.fieldLabel}>
                      AFM Images ({tip.formedTraits.afmImages.length})
                    </Text>
                    {!readOnly && tip.condition === 'formed' && onAttachImage && (
                      <Pressable
                        onPress={() => handlePickImage('AFM')}
                        style={styles.addImgBtn}
                      >
                        <Text style={styles.addImgBtnText}>+ Add AFM PNG</Text>
                      </Pressable>
                    )}
                  </View>
                  {tip.formedTraits.afmImages.length === 0 ? (
                    <Text style={styles.mutedSmall}>No AFM images attached.</Text>
                  ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={styles.thumbRow}>
                        {tip.formedTraits.afmImages.map((img) => (
                          <View key={img.id} style={styles.thumbWrap}>
                            <Pressable onPress={() => setPreviewImage(img)}>
                              <Image source={{ uri: img.uri }} style={styles.thumb} />
                            </Pressable>
                            {!readOnly && onDeleteImage && (
                              <Pressable
                                onPress={() => onDeleteImage('AFM', img.id)}
                                style={styles.thumbDelete}
                              >
                                <Text style={styles.thumbDeleteText}>✕</Text>
                              </Pressable>
                            )}
                          </View>
                        ))}
                      </View>
                    </ScrollView>
                  )}
                </View>
              </View>
            )}

            {/* Add Comment */}
            {onAddComment && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  {tip.condition === 'broken' ? 'Add Follow-Up Note' : 'Add Comment'}
                </Text>
                <View style={styles.commentRow}>
                  <TextInput
                    value={newComment}
                    onChangeText={setNewComment}
                    placeholder="Log observation, resonance freq, imaging note..."
                    placeholderTextColor={THEME.textMuted}
                    style={[styles.input, { flex: 1 }]}
                  />
                  <Pressable
                    disabled={!newComment.trim()}
                    onPress={() => {
                      if (!newComment.trim()) return;
                      onAddComment(newComment.trim());
                      setNewComment('');
                    }}
                    style={[
                      styles.addNoteBtn,
                      !newComment.trim() && { opacity: 0.4 },
                    ]}
                  >
                    <Text style={styles.addNoteBtnText}>Add</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* History Log */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                History ({tip.history.length})
              </Text>
              {tip.history.map((entry) => (
                <View key={entry.id} style={styles.historyItem}>
                  <View style={styles.historyDot} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyTime}>
                      {formatTimestamp(entry.timestamp)}
                    </Text>
                    <Text style={styles.historySummary}>{entry.summary}</Text>
                    {entry.comment ? (
                      <Text style={styles.historyComment}>“{entry.comment}”</Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>

            {/* Archive Actions (Restore / Delete) */}
            {tip.condition === 'broken' && (onRestoreToBox || onDeleteArchived) && (
              <View style={styles.dangerRow}>
                {onRestoreToBox && (
                  <Pressable
                    disabled={!canRestoreToBox}
                    onPress={() => {
                      if (!canRestoreToBox) return;
                      onRestoreToBox();
                      onClose();
                    }}
                    style={[
                      styles.restoreBtn,
                      !canRestoreToBox && { opacity: 0.45 },
                    ]}
                  >
                    <Text style={styles.restoreBtnText}>
                      {canRestoreToBox
                        ? `Restore to Slot ${tip.slotId}`
                        : `Slot ${tip.slotId} Occupied (Cannot Restore)`}
                    </Text>
                  </Pressable>
                )}
                {onDeleteArchived && (
                  <Pressable
                    onPress={handleDeleteArchived}
                    style={styles.brokenBtn}
                  >
                    <Text style={styles.brokenBtnText}>
                      Delete from Archive
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {/* Danger Actions */}
            {!readOnly && tip.condition !== 'broken' && (
              <View style={styles.dangerRow}>
                {onMarkBroken && (
                  <Pressable
                    onPress={() => setBrokenModalOpen(true)}
                    style={styles.brokenBtn}
                  >
                    <Text style={styles.brokenBtnText}>Mark as Broken → Archive</Text>
                  </Pressable>
                )}
                {onRemoveFromSlot && (
                  <Pressable onPress={handleClearSlot} style={styles.clearSlotBtn}>
                    <Text style={styles.clearSlotBtnText}>Clear Slot (No Archive)</Text>
                  </Pressable>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {/* Broken Reason Prompt */}
      {onMarkBroken && (
        <BrokenPromptModal
          visible={brokenModalOpen}
          slotLabel={tip.slotId}
          tipType={tip.type}
          onClose={() => setBrokenModalOpen(false)}
          onConfirm={(params) => {
            setBrokenModalOpen(false);
            onMarkBroken(params);
            onClose();
          }}
        />
      )}

      {/* Fullscreen Image Lightbox */}
      <Modal
        visible={previewImage !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <Pressable
          style={styles.lightboxBackdrop}
          onPress={() => setPreviewImage(null)}
        >
          {previewImage && (
            <View style={styles.lightboxCard}>
              <Text style={styles.lightboxTitle}>
                {previewImage.kind} Image • {formatTimestamp(previewImage.addedAt)}
              </Text>
              <Image
                source={{ uri: previewImage.uri }}
                style={styles.lightboxImage}
                resizeMode="contain"
              />
              <Text style={styles.lightboxHint}>Tap anywhere to close</Text>
            </View>
          )}
        </Pressable>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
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
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    backgroundColor: '#0E131A',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#07090C',
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: THEME.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  inUseBadge: {
    backgroundColor: THEME.inUseAccent,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  inUseBadgeText: {
    color: '#090C10',
    fontSize: 10,
    fontWeight: '900',
  },
  conditionBadge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  conditionBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: THEME.textSecondary,
    fontSize: 16,
    fontWeight: '700',
  },
  scrollBody: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: '#0E131A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 14,
  },
  inUseCard: {
    borderColor: THEME.inUseAccent,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
  },
  brokenCard: {
    borderColor: '#991B1B',
    backgroundColor: 'rgba(239, 68, 68, 0.09)',
  },
  brokenTitle: {
    color: '#FCA5A5',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 8,
  },
  editCommentBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(252, 165, 165, 0.35)',
  },
  editCommentBtnText: {
    color: '#FECACA',
    fontSize: 11,
    fontWeight: '700',
  },
  restoreBtn: {
    backgroundColor: '#1E3A5F',
    borderWidth: 1,
    borderColor: '#3B82F6',
    paddingVertical: 12,
    borderRadius: 11,
    alignItems: 'center',
  },
  restoreBtnText: {
    color: '#BFDBFE',
    fontSize: 14,
    fontWeight: '800',
  },
  brokenValue: {
    color: '#FECACA',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  cardTitle: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  cardSubtext: {
    color: THEME.textSecondary,
    fontSize: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaRow: {
    marginTop: 6,
  },
  metaLabel: {
    color: THEME.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaValue: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  formTriggerBtn: {
    backgroundColor: 'rgba(134, 239, 172, 0.14)',
    borderWidth: 1,
    borderColor: '#4ADE80',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  formTriggerBtnText: {
    color: '#86EFAC',
    fontSize: 14,
    fontWeight: '700',
  },
  formPanel: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#131B24',
    borderWidth: 1,
    borderColor: '#2E4A39',
  },
  formPanelTitle: {
    color: '#86EFAC',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  fieldLabel: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 6,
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
    backgroundColor: '#090C10',
    alignItems: 'center',
  },
  qBtnActive: {
    borderColor: '#86EFAC',
    backgroundColor: 'rgba(134, 239, 172, 0.22)',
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
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 9,
    color: THEME.textPrimary,
    fontSize: 14,
  },
  inlineActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  secondaryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: THEME.surfaceElevated,
  },
  secondaryBtnText: {
    color: THEME.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  primaryGreenBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#16A34A',
  },
  primaryGreenBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  dateEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  saveDateBtn: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 9,
  },
  saveDateBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  imageSection: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  addImgBtn: {
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  addImgBtnText: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '700',
  },
  mutedSmall: {
    color: THEME.textMuted,
    fontSize: 12,
  },
  thumbRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 4,
  },
  thumbWrap: {
    position: 'relative',
  },
  thumb: {
    width: 82,
    height: 82,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: '#000',
  },
  thumbDelete: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbDeleteText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '800',
  },
  commentRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  addNoteBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
  },
  addNoteBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  historyItem: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#18212D',
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#64748B',
    marginTop: 5,
  },
  historyTime: {
    color: THEME.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  historySummary: {
    color: THEME.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 1,
  },
  historyComment: {
    color: '#93C5FD',
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 3,
  },
  dangerRow: {
    gap: 8,
    marginTop: 4,
  },
  brokenBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 13,
    borderRadius: 11,
    alignItems: 'center',
  },
  brokenBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  clearSlotBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  clearSlotBtnText: {
    color: THEME.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  lightboxCard: {
    width: '100%',
    maxWidth: 680,
    alignItems: 'center',
  },
  lightboxTitle: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  lightboxImage: {
    width: '100%',
    height: 420,
    borderRadius: 10,
  },
  lightboxHint: {
    color: THEME.textMuted,
    fontSize: 12,
    marginTop: 12,
  },
});
