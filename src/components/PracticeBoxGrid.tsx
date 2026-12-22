import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path, Polygon } from 'react-native-svg';
import { PracticeStation, TransferDirection } from '../types/practice';
import { COLS, ROWS, THEME } from '../constants/cantilever';

type SlotVisualMode = 'solid' | 'hollow' | 'mistake' | 'active';

interface PracticeBoxGridProps {
  station: PracticeStation;
  direction: TransferDirection;
  tipsDoneInPass: number; // 0..24
  mistakeSlotsInPass: Set<number>; // 1..25
  onPressSlot: (slotNumber: number) => void;
}

function PracticeChipSvg({
  mode,
  width,
  height,
}: {
  mode: SlotVisualMode;
  width: number;
  height: number;
}) {
  if (mode === 'hollow') {
    return (
      <Svg width={width} height={height} viewBox="0 0 24 34">
        <Polygon
          points="12,3 20,9 20,31 4,31 4,9"
          fill="none"
          stroke="#475569"
          strokeWidth={1.6}
          strokeDasharray="3,2"
        />
      </Svg>
    );
  }
  if (mode === 'mistake') {
    return (
      <Svg width={width} height={height} viewBox="0 0 24 34">
        <Polygon
          points="12,3 20,9 20,31 4,31 4,9"
          fill="#EF4444"
          fillOpacity={0.85}
          stroke="#FECACA"
          strokeWidth={1.6}
        />
        <Path
          d="M8 14 L16 24 M16 14 L8 24"
          stroke="#7F1D1D"
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
    );
  }
  if (mode === 'active') {
    return (
      <Svg width={width} height={height} viewBox="0 0 24 34">
        <Polygon
          points="12,3 20,9 20,31 4,31 4,9"
          fill="#A855F7"
          fillOpacity={0.88}
          stroke="#E9D5FF"
          strokeWidth={1.6}
        />
      </Svg>
    );
  }
  return (
    <Svg width={width} height={height} viewBox="0 0 24 34">
      <Polygon
        points="12,3 20,9 20,31 4,31 4,9"
        fill="#3B82F6"
        fillOpacity={0.85}
        stroke="#BFDBFE"
        strokeWidth={1.5}
      />
    </Svg>
  );
}

/**
 * 25-Slot Olympus Practice Box:
 * Rows 1-3 have 6 slots (A-F), Row 4 has 7 slots (4A-4F + slot #25 directly to the right of 4F).
 */
