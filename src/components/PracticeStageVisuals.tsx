import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { PracticeStation, TransferDirection } from '../types/practice';
import { PRACTICE_TIP_COUNT, STATION_CONFIG } from '../constants/practice';
import { THEME } from '../constants/cantilever';

interface GlassStageSvgProps {
  onStageCount: number; // 0..25
  mistakeSlotOnStage?: number | null;
}

export function GlassStageSvg({ onStageCount, mistakeSlotOnStage }: GlassStageSvgProps) {
  // 25 slots split across 2 strips of double-sided tape: 13 on strip 1, 12 on strip 2
  const strip1Coords = Array.from({ length: 13 }, (_, i) => ({
    idx: i + 1,
    x: 8 + i * 5.2,
    y: 10,
  }));
  const strip2Coords = Array.from({ length: 12 }, (_, i) => ({
    idx: 14 + i,
    x: 10.6 + i * 5.2,
    y: 23,
  }));
  const allCoords = [...strip1Coords, ...strip2Coords];

  return (
    <Svg width={84} height={40} viewBox="0 0 84 40">
      {/* Rectangular glass slide */}
      <Rect
        x="2"
        y="2"
        width="80"
        height="36"
        rx="4"
        fill="#1E293B"
        fillOpacity={0.72}
        stroke="#94A3B8"
        strokeWidth={1.5}
      />
      {/* Glass sheen highlight */}
      <Line
        x1="6"
        y1="5.5"
        x2="24"
        y2="5.5"
        stroke="#E2E8F0"
        strokeOpacity={0.35}
        strokeWidth={1.2}
      />
      {/* Double-sided tape strip 1 */}
      <Rect
        x="6"
        y="8.5"
        width="72"
        height="8"
        rx="1.5"
        fill="#E2E8F0"
        fillOpacity={0.25}
        stroke="#CBD5E1"
        strokeWidth={0.75}
        strokeDasharray="2,1.5"
      />
      {/* Double-sided tape strip 2 */}
      <Rect
        x="6"
        y="21.5"
        width="72"
        height="8"
        rx="1.5"
        fill="#E2E8F0"
        fillOpacity={0.25}
        stroke="#CBD5E1"
        strokeWidth={0.75}
        strokeDasharray="2,1.5"
      />
      {/* Chips currently sitting on the glass stage */}
      {allCoords.slice(0, Math.min(25, Math.max(0, onStageCount))).map((pt) => {
        const isMistake = mistakeSlotOnStage === pt.idx;
        return (
          <Rect
            key={pt.idx}
            x={pt.x}
            y={pt.y}
            width="3.6"
            height="4.8"
            rx="0.6"
            fill={isMistake ? '#EF4444' : '#60A5FA'}
          />
        );
      })}
    </Svg>
  );
}

interface SemStageSvgProps {
  onStageCount: number; // 0..25
  mistakeSlotOnStage?: number | null;
}

/**
 * Circular brass SEM stub with 5 parallel strips of double-sided tape:
 * Row 1: 6 tips, Row 2: 6 tips, Row 3: 6 tips, Row 4: 7 tips, Row 5: empty.
 */
