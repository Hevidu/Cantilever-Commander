import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { CantileverTip, SlotId } from '../types/cantilever';
import { COLS, ROWS, THEME } from '../constants/cantilever';
import { CantileverIcon } from './CantileverIcon';

interface OlympusBoxGridProps {
  slots: Record<SlotId, CantileverTip | null>;
  batchMode: boolean;
  selectedSlots: Set<SlotId>;
  onPressSlot: (slotId: SlotId) => void;
  onLongPressSlot?: (slotId: SlotId) => void;
}

export function OlympusBoxGrid({
  slots,
  batchMode,
  selectedSlots,
  onPressSlot,
  onLongPressSlot,
}: OlympusBoxGridProps) {
  const { width: windowWidth } = useWindowDimensions();

  // Compute responsive tray width that fits phones cleanly and scales up nicely on tablets/web
  const maxTrayWidth = Math.min(windowWidth - 24, 620);
  const railWidth = 10;
  const rowLabelWidth = 22;
  const innerHorizontalPadding = 16;
  const gridWidth = Math.max(240, maxTrayWidth - railWidth * 2 - rowLabelWidth - innerHorizontalPadding);
  const cellWidth = Math.floor(gridWidth / COLS.length);
  const cellHeight = Math.round(cellWidth * 1.18);
  const iconWidth = Math.max(20, Math.round(cellWidth * 0.48));
  const iconHeight = Math.round(iconWidth * 1.45);

  return (
    <View style={[styles.trayOuter, { width: maxTrayWidth }]}>
      {/* Left raised plastic rail (Olympus box housing) */}
      <View style={[styles.sideRail, styles.leftRail, { width: railWidth }]} />

      {/* Center matte gel tray */}
      <View style={styles.trayCenter}>
        {/* Column headers A–F */}
        <View style={styles.colHeaderRow}>
          <View style={{ width: rowLabelWidth }} />
          {COLS.map((col) => (
            <View key={col} style={[styles.colHeaderCell, { width: cellWidth }]}>
              <Text style={styles.axisLabel}>{col}</Text>
            </View>
          ))}
        </View>

        {/* 4x6 Grid body */}
        <View style={styles.gridRowsWrap}>
          {ROWS.map((row, rowIdx) => (
            <View key={row} style={styles.gridRow}>
              {/* Row label 1–4 */}
              <View style={[styles.rowHeaderCell, { width: rowLabelWidth, height: cellHeight }]}>
                <Text style={styles.axisLabel}>{row}</Text>
              </View>

              {/* 6 cells */}
              <View
                style={[
                  styles.cellsRow,
                  rowIdx === 0 && styles.firstRowBorder,
                ]}
              >
                {COLS.map((col, colIdx) => {
                  const slotId = `${row}${col}` as SlotId;
                  const tip = slots[slotId];
                  const isSelected = selectedSlots.has(slotId);
                  const isInUse = Boolean(tip?.inUse);

                  return (
                    <Pressable
                      key={slotId}
                      testID={`slot-${slotId}`}
                      accessibilityLabel={`Slot ${slotId}${tip ? `, ${tip.type}, ${tip.condition}` : ', empty'}`}
                      onPress={() => onPressSlot(slotId)}
                      onLongPress={() => onLongPressSlot?.(slotId)}
                      style={({ pressed }) => [
                        styles.cell,
                        { width: cellWidth, height: cellHeight },
                        colIdx === 0 && styles.firstColBorder,
                        isInUse && styles.inUseCell,
                        isSelected && styles.selectedCell,
                        pressed && styles.pressedCell,
                      ]}
                    >
                      {tip ? (
                        <View style={styles.tipContent}>
                          {/* Top micro-badges */}
                          <View style={styles.topBadgeRow}>
                            {isInUse ? (
                              <View style={styles.inUsePill}>
                                <Text style={styles.inUsePillText}>USE</Text>
                              </View>
                            ) : tip.condition === 'empty' && tip.emptyTraits.osmiumCoated ? (
                              <View style={styles.osPill}>
                                <Text style={styles.osPillText}>Os</Text>
                              </View>
                            ) : tip.condition === 'formed' && tip.formedTraits ? (
                              <View style={styles.qualityPill}>
                                <Text style={styles.qualityPillText}>
                                  Q{tip.formedTraits.qualityFactor}
                                </Text>
                              </View>
                            ) : null}
                          </View>

                          {/* Cantilever outline shaded by condition */}
                          <CantileverIcon
                            type={tip.type}
                            condition={tip.condition}
                            width={iconWidth}
                            height={iconHeight}
                            osmiumCoated={tip.emptyTraits.osmiumCoated}
                            inUse={isInUse}
                          />

                          {/* Type label */}
                          <Text style={styles.typeLabel} numberOfLines={1}>
                            {tip.type}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.emptySlotInner}>
                          {batchMode && (
                            <Text style={styles.emptySlotCoord}>{slotId}</Text>
                          )}
                        </View>
                      )}

                      {/* Batch selection indicator */}
                      {batchMode && isSelected && (
                        <View style={styles.selectCheck}>
                          <Text style={styles.selectCheckText}>✓</Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>

        {/* Bottom tray embossing */}
        <View style={styles.trayFooter}>
          <Text style={styles.trayEngraving}>OLYMPUS  4 × 6  TIP BOX</Text>
        </View>
      </View>

      {/* Right raised plastic rail */}
      <View style={[styles.sideRail, styles.rightRail, { width: railWidth }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  trayOuter: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: THEME.trayFrame,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2E3642',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
  },
  sideRail: {
    backgroundColor: THEME.trayRail,
    borderColor: '#36404E',
  },
  leftRail: {
    borderRightWidth: 1,
  },
  rightRail: {
    borderLeftWidth: 1,
  },
  trayCenter: {
    flex: 1,
    backgroundColor: THEME.traySurface,
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  colHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  colHeaderCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  axisLabel: {
    color: THEME.gridLine,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
  },
  gridRowsWrap: {
    alignItems: 'flex-start',
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowHeaderCell: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 4,
  },
  cellsRow: {
    flexDirection: 'row',
  },
  firstRowBorder: {
    borderTopWidth: 1.5,
    borderTopColor: THEME.gridLine,
  },
  firstColBorder: {
    borderLeftWidth: 1.5,
    borderLeftColor: THEME.gridLine,
  },
  cell: {
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: THEME.gridLine,
    backgroundColor: '#06080A',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  inUseCell: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
  },
  selectedCell: {
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
  },
  pressedCell: {
    opacity: 0.72,
  },
  tipContent: {
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    height: '100%',
    paddingVertical: 3,
  },
  topBadgeRow: {
    height: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inUsePill: {
    backgroundColor: THEME.inUseAccent,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
  },
  inUsePillText: {
    color: '#090C10',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  osPill: {
    backgroundColor: 'rgba(226, 232, 240, 0.2)',
    borderWidth: 0.75,
    borderColor: '#CBD5E1',
    paddingHorizontal: 4,
    borderRadius: 3,
  },
  osPillText: {
    color: '#F1F5F9',
    fontSize: 8,
    fontWeight: '700',
  },
  qualityPill: {
    backgroundColor: 'rgba(134, 239, 172, 0.18)',
    paddingHorizontal: 4,
    borderRadius: 3,
  },
  qualityPillText: {
    color: '#86EFAC',
    fontSize: 8,
    fontWeight: '700',
  },
  typeLabel: {
    color: '#CBD5E1',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  emptySlotInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlotCoord: {
    color: '#334155',
    fontSize: 10,
    fontWeight: '600',
  },
  selectCheck: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: THEME.selectAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectCheckText: {
    color: '#090C10',
    fontSize: 10,
    fontWeight: '900',
  },
  trayFooter: {
    marginTop: 10,
    paddingTop: 4,
  },
  trayEngraving: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2.2,
  },
});
