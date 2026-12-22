import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PracticeRun, PracticeStation } from '../types/practice';
import {
  computeStationStats,
  formatDurationMMSS,
  getMistakeTagLabel,
  STATION_CONFIG,
  STATION_LIST,
} from '../constants/practice';
import { THEME } from '../constants/cantilever';
import { exportPracticeData } from '../storage/practiceStorage';
import { PracticeHistoryChart, RangeWindow } from './PracticeHistoryChart';

type StationFilter = PracticeStation | 'all';

interface PracticeStatsViewProps {
  runs: PracticeRun[];
  onOpenLogPastRun: (station: PracticeStation) => void;
  onEditRun: (run: PracticeRun) => void;
}

export function PracticeStatsView({
  runs,
  onOpenLogPastRun,
  onEditRun,
}: PracticeStatsViewProps) {
  const [filter, setFilter] = useState<StationFilter>('glass_stage');
  const [range, setRange] = useState<RangeWindow>('5');
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const filteredRuns = useMemo(() => {
    if (filter === 'all') return runs;
    return runs.filter((r) => r.station === filter);
  }, [runs, filter]);

  // Slice to the active window (Last 5, Last 15, or All) using chronological order
  const windowedRuns = useMemo(() => {
    const chronological = [...filteredRuns].sort((a, b) => {
      if (a.attemptNumber !== b.attemptNumber) {
        return a.attemptNumber - b.attemptNumber;
      }
      return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
    });
    if (range === '5') return chronological.slice(-5);
    if (range === '15') return chronological.slice(-15);
    return chronological;
  }, [filteredRuns, range]);

  const stats = useMemo(
    () => computeStationStats(windowedRuns, filter),
    [windowedRuns, filter]
  );

  const windowLabel =
    range === '5' ? 'Last 5' : range === '15' ? 'Last 15' : 'All Time';

  const goalPct =
    stats.goalAvgInARow && stats.avgOpsBeforeMistake !== null
      ? Math.min(100, Math.round((stats.avgOpsBeforeMistake / stats.goalAvgInARow) * 100))
      : 0;

  const totalDirMistakes = stats.boxToTargetMistakes + stats.targetToBoxMistakes;
  const toTargetPct =
    totalDirMistakes > 0
      ? Math.round((stats.boxToTargetMistakes / totalDirMistakes) * 100)
      : 0;
  const toBoxPct =
    totalDirMistakes > 0
      ? Math.round((stats.targetToBoxMistakes / totalDirMistakes) * 100)
      : 0;

  const handleExport = async (format: 'csv' | 'json') => {
    const targetRuns = filteredRuns.length > 0 ? filteredRuns : runs;
    if (targetRuns.length === 0) {
      if (Platform.OS !== 'web') {
        Alert.alert('Nothing to Export', 'Log at least one practice run first.');
      } else {
        setExportStatus('No runs to export yet.');
      }
      return;
    }
    const ok = await exportPracticeData(targetRuns, format);
    if (ok) {
      setExportStatus(
        `Exported ${targetRuns.length} run(s) as ${format.toUpperCase()}`
      );
      setTimeout(() => setExportStatus(null), 3200);
    }
  };

  const activeStationForAdd: PracticeStation =
    filter === 'all' ? 'glass_stage' : filter;

  return (
    <View style={styles.container}>
      {/* Top Action Strip: + Log Past Run | Export CSV | Export JSON */}
      <View style={styles.topActionsRow}>
        <Pressable
          onPress={() => onOpenLogPastRun(activeStationForAdd)}
          style={styles.logPastBtn}
        >
          <Text style={styles.logPastBtnText}>+ Log Past Run</Text>
        </Pressable>

        <View style={styles.exportRow}>
          <Pressable
            onPress={() => handleExport('csv')}
            style={styles.exportBtn}
          >
            <Text style={styles.exportBtnText}>Export CSV</Text>
          </Pressable>
          <Pressable
            onPress={() => handleExport('json')}
            style={styles.exportBtn}
          >
            <Text style={styles.exportBtnText}>Export JSON</Text>
          </Pressable>
        </View>
      </View>

      {exportStatus && (
        <Text style={styles.exportNotice}>{exportStatus}</Text>
      )}

      {/* Station Filter Tabs */}
      <View style={styles.filterRow}>
        {STATION_LIST.map((st) => {
          const active = filter === st;
          return (
            <Pressable
              key={st}
              onPress={() => setFilter(st)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text
                style={[
                  styles.filterPillText,
                  active && styles.filterPillTextActive,
                ]}
              >
                {STATION_CONFIG[st].shortLabel}
              </Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => setFilter('all')}
          style={[styles.filterPill, filter === 'all' && styles.filterPillActive]}
        >
          <Text
            style={[
              styles.filterPillText,
              filter === 'all' && styles.filterPillTextActive,
            ]}
          >
            All ({runs.length})
          </Text>
        </Pressable>
      </View>

      {/* Window Toggle: Last 5 | Last 15 | All Time (syncs stats + graph) */}
      <View style={styles.windowBar}>
        <Text style={styles.windowBarLabel}>Average Window:</Text>
        <View style={styles.windowPills}>
          {(['5', '15', 'all'] as RangeWindow[]).map((w) => {
            const active = range === w;
            const label =
              w === 'all' ? `All (${filteredRuns.length})` : `Last ${w}`;
            return (
              <Pressable
                key={w}
                onPress={() => setRange(w)}
                style={[styles.windowPill, active && styles.windowPillActive]}
              >
                <Text
                  style={[
                    styles.windowPillText,
                    active && styles.windowPillTextActive,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Per-Station Mastery Goal Progress Card */}
      {stats.goalAvgInARow !== null && (
        <View style={styles.goalCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.goalTitle}>
              Goal: {stats.goalAvgInARow} avg ({windowLabel})
            </Text>
            <Text style={styles.goalValue}>
              {stats.avgOpsBeforeMistake !== null
                ? `${stats.avgOpsBeforeMistake.toFixed(1)} / ${stats.goalAvgInARow} (${goalPct}%)`
                : `0 / ${stats.goalAvgInARow}`}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${goalPct}%`,
                  backgroundColor: goalPct >= 100 ? '#4ADE80' : '#38BDF8',
                },
              ]}
            />
          </View>
          <View style={styles.goalBenchmarksRow}>
            <Text style={styles.goalBenchmarkText}>SEM Goal: 40</Text>
            <Text style={styles.goalBenchmarkText}>Glass Goal: 100</Text>
            <Text style={styles.goalBenchmarkText}>Holder Goal: 120</Text>
          </View>
        </View>
      )}

      {/* Core KPI Cards */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Avg Ops / Mistake ({windowLabel})</Text>
          <Text style={[styles.kpiValue, { color: '#4ADE80' }]}>
            {stats.avgOpsBeforeMistake !== null
              ? stats.totalMistakes === 0
                ? `${stats.avgOpsBeforeMistake.toFixed(0)}★`
                : stats.avgOpsBeforeMistake.toFixed(1)
              : '—'}
          </Text>
          <Text style={styles.kpiSub}>
            {stats.avgOpsToFirstMistake !== null
              ? `1st mistake avg: ${stats.avgOpsToFirstMistake.toFixed(1)}`
              : stats.totalRuns > 0
              ? 'No mistakes yet!'
              : 'No runs yet'}
          </Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Best Clean Streak</Text>
          <Text style={[styles.kpiValue, { color: '#38BDF8' }]}>
            {stats.totalRuns > 0 ? stats.longestCleanStreak : '—'}
          </Text>
          <Text style={styles.kpiSub}>
            {stats.accuracyPercent !== null
              ? `Accuracy: ${stats.accuracyPercent.toFixed(1)}%`
              : '—'}
          </Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Total Volume</Text>
          <Text style={[styles.kpiValue, { color: THEME.textPrimary }]}>
            {stats.totalOps}
          </Text>
          <Text style={styles.kpiSub}>
            {stats.totalRuns} run{stats.totalRuns === 1 ? '' : 's'} • {stats.totalMistakes} err
          </Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Avg Pace</Text>
          <Text style={[styles.kpiValue, { color: '#FDE68A' }]}>
            {stats.avgSecondsPerOp !== null
              ? `${stats.avgSecondsPerOp.toFixed(1)}s`
              : '—'}
          </Text>
          <Text style={styles.kpiSub}>
            {stats.avgSecondsPerOp !== null ? 'per operation (timed)' : 'Timed runs only'}
          </Text>
        </View>
      </View>

      {/* Run History Graph (synced with Last 5 / Last 15 / All window) */}
      <PracticeHistoryChart
        runs={filteredRuns}
        range={range}
        onChangeRange={setRange}
        stationLabel={
          filter === 'all' ? 'All Stations' : STATION_CONFIG[filter].label
        }
        avgOpsBeforeMistake={stats.avgOpsBeforeMistake}
        longestCleanStreak={stats.longestCleanStreak}
        goalLineValue={stats.goalAvgInARow}
        onSelectRun={onEditRun}
      />

      {/* Direction Weakness & Top Mistake Causes */}
      {stats.totalMistakes > 0 && (
        <View style={styles.breakdownCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Mistakes by Direction</Text>
            <Text style={styles.mutedSmall}>{stats.totalMistakes} total</Text>
          </View>

          <View style={styles.dirBarRow}>
            <Text style={styles.dirName}>
              {filter === 'all'
                ? 'Box → Stage'
                : STATION_CONFIG[filter].toTargetLabel}
            </Text>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  { width: `${toTargetPct}%`, backgroundColor: '#F59E0B' },
                ]}
              />
            </View>
            <Text style={[styles.dirCount, { color: '#FCD34D' }]}>
              {stats.boxToTargetMistakes}
            </Text>
          </View>

          <View style={styles.dirBarRow}>
            <Text style={styles.dirName}>
              {filter === 'all'
                ? 'Stage → Box'
                : STATION_CONFIG[filter].toBoxLabel}
            </Text>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  { width: `${toBoxPct}%`, backgroundColor: '#38BDF8' },
                ]}
              />
            </View>
            <Text style={[styles.dirCount, { color: '#7DD3FC' }]}>
              {stats.targetToBoxMistakes}
            </Text>
          </View>

          <View style={styles.tagsDivider} />
          <View style={styles.tagChipsRow}>
            {stats.mistakeTagCounts.map((item) => (
              <View key={item.tag} style={styles.mistakeTagBadge}>
                <Text style={styles.mistakeTagText}>
                  {item.label} ({item.count})
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Run History List */}
      <View style={styles.historySection}>
        <Text style={styles.historyHeading}>
          Run History ({filteredRuns.length})
        </Text>

        {filteredRuns.length === 0 ? (
          <View style={styles.emptyListBox}>
            <Text style={styles.emptyListText}>
              No runs recorded yet. Start a new practice run or tap &ldquo;+ Log Past Run&rdquo; to backfill archival records.
            </Text>
          </View>
        ) : (
          filteredRuns.map((run) => {
            const stCfg = STATION_CONFIG[run.station];
            const firstMistake = run.mistakes[0];
            return (
              <Pressable
                key={run.id}
                onPress={() => onEditRun(run)}
                style={({ pressed }) => [
                  styles.runRow,
                  pressed && { opacity: 0.78 },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <View style={styles.runTitleRow}>
                    <Text style={styles.runTitle}>
                      Attempt #{run.attemptNumber}
                    </Text>
                    <View
                      style={[
                        styles.stationBadge,
                        { borderColor: stCfg.accent },
                      ]}
                    >
                      <Text
                        style={[styles.stationBadgeText, { color: stCfg.accent }]}
                      >
                        {stCfg.shortLabel}
                      </Text>
                    </View>
                    {run.isArchival && (
                      <View style={styles.archivalBadge}>
                        <Text style={styles.archivalBadgeText}>Archival</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.runDateLine}>
                    {run.date} · {run.time}
                    {run.durationSeconds
                      ? ` • ${formatDurationMMSS(run.durationSeconds)}`
                      : ''}
                  </Text>

                  {run.mistakes.length === 0 ? (
                    <Text style={styles.cleanSummary}>
                      Clean run • 0 mistakes
                    </Text>
                  ) : (
                    <Text style={styles.mistakeSummary} numberOfLines={1}>
                      {run.mistakes.length} mistake
                      {run.mistakes.length === 1 ? '' : 's'} — Op #
                      {firstMistake.opNumber} ({getMistakeTagLabel(firstMistake.tag)}
                      {firstMistake.note ? `: ${firstMistake.note}` : ''})
                    </Text>
                  )}
                </View>

                <View style={styles.runRight}>
                  <Text style={styles.runOpsVal}>
                    {run.totalOps}
                    {run.targetOps ? `/${run.targetOps}` : ''} ops
                  </Text>
                  <Text style={styles.editLink}>Edit ▸</Text>
                </View>
              </Pressable>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 620,
    gap: 12,
  },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  logPastBtn: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  logPastBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  exportRow: {
    flexDirection: 'row',
    gap: 8,
  },
  exportBtn: {
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 10,
  },
  exportBtnText: {
    color: THEME.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  exportNotice: {
    color: '#4ADE80',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
  },
  filterPillActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
    borderColor: '#38BDF8',
  },
  filterPillText: {
    color: THEME.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  filterPillTextActive: {
    color: '#7DD3FC',
  },
  windowBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  windowBarLabel: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  windowPills: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: '#090C10',
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  windowPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  windowPillActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
  },
  windowPillText: {
    color: THEME.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  windowPillTextActive: {
    color: '#7DD3FC',
  },
  goalCard: {
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalTitle: {
    color: THEME.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  goalValue: {
    color: '#4ADE80',
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#090C10',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  goalBenchmarksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  goalBenchmarkText: {
    color: THEME.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kpiCard: {
    width: '48.5%',
    flexGrow: 1,
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    padding: 12,
  },
  kpiLabel: {
    color: THEME.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '900',
    marginTop: 4,
  },
  kpiSub: {
    color: THEME.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  breakdownCard: {
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  sectionTitle: {
    color: THEME.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  mutedSmall: {
    color: THEME.textMuted,
    fontSize: 11,
  },
  dirBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dirName: {
    width: 118,
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: '#090C10',
    borderRadius: 5,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
  },
  dirCount: {
    width: 24,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '800',
  },
  tagsDivider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: 2,
  },
  tagChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  mistakeTagBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  mistakeTagText: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '700',
  },
  historySection: {
    gap: 8,
  },
  historyHeading: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  emptyListBox: {
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  emptyListText: {
    color: THEME.textMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  runRow: {
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  runTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  runTitle: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  stationBadge: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  stationBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  archivalBadge: {
    backgroundColor: '#1E293B',
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  archivalBadgeText: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
  },
  runDateLine: {
    color: THEME.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  cleanSummary: {
    color: '#4ADE80',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  mistakeSummary: {
    color: '#FCA5A5',
    fontSize: 11,
    marginTop: 3,
  },
  runRight: {
    alignItems: 'flex-end',
  },
  runOpsVal: {
    color: THEME.textPrimary,
    fontSize: 13,
    fontWeight: '900',
  },
  editLink: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
});
