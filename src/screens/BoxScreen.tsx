import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SlotId } from '../types/cantilever';
import { ALL_SLOT_IDS, CONDITION_COLORS, THEME } from '../constants/cantilever';
import { useBox } from '../state/BoxContext';
import { OlympusBoxGrid } from '../components/OlympusBoxGrid';
import { AddTipModal } from '../components/AddTipModal';
import { BatchActionModal } from '../components/BatchActionModal';
import { TipDetailModal } from '../components/TipDetailModal';

export function BoxScreen() {
  const {
    state,
    addEmptyTip,
    batchAddEmptyTips,
    batchSetOsmiumCoated,
    batchMarkFormed,
    updateOsmium,
    formTip,
    editFormedTip,
    attachImage,
    deleteImage,
    toggleInUse,
    addComment,
    breakAndArchiveTip,
    removeTipFromSlot,
  } = useBox();

  const [batchMode, setBatchMode] = useState(false);
  const [selectedSlots, setSelectedSlots] = useState<Set<SlotId>>(new Set());
  const [activeSlotForAdd, setActiveSlotForAdd] = useState<SlotId | null>(null);
  const [activeSlotForDetail, setActiveSlotForDetail] = useState<SlotId | null>(null);
  const [batchModalOpen, setBatchModalOpen] = useState(false);

  const stats = useMemo(() => {
    let emptyTips = 0;
    let formedTips = 0;
    let inUseCount = 0;
    const inUseSlotIds: SlotId[] = [];
    for (const id of ALL_SLOT_IDS) {
      const t = state.slots[id];
      if (!t) continue;
      if (t.condition === 'empty') emptyTips++;
      if (t.condition === 'formed') formedTips++;
      if (t.inUse) {
        inUseCount++;
        inUseSlotIds.push(id);
      }
    }
    return {
      total: emptyTips + formedTips,
      emptyTips,
      formedTips,
      inUseCount,
      inUseSlotIds,
    };
  }, [state.slots]);

  const toggleSlotSelection = (slotId: SlotId) => {
    setSelectedSlots((prev) => {
      const next = new Set(prev);
      if (next.has(slotId)) {
        next.delete(slotId);
      } else {
        next.add(slotId);
      }
      return next;
    });
  };

  const handlePressSlot = (slotId: SlotId) => {
    if (batchMode) {
      toggleSlotSelection(slotId);
      return;
    }
    const existing = state.slots[slotId];
    if (!existing) {
      setActiveSlotForAdd(slotId);
    } else {
      setActiveSlotForDetail(slotId);
    }
  };

  const handleLongPressSlot = (slotId: SlotId) => {
    if (!batchMode) {
      setBatchMode(true);
      setSelectedSlots(new Set([slotId]));
    }
  };

  const exitBatchMode = () => {
    setBatchMode(false);
    setSelectedSlots(new Set());
  };

  const selectAllBlankSlots = () => {
    const blank = ALL_SLOT_IDS.filter((id) => state.slots[id] === null);
    setSelectedSlots(new Set(blank));
  };

  const selectAllEmptyTips = () => {
    const emptyTips = ALL_SLOT_IDS.filter((id) => state.slots[id]?.condition === 'empty');
    setSelectedSlots(new Set(emptyTips));
  };

  const detailTip = activeSlotForDetail ? state.slots[activeSlotForDetail] : null;
  const selectedSlotArray = Array.from(selectedSlots);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Action & Legend Bar */}
      <View style={styles.toolbar}>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: CONDITION_COLORS.empty.fill }]} />
            <Text style={styles.legendText}>No EBD ({stats.emptyTips})</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: CONDITION_COLORS.formed.fill }]} />
            <Text style={styles.legendText}>Formed ({stats.formedTips})</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: THEME.inUseAccent }]} />
            <Text style={styles.legendText}>In-Use ({stats.inUseCount})</Text>
          </View>
        </View>

        <Pressable
          onPress={() => (batchMode ? exitBatchMode() : setBatchMode(true))}
          style={[styles.batchToggleBtn, batchMode && styles.batchToggleBtnActive]}
        >
          <Text
            style={[
              styles.batchToggleText,
              batchMode && styles.batchToggleTextActive,
            ]}
          >
            {batchMode ? 'Done Batch' : 'Batch Select'}
          </Text>
        </Pressable>
      </View>

      {/* Batch Selection Controls */}
      {batchMode && (
        <View style={styles.batchBar}>
          <View style={styles.batchQuickRow}>
            <Pressable onPress={selectAllBlankSlots} style={styles.quickBtn}>
              <Text style={styles.quickBtnText}>All Blank</Text>
            </Pressable>
            <Pressable onPress={selectAllEmptyTips} style={styles.quickBtn}>
              <Text style={styles.quickBtnText}>All No-EBD</Text>
            </Pressable>
            <Pressable
              onPress={() => setSelectedSlots(new Set())}
              style={styles.quickBtn}
            >
              <Text style={styles.quickBtnText}>Clear</Text>
            </Pressable>
          </View>

          <Pressable
            disabled={selectedSlotArray.length === 0}
            onPress={() => setBatchModalOpen(true)}
            style={[
              styles.batchApplyBtn,
              selectedSlotArray.length === 0 && { opacity: 0.45 },
            ]}
          >
            <Text style={styles.batchApplyBtnText}>
              Edit Selected ({selectedSlotArray.length})
            </Text>
          </Pressable>
        </View>
      )}

      {/* Overhead 4x6 Olympus Tip Box */}
      <OlympusBoxGrid
        slots={state.slots}
        batchMode={batchMode}
        selectedSlots={selectedSlots}
        onPressSlot={handlePressSlot}
        onLongPressSlot={handleLongPressSlot}
      />

      {/* Quick In-Use Banner */}
      {stats.inUseSlotIds.length > 0 && (
        <View style={styles.inUseBanner}>
          <Text style={styles.inUseBannerTitle}>Currently In-Use on HS-AFM</Text>
          <View style={styles.inUseChips}>
            {stats.inUseSlotIds.map((slotId) => {
              const tip = state.slots[slotId];
              if (!tip) return null;
              return (
                <Pressable
                  key={slotId}
                  onPress={() => setActiveSlotForDetail(slotId)}
                  style={styles.inUseChip}
                >
                  <Text style={styles.inUseChipText}>
                    Slot {slotId} • {tip.type}
                    {tip.formedTraits ? ` (Q${tip.formedTraits.qualityFactor})` : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Subtle Usage Hint */}
      <Text style={styles.hintText}>
        {batchMode
          ? 'Tap slots to select a batch, then tap Edit Selected.'
          : 'Tap any empty square to add a tip, tap a cantilever to inspect/update, or long-press for batch select.'}
      </Text>

      {/* Single Add Empty Tip Modal */}
      <AddTipModal
        visible={activeSlotForAdd !== null}
        slotIds={activeSlotForAdd ? [activeSlotForAdd] : []}
        onClose={() => setActiveSlotForAdd(null)}
        onConfirm={(params) => {
          if (!activeSlotForAdd) return;
          addEmptyTip({
            slotId: activeSlotForAdd,
            ...params,
          });
          setActiveSlotForAdd(null);
        }}
      />

      {/* Batch Action Modal */}
      <BatchActionModal
        visible={batchModalOpen}
        selectedSlots={selectedSlotArray}
        slots={state.slots}
        onClose={() => setBatchModalOpen(false)}
        onBatchAddEmpty={(params) => {
          batchAddEmptyTips(params);
          exitBatchMode();
        }}
        onBatchOsmium={(slotIds, coated, comment) => {
          batchSetOsmiumCoated(slotIds, coated, comment);
          exitBatchMode();
        }}
        onBatchForm={(params) => {
          batchMarkFormed(params);
          exitBatchMode();
        }}
      />

      {/* Active Tip Detail Modal */}
      <TipDetailModal
        tip={detailTip}
        visible={detailTip !== null}
        onClose={() => setActiveSlotForDetail(null)}
        onToggleInUse={(inUse) => {
          if (activeSlotForDetail) toggleInUse(activeSlotForDetail, inUse);
        }}
        onToggleOsmium={(coated) => {
          if (activeSlotForDetail) updateOsmium(activeSlotForDetail, coated);
        }}
        onMarkFormed={(params) => {
          if (activeSlotForDetail) formTip(activeSlotForDetail, params);
        }}
        onUpdateFormed={(params) => {
          if (activeSlotForDetail) editFormedTip(activeSlotForDetail, params);
        }}
        onAttachImage={(kind, uri, fileName) => {
          if (activeSlotForDetail) attachImage(activeSlotForDetail, kind, uri, fileName);
        }}
        onDeleteImage={(kind, imageId) => {
          if (activeSlotForDetail) deleteImage(activeSlotForDetail, kind, imageId);
        }}
        onAddComment={(comment) => {
          if (activeSlotForDetail) addComment(activeSlotForDetail, comment);
        }}
        onMarkBroken={(params) => {
          if (activeSlotForDetail) {
            breakAndArchiveTip(activeSlotForDetail, params);
            setActiveSlotForDetail(null);
          }
        }}
        onRemoveFromSlot={() => {
          if (activeSlotForDetail) {
            removeTipFromSlot(activeSlotForDetail);
            setActiveSlotForDetail(null);
          }
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    paddingBottom: 36,
    gap: 12,
  },
  toolbar: {
    width: '100%',
    maxWidth: 620,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  batchToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  batchToggleBtnActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
    borderColor: THEME.selectAccent,
  },
  batchToggleText: {
    color: THEME.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  batchToggleTextActive: {
    color: THEME.selectAccent,
  },
  batchBar: {
    width: '100%',
    maxWidth: 620,
    backgroundColor: THEME.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.selectAccent,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  batchQuickRow: {
    flexDirection: 'row',
    gap: 6,
  },
  quickBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    backgroundColor: '#0B0F14',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  quickBtnText: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  batchApplyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#0284C7',
  },
  batchApplyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  inUseBanner: {
    width: '100%',
    maxWidth: 620,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    borderRadius: 12,
    padding: 12,
  },
  inUseBannerTitle: {
    color: '#FBBF24',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  inUseChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  inUseChip: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderWidth: 1,
    borderColor: THEME.inUseAccent,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  inUseChipText: {
    color: '#FEF3C7',
    fontSize: 12,
    fontWeight: '700',
  },
  hintText: {
    color: THEME.textMuted,
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 520,
    lineHeight: 17,
    marginTop: 2,
  },
});