export function SemStageSvg({ onStageCount, mistakeSlotOnStage }: SemStageSvgProps) {
  const rowDefs = [
    { count: 6, y: 13.3, startX: 15.5, step: 6.2 },
    { count: 6, y: 21.3, startX: 13.2, step: 7.1 },
    { count: 6, y: 29.8, startX: 11.8, step: 7.7 },
    { count: 7, y: 38.3, startX: 11.8, step: 6.4 },
    // Row 5 (y ~ 46.3) intentionally holds 0 tips (empty strip)
  ];

  const chips: { idx: number; x: number; y: number }[] = [];
  let counter = 1;
  for (const row of rowDefs) {
    for (let c = 0; c < row.count; c++) {
      chips.push({ idx: counter++, x: row.startX + c * row.step, y: row.y });
    }
  }

  return (
    <Svg width={66} height={66} viewBox="0 0 66 66">
      <Defs>
        <RadialGradient id="brassHeadGrad" cx="35%" cy="30%" r="70%">
          <Stop offset="0%" stopColor="#FDE68A" />
          <Stop offset="55%" stopColor="#CA8A04" />
          <Stop offset="100%" stopColor="#854D0E" />
        </RadialGradient>
      </Defs>
      {/* Circular brass head */}
      <Circle
        cx="33"
        cy="33"
        r="30"
        fill="url(#brassHeadGrad)"
        stroke="#FEF08A"
        strokeWidth={1.6}
      />
      <Circle
        cx="33"
        cy="33"
        r="26.5"
        fill="none"
        stroke="#713F12"
        strokeOpacity={0.45}
        strokeWidth={1}
      />
      {/* 5 rows of double-sided tape */}
      <Rect x="13" y="12" width="40" height="5.6" rx="1" fill="#F8FAFC" fillOpacity={0.72} stroke="#94A3B8" strokeWidth={0.6} />
      <Rect x="9" y="20" width="48" height="5.6" rx="1" fill="#F8FAFC" fillOpacity={0.72} stroke="#94A3B8" strokeWidth={0.6} />
      <Rect x="7.5" y="28.5" width="51" height="5.6" rx="1" fill="#F8FAFC" fillOpacity={0.72} stroke="#94A3B8" strokeWidth={0.6} />
      <Rect x="9" y="37" width="48" height="5.6" rx="1" fill="#F8FAFC" fillOpacity={0.72} stroke="#94A3B8" strokeWidth={0.6} />
      <Rect x="13" y="45.2" width="40" height="5.6" rx="1" fill="#F8FAFC" fillOpacity={0.55} stroke="#94A3B8" strokeWidth={0.6} strokeDasharray="2,1.5" />

      {/* Chips on rows 1..4 (6, 6, 6, 7), row 5 empty */}
      {chips.slice(0, Math.min(25, Math.max(0, onStageCount))).map((pt) => {
        const isMistake = mistakeSlotOnStage === pt.idx;
        return (
          <Rect
            key={pt.idx}
            x={pt.x}
            y={pt.y}
            width="2.9"
            height="3.2"
            rx="0.5"
            fill={isMistake ? '#DC2626' : '#1D4ED8'}
          />
        );
      })}
    </Svg>
  );
}

export function CantileverHolderSvg() {
  return (
    <Svg width={72} height={46} viewBox="0 0 72 46">
      <Rect
        x="6"
        y="9"
        width="60"
        height="28"
        rx="6"
        fill="#1E293B"
        stroke="#94A3B8"
        strokeWidth={1.5}
      />
      <Rect
        x="24"
        y="13"
        width="24"
        height="20"
        rx="2"
        fill="#0F172A"
        stroke="#64748B"
        strokeWidth={1}
      />
      <Polygon
        points="36,16 40,19 40,30 32,30 32,19"
        fill="#A855F7"
        stroke="#E9D5FF"
        strokeWidth={1}
      />
      <Path
        d="M12 23 H29 M43 23 H60"
        stroke="#CBD5E1"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Circle cx="12" cy="23" r="2.2" fill="#94A3B8" />
      <Circle cx="60" cy="23" r="2.2" fill="#94A3B8" />
    </Svg>
  );
}

interface MiniBoxSvgProps {
  inBoxCount: number;
  highlightReturn?: boolean;
}

function MiniBoxSvg({ inBoxCount, highlightReturn }: MiniBoxSvgProps) {
  const filledDots = Math.round((inBoxCount / PRACTICE_TIP_COUNT) * 8);
  const dotCoords = [
    { x: 11, y: 8 },
    { x: 19, y: 8 },
    { x: 27, y: 8 },
    { x: 35, y: 8 },
    { x: 11, y: 20 },
    { x: 19, y: 20 },
    { x: 27, y: 20 },
    { x: 35, y: 20 },
  ];

  return (
    <Svg width={48} height={32} viewBox="0 0 48 32">
      <Rect
        x="2"
        y="2"
        width="44"
        height="28"
        rx="3"
        fill="#07090C"
        stroke={highlightReturn ? '#4ADE80' : '#94A3B8'}
        strokeWidth={1.5}
        strokeDasharray={inBoxCount === 0 ? '3,2' : undefined}
      />
      <Line x1="2" y1="14" x2="46" y2="14" stroke="#334155" strokeWidth={0.9} />
      {dotCoords.slice(0, filledDots).map((d, i) => (
        <Circle
          key={i}
          cx={d.x}
          cy={d.y}
          r="2.2"
          fill={highlightReturn ? '#4ADE80' : '#3B82F6'}
        />
      ))}
    </Svg>
  );
}

