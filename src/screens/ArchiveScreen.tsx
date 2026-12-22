import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { CantileverTip } from '../types/cantilever';
import { THEME } from '../constants/cantilever';
import { useBox } from '../state/BoxContext';
import { CantileverIcon } from '../components/CantileverIcon';
import { TipDetailModal } from '../components/TipDetailModal';

export function ArchiveScreen() {
  const {
    state,
    updateArchiveComment,
    addArchiveNote,
    deleteArchivedTip,
    restoreArchivedTipToBox,
  } = useBox();
  const { width } = useWindowDimensions();
  const [selectedTipId, setSelectedTipId] = useState<string | null>(null);

  const selectedTip: CantileverTip | null = selectedTipId
    ? state.archive.find((t) => t.id === selectedTipId) ?? null
    : null;
  const canRestoreSelected =
    selectedTip !== null && state.slots[selectedTip.slotId] === null;

  // Responsive multi-column grid: 4 cols on phone, up to 8 on tablet/desktop
  const containerWidth = Math.min(width - 24, 720);
  const numColumns = width >= 640 ? 6 : 4;
  const gap = 8;
  const itemWidth = Math.floor((containerWidth - gap * (numColumns - 1)) / numColumns);

  const formatShortDate = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <View style={[styles.headerRow, { width: containerWidth }]}>
        <View>
          <Text style={styles.heading}>Broken Tip Archive</Text>
          <Text style={styles.subheading}>
            {state.archive.length === 0
              ? 'No broken cantilevers archived yet.'
              : `${state.archive.length} archived tip${state.archive.length === 1 ? '' : 's'} — tap any tip to inspect history & breakage reason`}
          </Text>
        </View>
      </View>

      {state.archive.length === 0 ? (
        <View style={[styles.emptyBox, { width: containerWidth }]}>
          <CantileverIcon type="AC10" condition="broken" width={36} height={54} />
          <Text style={styles.emptyTitle}>Archive is Empty</Text>
          <Text style={styles.emptyText}>
            When a cantilever is marked Broken in the 4×6 tip box, it will automatically be transferred here with its full history, images, and breakage reason.
          </Text>
        </View>
      ) : (
        <FlatList
          key={numColumns}
          data={state.archive}
          keyExtractor={(item) => item.id}
          numColumns={numColumns}
          contentContainerStyle={[
            styles.gridContent,
            { width: containerWidth, alignSelf: 'center' },
          ]}
          columnWrapperStyle={{ gap }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setSelectedTipId(item.id)}
              style={({ pressed }) => [
                styles.archiveCell,
                { width: itemWidth },
                pressed && { opacity: 0.75 },
              ]}
            >
              <View style={styles.cellTopRow}>
                <Text style={styles.slotBadge}>{item.slotId}</Text>
                <Text style={styles.dateBadge}>
                  {formatShortDate(item.brokenTraits?.brokenAt)}
                </Text>
              </View>

              <CantileverIcon
                type={item.type}
                condition="broken"
                width={26}
                height={38}
              />

              <Text style={styles.typeText}>{item.type}</Text>
              <Text style={styles.reasonPreview} numberOfLines={1}>
                {item.brokenTraits?.reason ?? 'Broken'}
              </Text>
            </Pressable>
          )}
        />
      )}

      <TipDetailModal
        tip={selectedTip}
        visible={selectedTip !== null}
        readOnly
        onClose={() => setSelectedTipId(null)}
        onUpdateBrokenComment={(comment) => {
          if (selectedTip) updateArchiveComment(selectedTip.id, comment);
        }}
        onAddComment={(comment) => {
          if (selectedTip) addArchiveNote(selectedTip.id, comment);
        }}
        canRestoreToBox={canRestoreSelected}
        onRestoreToBox={() => {
          if (selectedTip) restoreArchivedTipToBox(selectedTip.id);
        }}
        onDeleteArchived={() => {
          if (selectedTip) deleteArchivedTip(selectedTip.id);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 12,
  },
  headerRow: {
    marginBottom: 12,
  },
  heading: {
    color: THEME.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  subheading: {
    color: THEME.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
  emptyBox: {
    marginTop: 24,
    padding: 28,
    borderRadius: 16,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    color: THEME.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  emptyText: {
    color: THEME.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  gridContent: {
    gap: 8,
    paddingBottom: 36,
  },
  archiveCell: {
    backgroundColor: '#0A0D10',
    borderWidth: 1.25,
    borderColor: '#7F1D1D',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 3,
  },
  cellTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  slotBadge: {
    color: '#FCA5A5',
    fontSize: 10,
    fontWeight: '800',
  },
  dateBadge: {
    color: THEME.textMuted,
    fontSize: 9,
    fontWeight: '600',
  },
  typeText: {
    color: THEME.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  reasonPreview: {
    color: THEME.textSecondary,
    fontSize: 9,
    textAlign: 'center',
  },
});
