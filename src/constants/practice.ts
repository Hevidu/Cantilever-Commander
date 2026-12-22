import {
  MistakeTag,
  PracticeRun,
  PracticeStation,
  StationStats,
  TransferDirection,
} from '../types/practice';

export const PRACTICE_TIP_COUNT = 25;
export const DEFAULT_TARGET_OPS = 200;

/**
 * Row lengths for the 25-tip practice box:
 * Rows 1, 2, 3 have 6 tips (1..6, 7..12, 13..18),
 * Row 4 has 7 tips (19..24 + slot 25 right of 4F).
 */
export const PRACTICE_ROW_SIZES = [6, 6, 6, 7] as const;
export const PRACTICE_ROW_END_INDICES = [6, 12, 18, 25] as const;

export const STATION_CONFIG: Record<
  PracticeStation,
  {
    key: PracticeStation;
    label: string;
    shortLabel: string;
    accent: string;
    goalAvgInARow: number;
    toTargetLabel: string;
    toBoxLabel: string;
    opsPerTip: number;
  }
> = {
  glass_stage: {
    key: 'glass_stage',
    label: 'Glass Stage',
    shortLabel: 'Glass',
    accent: '#38BDF8',
    goalAvgInARow: 100,
    toTargetLabel: 'Box → Glass',
    toBoxLabel: 'Glass → Box',
    opsPerTip: 1,
  },
  sem_stage: {
    key: 'sem_stage',
    label: 'SEM Stage',
    shortLabel: 'SEM',
    accent: '#F59E0B',
    goalAvgInARow: 40,
    toTargetLabel: 'Box → SEM',
    toBoxLabel: 'SEM → Box',
    opsPerTip: 1,
  },
  cantilever_holder: {
    key: 'cantilever_holder',
    label: 'Cantilever Holder',
    shortLabel: 'Holder',
    accent: '#C084FC',
    goalAvgInARow: 120,
    toTargetLabel: 'Mount (Box → Holder)',
    toBoxLabel: 'Unmount (Holder → Box)',
    opsPerTip: 2,
  },
};

export const STATION_LIST: PracticeStation[] = [
  'glass_stage',
  'sem_stage',
  'cantilever_holder',
];

export const MISTAKE_TAGS: { key: MistakeTag; label: string }[] = [
  { key: 'dropped', label: 'Dropped' },
  { key: 'tweezers_slip', label: 'Tweezers slip' },
  { key: 'moved_too_fast', label: 'Moved too fast' },
  { key: 'flipped', label: 'Flipped chip' },
  { key: 'touched_beam', label: 'Touched beam' },
  { key: 'missed_slot', label: 'Missed slot' },
  { key: 'other', label: 'Other' },
];

export function getMistakeTagLabel(tag: MistakeTag): string {
  return MISTAKE_TAGS.find((m) => m.key === tag)?.label ?? 'Other';
}

export function getDirectionLabel(
  station: PracticeStation,
  direction: TransferDirection
): string {
  const cfg = STATION_CONFIG[station];
  return direction === 'box_to_target' ? cfg.toTargetLabel : cfg.toBoxLabel;
}

export function getSlotCoordinateLabel(slotNumber: number): string {
  if (slotNumber === 25) return '#25';
  const clamped = Math.max(1, Math.min(24, slotNumber));
  const row = Math.floor((clamped - 1) / 6) + 1;
  const colChar = String.fromCharCode(65 + ((clamped - 1) % 6));
  return `${row}${colChar}`;
}

/**
 * Given how many tips (0..24) are already done in the current 25-tip pass/round,
 * returns how many tips remain to finish the current row (6 for rows 1-3, 7 for row 4).
 */