interface PracticeTransferBarProps {
  station: PracticeStation;
  direction: TransferDirection;
  inBoxCount: number;
  onStageCount: number;
  mistakeSlot?: number | null;
}

export function PracticeTransferBar({
  station,
  direction,
  inBoxCount,
  onStageCount,
  mistakeSlot,
}: PracticeTransferBarProps) {
  const cfg = STATION_CONFIG[station];
  const isHolder = station === 'cantilever_holder';
  const isReturning = !isHolder && direction === 'target_to_box';

  return (
    <View style={styles.bar}>
      {/* Left: Box */}
      <View style={styles.sideCol}>
        <MiniBoxSvg inBoxCount={inBoxCount} highlightReturn={isReturning} />
        <Text style={[styles.sideLabel, isReturning && { color: '#86EFAC' }]}>
          Box ({inBoxCount})
        </Text>
      </View>

      {/* Center: Direction Arrow */}
      <View style={styles.centerCol}>
        {isHolder ? (
          <>
            <Text style={[styles.dirLabel, { color: '#D8B4FE' }]}>
              Mount ↔ Unmount
            </Text>
            <Text style={[styles.arrowGlyph, { color: '#C084FC' }]}>◀━━━▶</Text>
            <Text style={styles.subHint}>1 tip in &amp; out = 2 ops</Text>
          </>
        ) : (
          <>
            <Text
              style={[
                styles.dirLabel,
                { color: isReturning ? '#4ADE80' : '#38BDF8' },
              ]}
            >
              {isReturning ? cfg.toBoxLabel : cfg.toTargetLabel}
            </Text>
            <View style={styles.arrowRow}>
              {isReturning && (
                <Text style={[styles.arrowHead, { color: '#4ADE80' }]}>◀</Text>
              )}
              <View
                style={[
                  styles.arrowLine,
                  { backgroundColor: isReturning ? '#4ADE80' : '#38BDF8' },
                ]}
              />
              {!isReturning && (
                <Text style={[styles.arrowHead, { color: '#38BDF8' }]}>▶</Text>
              )}
            </View>
            <Text style={styles.subHint}>
              {isReturning ? 'Returning to box' : `Loading ${cfg.shortLabel}`}
            </Text>
          </>
        )}
      </View>

      {/* Right: Station Target Visual */}
      <View style={styles.rightCol}>
        {station === 'glass_stage' && (
          <>
            <GlassStageSvg
              onStageCount={onStageCount}
              mistakeSlotOnStage={mistakeSlot}
            />
            <Text style={styles.sideLabel}>Glass ({onStageCount})</Text>
          </>
        )}
        {station === 'sem_stage' && (
          <>
            <SemStageSvg
              onStageCount={onStageCount}
              mistakeSlotOnStage={mistakeSlot}
            />
            <Text style={[styles.sideLabel, { color: '#FDE68A' }]}>
              SEM ({onStageCount})
            </Text>
          </>
        )}
        {station === 'cantilever_holder' && (
          <>
            <CantileverHolderSvg />
            <Text style={[styles.sideLabel, { color: '#D8B4FE' }]}>
              Holder (1 slot)
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    maxWidth: 620,
    backgroundColor: '#0E131A',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sideCol: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightCol: {
    width: 92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideLabel: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  dirLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  arrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '88%',
    marginVertical: 3,
  },
  arrowLine: {
    flex: 1,
    height: 2.5,
    borderRadius: 2,
  },
  arrowHead: {
    fontSize: 12,
    fontWeight: '900',
    marginHorizontal: -1,
  },
  arrowGlyph: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 2,
    marginVertical: 2,
  },
  subHint: {
    color: THEME.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
});
