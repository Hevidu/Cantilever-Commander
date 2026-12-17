import { BrokenReasonKey, ColId, RowId, SlotId, TipCondition, TipType } from '../types/cantilever';

export const ROWS: RowId[] = ['1', '2', '3', '4'];
export const COLS: ColId[] = ['A', 'B', 'C', 'D', 'E', 'F'];

export const ALL_SLOT_IDS: SlotId[] = ROWS.flatMap((row) =>
  COLS.map((col) => `${row}${col}` as SlotId)
);

export const TIP_TYPES: TipType[] = ['AC7', 'AC9', 'AC10'];

export const BROKEN_REASONS: { key: BrokenReasonKey; label: string }[] = [
  { key: 'tip_crash', label: 'Tip crash / sample collision' },
  { key: 'tweezers_slip', label: 'Tweezers / handling slip' },
  { key: 'cantilever_snap', label: 'Cantilever snapped during mounting' },
  { key: 'ebd_failure', label: 'EBD tip broke or failed' },
  { key: 'contamination', label: 'Contaminated beyond recovery' },
  { key: 'other', label: 'Other' },
];

export const CONDITION_COLORS: Record<
  TipCondition,
  { fill: string; stroke: string; badgeBg: string; badgeText: string; label: string }
> = {
  empty: {
    fill: '#3B82F6',
    stroke: '#BFDBFE',
    badgeBg: 'rgba(59, 130, 246, 0.2)',
    badgeText: '#93C5FD',
    label: 'Empty (No EBD)',
  },
  formed: {
    fill: '#86EFAC',
    stroke: '#DCFCE7',
    badgeBg: 'rgba(134, 239, 172, 0.2)',
    badgeText: '#86EFAC',
    label: 'Formed (EBD)',
  },
  broken: {
    fill: '#EF4444',
    stroke: '#FECACA',
    badgeBg: 'rgba(239, 68, 68, 0.2)',
    badgeText: '#FCA5A5',
    label: 'Broken',
  },
};

export const THEME = {
  bg: '#090C10',
  surface: '#131820',
  surfaceElevated: '#1C232E',
  trayFrame: '#1A1F26',
  trayRail: '#262D37',
  traySurface: '#07090C',
  gridLine: '#CBD5E1',
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  border: '#273140',
  inUseAccent: '#F59E0B',
  inUseBg: 'rgba(245, 158, 11, 0.16)',
  osmiumAccent: '#E2E8F0',
  selectAccent: '#38BDF8',
};

export function createEmptySlots(): Record<SlotId, null> {
  const slots = {} as Record<SlotId, null>;
  for (const id of ALL_SLOT_IDS) {
    slots[id] = null;
  }
  return slots;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