export function getNextRowTipStep(tipsCompletedInPass: number): {
  rowNumber: number;
  tipsToCompleteRow: number;
  rowTotalTips: number;
} {
  const done = Math.max(0, Math.min(24, tipsCompletedInPass));
  for (let i = 0; i < PRACTICE_ROW_END_INDICES.length; i++) {
    const endIdx = PRACTICE_ROW_END_INDICES[i];
    if (done < endIdx) {
      return {
        rowNumber: i + 1,
        tipsToCompleteRow: endIdx - done,
        rowTotalTips: PRACTICE_ROW_SIZES[i],
      };
    }
  }
  return { rowNumber: 1, tipsToCompleteRow: 6, rowTotalTips: 6 };
}

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeStationStats(
  runs: PracticeRun[],
  stationFilter: PracticeStation | 'all'
): StationStats {
  const filtered =
    stationFilter === 'all'
      ? runs
      : runs.filter((r) => r.station === stationFilter);

  const goalAvgInARow =
    stationFilter === 'all' ? null : STATION_CONFIG[stationFilter].goalAvgInARow;

  if (filtered.length === 0) {
    return {
      totalRuns: 0,
      totalOps: 0,
      totalMistakes: 0,
      avgOpsBeforeMistake: null,
      avgOpsToFirstMistake: null,
      longestCleanStreak: 0,
      accuracyPercent: null,
      avgSecondsPerOp: null,
      boxToTargetMistakes: 0,
      targetToBoxMistakes: 0,
      mistakeTagCounts: [],
      goalAvgInARow,
    };
  }

  let totalOps = 0;
  let totalMistakes = 0;
  let longestCleanStreak = 0;
  let timedOps = 0;
  let timedSeconds = 0;
  let boxToTargetMistakes = 0;
  let targetToBoxMistakes = 0;
  const firstMistakeOps: number[] = [];
  const tagMap: Record<string, number> = {};

  for (const run of filtered) {
    totalOps += run.totalOps;
    const sortedMistakes = [...run.mistakes].sort((a, b) => a.opNumber - b.opNumber);
    totalMistakes += sortedMistakes.length;

    if (run.durationSeconds && run.durationSeconds > 0 && run.totalOps > 0) {
      timedOps += run.totalOps;
      timedSeconds += run.durationSeconds;
    }

    // Calculate streaks within this run
    let prevOp = 0;
    for (let i = 0; i < sortedMistakes.length; i++) {
      const m = sortedMistakes[i];
      const streak = Math.max(0, m.opNumber - prevOp - 1);
      if (streak > longestCleanStreak) longestCleanStreak = streak;
      if (i === 0) {
        firstMistakeOps.push(Math.max(0, m.opNumber - 1));
      }
      prevOp = m.opNumber;

      if (m.direction === 'box_to_target') {
        boxToTargetMistakes++;
      } else {
        targetToBoxMistakes++;
      }
      tagMap[m.tag] = (tagMap[m.tag] ?? 0) + 1;
    }

    // Trailing clean streak after the last mistake (or whole run if 0 mistakes)
    const trailingStreak = Math.max(0, run.totalOps - prevOp);
    if (trailingStreak > longestCleanStreak) {
      longestCleanStreak = trailingStreak;
    }
  }

  const avgOpsBeforeMistake =
    totalOps === 0
      ? null
      : totalMistakes === 0
      ? totalOps
      : totalOps / totalMistakes;

  const avgOpsToFirstMistake =
    firstMistakeOps.length === 0
      ? null
      : firstMistakeOps.reduce((a, b) => a + b, 0) / firstMistakeOps.length;

  const accuracyPercent =
    totalOps === 0
      ? null
      : Math.max(0, ((totalOps - totalMistakes) / totalOps) * 100);

  const avgSecondsPerOp =
    timedOps > 0 && timedSeconds > 0 ? timedSeconds / timedOps : null;

  const mistakeTagCounts = Object.entries(tagMap)
    .map(([tag, count]) => ({
      tag: tag as MistakeTag,
      label: getMistakeTagLabel(tag as MistakeTag),
      count,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalRuns: filtered.length,
    totalOps,
    totalMistakes,
    avgOpsBeforeMistake,
    avgOpsToFirstMistake,
    longestCleanStreak,
    accuracyPercent,
    avgSecondsPerOp,
    boxToTargetMistakes,
    targetToBoxMistakes,
    mistakeTagCounts,
    goalAvgInARow,
  };
}

export function computeSingleRunMetrics(run: PracticeRun): {
  avgOpsPerMistake: number;
  longestStreak: number;
  accuracyPercent: number;
} {
  const sorted = [...run.mistakes].sort((a, b) => a.opNumber - b.opNumber);
  let longest = 0;
  let prev = 0;
  for (const m of sorted) {
    const streak = Math.max(0, m.opNumber - prev - 1);
    if (streak > longest) longest = streak;
    prev = m.opNumber;
  }
  const trailing = Math.max(0, run.totalOps - prev);
  if (trailing > longest) longest = trailing;

  const avgOpsPerMistake =
    run.totalOps === 0
      ? 0
      : sorted.length === 0
      ? run.totalOps
      : run.totalOps / sorted.length;

  const accuracyPercent =
    run.totalOps === 0
      ? 100
      : Math.max(0, ((run.totalOps - sorted.length) / run.totalOps) * 100);

  return { avgOpsPerMistake, longestStreak: longest, accuracyPercent };
}

function escapeCsvCell(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildPracticeCsv(runs: PracticeRun[]): string {
  const headers = [
    'attempt_number',
    'station',
    'date',
    'time',
    'total_ops',
    'target_ops',
    'duration_seconds',
    'mistakes_count',
    'avg_ops_per_mistake',
    'longest_clean_streak',
    'accuracy_percent',
    'is_archival',
    'mistake_details',
    'notes',
  ];

  const sorted = [...runs].sort((a, b) => a.attemptNumber - b.attemptNumber);
  const rows = sorted.map((run) => {
    const metrics = computeSingleRunMetrics(run);
    const mistakeSummary = run.mistakes
      .map(
        (m) =>
          `Op#${m.opNumber}${m.slotNumber ? `(${getSlotCoordinateLabel(m.slotNumber)})` : ''} [${getDirectionLabel(
            run.station,
            m.direction
          )}] ${getMistakeTagLabel(m.tag)}${m.note ? `: ${m.note}` : ''}`
      )
      .join(' | ');

    return [
      run.attemptNumber,
      run.station,
      run.date,
      run.time,
      run.totalOps,
      run.targetOps ?? '',
      run.durationSeconds ?? '',
      run.mistakes.length,
      Number(metrics.avgOpsPerMistake.toFixed(2)),
      metrics.longestStreak,
      Number(metrics.accuracyPercent.toFixed(1)),
      run.isArchival ? 'true' : 'false',
      mistakeSummary,
      run.notes ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function buildPracticeJson(runs: PracticeRun[]): string {
  const sorted = [...runs].sort((a, b) => a.attemptNumber - b.attemptNumber);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Cantilever Commander — Practice Mode',
      runCount: sorted.length,
      runs: sorted,
    },
    null,
    2
  );
}