export function PracticeBoxGrid({
  station,
  direction,
  tipsDoneInPass,
  mistakeSlotsInPass,
  onPressSlot,
}: PracticeBoxGridProps) {
  const { width: windowWidth } = useWindowDimensions();

  const maxTrayWidth = Math.min(windowWidth - 24, 620);
  const railWidth = 8;
  const rowLabelWidth = 20;
  const innerPad = 14;
  // 7 column widths so row 4's #25 slot aligns cleanly to the right of 4F
  const availableGridWidth = Math.max(
    245,
    maxTrayWidth - railWidth * 2 - rowLabelWidth - innerPad
  );
  const cellWidth = Math.floor(availableGridWidth / 7);
  const cellHeight = Math.round(cellWidth * 1.08);
  const iconW = Math.max(15, Math.round(cellWidth * 0.44));
  const iconH = Math.round(iconW * 1.42);

  const getSlotMode = (slotNum: number): SlotVisualMode => {
    if (mistakeSlotsInPass.has(slotNum)) return 'mistake';
    if (station === 'cantilever_holder') {
      if (slotNum === tipsDoneInPass + 1) return 'active';
      return slotNum <= tipsDoneInPass ? 'hollow' : 'solid';
    }
    if (direction === 'box_to_target') {
      // Moving out of box: slots <= tipsDoneInPass have left the box (hollow)
      return slotNum <= tipsDoneInPass ? 'hollow' : 'solid';
    }
    // Returning to box: slots <= tipsDoneInPass have returned (solid), rest still on stage (hollow)
    return slotNum <= tipsDoneInPass ? 'solid' : 'hollow';
  };

  const renderSlotCell = (
    slotNum: number,
    isFirstCol: boolean,
    isFirstRow: boolean,
    isSlot25 = false
  ) => {
    const mode = getSlotMode(slotNum);
    return (
      <Pressable
        key={slotNum}
        testID={`practice-slot-${slotNum}`}
        onPress={() => onPressSlot(slotNum)}
        style={({ pressed }) => [
          styles.cell,
          { width: cellWidth, height: cellHeight },
          isFirstCol && styles.firstColBorder,
          isFirstRow && styles.firstRowBorder,
          isSlot25 && styles.slot25Border,
          mode === 'mistake' && styles.mistakeCell,
          mode === 'active' && styles.activeCell,
          pressed && { opacity: 0.7 },
        ]}
      >
        <PracticeChipSvg mode={mode} width={iconW} height={iconH} />
        <Text
          style={[
            styles.slotIndexText,
            isSlot25 && styles.slot25IndexText,
          ]}
        >
          {slotNum}
        </Text>
      </Pressable>
    );
  };

  const footerText =
    station === 'cantilever_holder'
      ? 'TAP ANY TIP (1–25) IF A MOUNT/UNMOUNT MISTAKE OCCURS'
      : direction === 'target_to_box'
      ? 'SOLID = IN BOX  •  DASHED = ON STAGE  •  TAP SLOT FOR MISTAKE'
      : 'SOLID = IN BOX  •  DASHED = TRANSFERRED  •  TAP SLOT FOR MISTAKE';

  return (
    <View style={[styles.trayOuter, { width: maxTrayWidth }]}>
      <View style={[styles.sideRail, styles.leftRail, { width: railWidth }]} />

      <View style={styles.trayCenter}>
        {/* Column headers A-F + extra +1 column for slot #25 */}
        <View style={styles.colHeaderRow}>
          <View style={{ width: rowLabelWidth }} />
          {COLS.map((col) => (
            <View key={col} style={[styles.colHeaderCell, { width: cellWidth }]}>
              <Text style={styles.axisLabel}>{col}</Text>
            </View>
          ))}
          <View style={[styles.colHeaderCell, { width: cellWidth }]}>
            <Text style={[styles.axisLabel, { color: '#38BDF8' }]}>+1</Text>
          </View>
        </View>

        {/* 4 rows (Rows 1-3: 6 slots + spacer; Row 4: 6 slots + slot #25 right of 4F) */}
        <View>
          {ROWS.map((row, rowIdx) => (
            <View key={row} style={styles.gridRow}>
              <View
                style={[
                  styles.rowHeaderCell,
                  { width: rowLabelWidth, height: cellHeight },
                ]}
              >
                <Text style={styles.axisLabel}>{row}</Text>
              </View>

              <View style={styles.cellsRow}>
                {COLS.map((col, colIdx) => {
                  const slotNum = rowIdx * 6 + colIdx + 1; // 1..24
                  return renderSlotCell(slotNum, colIdx === 0, rowIdx === 0, false);
                })}

                {/* 25th slot directly to the right of 4F (rowIdx === 3) */}
                {rowIdx === 3 ? (
                  renderSlotCell(25, false, false, true)
                ) : (
                  <View style={{ width: cellWidth, height: cellHeight }} />
                )}
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.trayFooter}>{footerText}</Text>
      </View>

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
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  colHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  colHeaderCell: {
    alignItems: 'center',
  },
  axisLabel: {
    color: THEME.gridLine,
    fontSize: 11,
    fontWeight: '700',
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowHeaderCell: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 3,
  },
  cellsRow: {
    flexDirection: 'row',
  },
  cell: {
    borderRightWidth: 1.4,
    borderBottomWidth: 1.4,
    borderColor: THEME.gridLine,
    backgroundColor: '#06080A',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  firstColBorder: {
    borderLeftWidth: 1.4,
    borderLeftColor: THEME.gridLine,
  },
  firstRowBorder: {
    borderTopWidth: 1.4,
    borderTopColor: THEME.gridLine,
  },
  slot25Border: {
    borderTopWidth: 1.4,
    borderTopColor: THEME.gridLine,
    backgroundColor: '#080C12',
  },
  mistakeCell: {
    backgroundColor: 'rgba(239, 68, 68, 0.22)',
  },
  activeCell: {
    backgroundColor: 'rgba(168, 85, 247, 0.18)',
  },
  slotIndexText: {
    position: 'absolute',
    bottom: 1,
    right: 2,
    color: '#64748B',
    fontSize: 8,
    fontWeight: '700',
  },
  slot25IndexText: {
    color: '#38BDF8',
    fontWeight: '900',
  },
  trayFooter: {
    color: '#64748B',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginTop: 8,
    textAlign: 'center',
  },
});
