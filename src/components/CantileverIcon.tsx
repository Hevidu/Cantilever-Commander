import React from 'react';
import Svg, { Line, Path, Polygon } from 'react-native-svg';
import { TipCondition, TipType } from '../types/cantilever';
import { CONDITION_COLORS } from '../constants/cantilever';

interface CantileverIconProps {
  type: TipType;
  condition: TipCondition;
  width?: number;
  height?: number;
  osmiumCoated?: boolean;
  inUse?: boolean;
}

/**
 * Shape registry by cantilever type.
 * Currently all types share the classic Olympus overhead chip silhouette;
 * distinct outlines per model (AC7, AC9, AC10) can be plugged in here later.
 */
function getChipPoints(_type: TipType): string {
  // Overhead pentagonal silicon chip pointing upward inside a 40x60 viewBox
  return '20,6 32,14 32,54 8,54 8,14';
}

export function CantileverIcon({
  type,
  condition,
  width = 28,
  height = 42,
  osmiumCoated = false,
  inUse = false,
}: CantileverIconProps) {
  const palette = CONDITION_COLORS[condition];
  const points = getChipPoints(type);

  return (
    <Svg width={width} height={height} viewBox="0 0 40 60">
      {/* Subtle tiny cantilever beam at the apex */}
      <Line
        x1="20"
        y1="2"
        x2="20"
        y2="7"
        stroke={inUse ? '#F59E0B' : palette.stroke}
        strokeWidth={2}
        strokeLinecap="round"
      />

      {/* Main silicon chip outline & condition shading */}
      <Polygon
        points={points}
        fill={palette.fill}
        fillOpacity={0.85}
        stroke={inUse ? '#F59E0B' : palette.stroke}
        strokeWidth={inUse ? 2.6 : 2}
        strokeLinejoin="round"
      />

      {/* Subtle Osmium coating diagonal sheen when coated */}
      {osmiumCoated && condition === 'empty' && (
        <Path
          d="M12 46 L28 20 M16 50 L29 29"
          stroke="#F8FAFC"
          strokeWidth={1.6}
          strokeOpacity={0.75}
          strokeLinecap="round"
        />
      )}

      {/* Subtle crack accent when broken */}
      {condition === 'broken' && (
        <Path
          d="M12 24 L21 31 L16 37 L28 45"
          stroke="#7F1D1D"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </Svg>
  );
}
