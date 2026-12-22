import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  MistakeTag,
  PracticeMistake,
  PracticeRun,
  PracticeStation,
  TransferDirection,
} from '../types/practice';
import {
  DEFAULT_TARGET_OPS,
  formatDurationMMSS,
  getCurrentTimeHHMM,
  getMistakeTagLabel,
  getNextRowTipStep,
  getSlotCoordinateLabel,
  PRACTICE_TIP_COUNT,
  STATION_CONFIG,
  STATION_LIST,
} from '../constants/practice';
import { generateId, getTodayDateString, THEME } from '../constants/cantilever';
import { usePractice } from '../state/PracticeContext';
import {
  CantileverHolderSvg,
  GlassStageSvg,
  PracticeTransferBar,
  SemStageSvg,
} from '../components/PracticeStageVisuals';
import { PracticeBoxGrid } from '../components/PracticeBoxGrid';
import { PracticeMistakeModal } from '../components/PracticeMistakeModal';
import { PracticeFinishModal } from '../components/PracticeFinishModal';
import { EditLiveRunModal } from '../components/EditLiveRunModal';
import { ManualRunModal } from '../components/ManualRunModal';
import { PracticeStatsView } from '../components/PracticeStatsView';

type PracticeSubTab = 'run' | 'stats';

interface LiveRunSnapshot {
  attemptNumber: number;
  station: PracticeStation;
  date: string;
  time: string;
  targetOps?: number;
  totalOps: number;
  passIndex: number;
  opsInCurrentPass: number;
  direction: TransferDirection;
  mistakes: PracticeMistake[];
  mistakeSlotsInPass: number[];
}

export function PracticeScreen() {
  const { state, getNextAttemptNumber, addRun, updateRun, deleteRun } = usePractice();
  const [subTab, setSubTab] = useState<PracticeSubTab>('run');

  // Setup state (before starting a run)
  const [setupStation, setSetupStation] = useState<PracticeStation>('glass_stage');
  const [setupAttemptText, setSetupAttemptText] = useState('1');
  const [setupDate, setSetupDate] = useState(getTodayDateString());
  const [setupTime, setSetupTime] = useState(getCurrentTimeHHMM());
  const [setupTargetText, setSetupTargetText] = useState('');

  // Active live run state + multi-step undo stack
  const [activeRun, setActiveRun] = useState<LiveRunSnapshot | null>(null);
  const [undoStack, setUndoStack] = useState<LiveRunSnapshot[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);

  // Modals
  const [mistakeModalOpen, setMistakeModalOpen] = useState(false);
  const [mistakeModalSlot, setMistakeModalSlot] = useState(1);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [editLiveModalOpen, setEditLiveModalOpen] = useState(false);

  // Manual/Archival & Edit Saved Run modal
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualDefaultStation, setManualDefaultStation] =
    useState<PracticeStation>('glass_stage');
  const [editingSavedRun, setEditingSavedRun] = useState<PracticeRun | null>(null);

  // Keep suggested Attempt # fresh when switching setup station or after saving a run
  useEffect(() => {
    if (!activeRun) {
      setSetupAttemptText(String(getNextAttemptNumber(setupStation)));
      setSetupDate(getTodayDateString());
      setSetupTime(getCurrentTimeHHMM());
    }
  }, [setupStation, state.runs.length, activeRun, getNextAttemptNumber]);

  // Live timer tick
  useEffect(() => {
    if (!activeRun || timerPaused || finishModalOpen) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeRun, timerPaused, finishModalOpen]);

  const startNewRun = () => {
    const parsedAttempt = Math.max(
      1,
      parseInt(setupAttemptText, 10) || getNextAttemptNumber(setupStation)
    );
    const parsedTarget = parseInt(setupTargetText, 10);
    setActiveRun({
      attemptNumber: parsedAttempt,
      station: setupStation,
      date: setupDate.trim() || getTodayDateString(),
      time: setupTime.trim() || getCurrentTimeHHMM(),
      targetOps:
        !Number.isNaN(parsedTarget) && parsedTarget > 0
          ? parsedTarget
          : undefined,
      totalOps: 0,
      passIndex: 0,
      opsInCurrentPass: 0,
      direction: 'box_to_target',
      mistakes: [],
      mistakeSlotsInPass: [],
    });
    setUndoStack([]);
    setElapsedSeconds(0);
    setTimerPaused(false);
    setSubTab('run');
  };

  const commitLiveMutation = (updater: (prev: LiveRunSnapshot) => LiveRunSnapshot) => {
    setActiveRun((prev) => {
      if (!prev) return prev;
      setUndoStack((stack) => [...stack, prev]);
      return updater(prev);
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    setActiveRun(previous);
  };

  const handleAddOps = (deltaOps: number) => {
    if (!activeRun || deltaOps <= 0) return;
    commitLiveMutation((prev) => {
      const isHolder = prev.station === 'cantilever_holder';
      const passSize = isHolder ? PRACTICE_TIP_COUNT * 2 : PRACTICE_TIP_COUNT;

      let nextPassOps = prev.opsInCurrentPass + deltaOps;
      let nextPassIndex = prev.passIndex;
      let nextDir = prev.direction;
      let nextMistakeSlots = prev.mistakeSlotsInPass;

      while (nextPassOps >= passSize) {
        nextPassOps -= passSize;
        nextPassIndex += 1;
        if (!isHolder) {
          nextDir =
            nextDir === 'box_to_target' ? 'target_to_box' : 'box_to_target';
        }
        nextMistakeSlots = [];
      }

      return {
        ...prev,
        totalOps: prev.totalOps + deltaOps,
        passIndex: nextPassIndex,
        opsInCurrentPass: nextPassOps,
        direction: nextDir,
        mistakeSlotsInPass: nextMistakeSlots,
      };
    });
  };

  const openMistakePrompt = (slotNum?: number) => {
    if (!activeRun) return;
    const isHolder = activeRun.station === 'cantilever_holder';
    const opsPerTip = isHolder ? 2 : 1;
    const tipsDone = Math.floor(activeRun.opsInCurrentPass / opsPerTip);
    const defaultSlot = slotNum ?? Math.min(PRACTICE_TIP_COUNT, tipsDone + 1);
    setMistakeModalSlot(defaultSlot);
    setMistakeModalOpen(true);
  };

  const handleConfirmMistake = (params: {
    slotNumber: number;
    opNumber: number;
    direction: TransferDirection;
    tag: MistakeTag;
    note: string;
    endRunAfter: boolean;
  }) => {
    if (!activeRun) return;
    const newMistake: PracticeMistake = {
      id: generateId('err'),
      opNumber: params.opNumber,
      slotNumber: params.slotNumber,
      direction: params.direction,
      tag: params.tag,
      note: params.note,
    };

    commitLiveMutation((prev) => {
      const isHolder = prev.station === 'cantilever_holder';
      const passSize = isHolder ? PRACTICE_TIP_COUNT * 2 : PRACTICE_TIP_COUNT;
      const nextTotalOps = Math.max(prev.totalOps, params.opNumber);
      const addedOps = nextTotalOps - prev.totalOps;

      let nextPassOps = prev.opsInCurrentPass + addedOps;
      let nextPassIndex = prev.passIndex;
      let nextDir = prev.direction;
      let nextMistakeSlots = prev.mistakeSlotsInPass.includes(params.slotNumber)
        ? prev.mistakeSlotsInPass
        : [...prev.mistakeSlotsInPass, params.slotNumber];

      // Only roll over if pass actually completed past passSize (not when stopping mid-pass on slot 25 if endRunAfter)
      while (nextPassOps >= passSize && !params.endRunAfter) {
        nextPassOps -= passSize;
        nextPassIndex += 1;
        if (!isHolder) {
          nextDir =
            nextDir === 'box_to_target' ? 'target_to_box' : 'box_to_target';
        }
        nextMistakeSlots = [];
      }

      return {
        ...prev,
        totalOps: nextTotalOps,
        passIndex: nextPassIndex,
        opsInCurrentPass: Math.min(nextPassOps, passSize - 1),
        direction: nextDir,
        mistakes: [...prev.mistakes, newMistake].sort((a, b) => a.opNumber - b.opNumber),
        mistakeSlotsInPass: nextMistakeSlots,
      };
    });

    setMistakeModalOpen(false);
    if (params.endRunAfter) {
      setFinishModalOpen(true);
    }
  };

  const handleRemoveMistakeMidRun = (mistakeId: string) => {
    commitLiveMutation((prev) => {
      const removed = prev.mistakes.find((m) => m.id === mistakeId);
      const remaining = prev.mistakes.filter((m) => m.id !== mistakeId);
      const nextSlots = removed?.slotNumber
        ? prev.mistakeSlotsInPass.filter((s) => s !== removed.slotNumber)
        : prev.mistakeSlotsInPass;
      return {
        ...prev,
        mistakes: remaining,
        mistakeSlotsInPass: nextSlots,
      };
    });
  };

  const handleApplyLiveEdit = (params: {
    attemptNumber: number;
    date: string;
    time: string;
    totalOps: number;
    targetOps?: number;
    direction: TransferDirection;
  }) => {
    commitLiveMutation((prev) => {
      const isHolder = prev.station === 'cantilever_holder';
      const passSize = isHolder ? PRACTICE_TIP_COUNT * 2 : PRACTICE_TIP_COUNT;
      const passIdx = Math.floor(params.totalOps / passSize);
      const opsInPass = params.totalOps % passSize;
      return {
        ...prev,
        attemptNumber: params.attemptNumber,
        date: params.date,
        time: params.time,
        totalOps: params.totalOps,
        targetOps: params.targetOps,
        passIndex: passIdx,
        opsInCurrentPass: opsInPass,
        direction: params.direction,
      };
    });
  };

  const handleFinishAndSave = (notes?: string) => {
    if (!activeRun) return;
    addRun({
      attemptNumber: activeRun.attemptNumber,
      station: activeRun.station,
      date: activeRun.date,
      time: activeRun.time,
      targetOps: activeRun.targetOps,
      totalOps: activeRun.totalOps,
      durationSeconds: elapsedSeconds > 0 ? elapsedSeconds : undefined,
      mistakes: activeRun.mistakes,
      notes,
      isArchival: false,
    });
    setFinishModalOpen(false);
    setActiveRun(null);
    setUndoStack([]);
    setElapsedSeconds(0);
    setSubTab('stats');
  };

  const handleDiscardRun = () => {
    setFinishModalOpen(false);
    setActiveRun(null);
    setUndoStack([]);
    setElapsedSeconds(0);
  };

  // Derived active run display numbers
  const activeDerived = useMemo(() => {
    if (!activeRun) return null;
    const isHolder = activeRun.station === 'cantilever_holder';
    const opsPerTip = isHolder ? 2 : 1;
    const passSize = isHolder ? PRACTICE_TIP_COUNT * 2 : PRACTICE_TIP_COUNT;
    const tipsDoneInPass = Math.floor(activeRun.opsInCurrentPass / opsPerTip);
    const remainingOpsInPass = passSize - activeRun.opsInCurrentPass;
    const rowStep = getNextRowTipStep(tipsDoneInPass);
    const rowOpsToAdd = isHolder
      ? rowStep.tipsToCompleteRow * 2 - (activeRun.opsInCurrentPass % 2)
      : rowStep.tipsToCompleteRow;

    const inBoxCount = isHolder
      ? PRACTICE_TIP_COUNT
      : activeRun.direction === 'box_to_target'
      ? PRACTICE_TIP_COUNT - tipsDoneInPass
      : tipsDoneInPass;
    const onStageCount = isHolder ? 1 : PRACTICE_TIP_COUNT - inBoxCount;
    const passBaseOps = activeRun.totalOps - activeRun.opsInCurrentPass;

    return {
      isHolder,
      opsPerTip,
      passSize,
      tipsDoneInPass,
      remainingOpsInPass,
      rowStep,
      rowOpsToAdd: Math.max(1, rowOpsToAdd),
      inBoxCount,
      onStageCount,
      passBaseOps,
      mistakeSlotsSet: new Set(activeRun.mistakeSlotsInPass),
      lastMistakeSlot:
        activeRun.mistakeSlotsInPass.length > 0
          ? activeRun.mistakeSlotsInPass[activeRun.mistakeSlotsInPass.length - 1]
          : null,
    };
  }, [activeRun]);

  return (
    <KeyboardAvoidingView
      style={styles.scroll}
      behavior="padding"
      enabled={Platform.OS !== 'web'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 24}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
      {/* Sub-navigation when not locked inside an active run */}
      {!activeRun && (
        <View style={styles.subTabBar}>
          <Pressable
            onPress={() => setSubTab('run')}
            style={[styles.subTabBtn, subTab === 'run' && styles.subTabBtnActive]}
          >
            <Text
              style={[
                styles.subTabText,
                subTab === 'run' && styles.subTabTextActive,
              ]}
            >
              New Practice Run
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSubTab('stats')}
            style={[
              styles.subTabBtn,
              subTab === 'stats' && styles.subTabBtnActive,
            ]}
          >
            <Text
              style={[
                styles.subTabText,
                subTab === 'stats' && styles.subTabTextActive,
              ]}
            >
              Stats &amp; History ({state.runs.length})
            </Text>
          </Pressable>
        </View>
      )}

      {/* ============================================================ */}
      {/* ACTIVE LIVE RUN VIEW                                         */}
      {/* ============================================================ */}
      {activeRun && activeDerived ? (
        <View style={styles.liveContainer}>
          {/* Live Run Header (Tap to edit attempt, date, time, ops, target, direction) */}
          <View style={styles.liveHeaderCard}>
            <Pressable
              onPress={() => setEditLiveModalOpen(true)}
              style={{ flex: 1 }}
            >
              <Text
                style={[
                  styles.liveHeaderTitle,
                  { color: STATION_CONFIG[activeRun.station].accent },
                ]}
              >
                Attempt #{activeRun.attemptNumber} •{' '}
                {STATION_CONFIG[activeRun.station].label}
              </Text>
              <Text style={styles.liveHeaderMeta}>
                {activeRun.date} · {activeRun.time}
                <Text style={styles.editTag}>  ✎ edit</Text>
              </Text>
            </Pressable>

            <View style={styles.liveHeaderRight}>
              <Pressable
                onPress={() => setTimerPaused((p) => !p)}
                style={styles.timerPill}
              >
                <Text style={styles.timerText}>
                  {formatDurationMMSS(elapsedSeconds)} {timerPaused ? '▶' : '⏸'}
                </Text>
              </Pressable>
              <Pressable onPress={() => setEditLiveModalOpen(true)}>
                <Text style={styles.opsBigCounter}>
                  {activeRun.totalOps}
                  {activeRun.targetOps ? (
                    <Text style={styles.opsTargetSuffix}>/{activeRun.targetOps}</Text>
                  ) : (
                    <Text style={styles.opsTargetSuffix}> ops</Text>
                  )}
                </Text>
                <Text style={styles.passMeta}>
                  {activeDerived.isHolder
                    ? `Round ${activeRun.passIndex + 1}`
                    : `Pass ${activeRun.passIndex + 1}`}{' '}
                  • {activeRun.mistakes.length} err
                </Text>
              </Pressable>
            </View>
          </View>

          {/* TOP SAFETY BAR (Away from bottom thumb zone): Undo · BIGGER Log Mistake · Finish */}
          <View style={styles.topSafetyBar}>
            <Pressable
              disabled={undoStack.length === 0}
              onPress={handleUndo}
              style={[
                styles.undoBtn,
                undoStack.length === 0 && { opacity: 0.4 },
              ]}
            >
              <Text style={styles.undoBtnText}>↶ Undo</Text>
            </Pressable>

            <Pressable
              onPress={() => openMistakePrompt()}
              style={styles.logMistakeBtn}
            >
              <Text style={styles.logMistakeBtnText}>⚠ Log Mistake</Text>
            </Pressable>

            <Pressable
              onPress={() => setFinishModalOpen(true)}
              style={styles.finishBtn}
            >
              <Text style={styles.finishBtnText}>Finish ▸</Text>
            </Pressable>
          </View>

          {/* Overhead Transfer Visual (Box <-> Glass / SEM / Holder) */}
          <PracticeTransferBar
            station={activeRun.station}
            direction={activeRun.direction}
            inBoxCount={activeDerived.inBoxCount}
            onStageCount={activeDerived.onStageCount}
            mistakeSlot={activeDerived.lastMistakeSlot}
          />

          {/* 25-Slot Olympus Practice Box (#25 directly right of 4F) */}
          <PracticeBoxGrid
            station={activeRun.station}
            direction={activeRun.direction}
            tipsDoneInPass={activeDerived.tipsDoneInPass}
            mistakeSlotsInPass={activeDerived.mistakeSlotsSet}
            onPressSlot={(slotNum) => openMistakePrompt(slotNum)}
          />

          {/* Mistakes Logged in This Run (removable mid-run) */}
          {activeRun.mistakes.length > 0 && (
            <View style={styles.mistakesStrip}>
              {activeRun.mistakes.slice(-3).map((m) => (
                <View key={m.id} style={styles.mistakePillRow}>
                  <Text style={styles.mistakePillText} numberOfLines={1}>
                    #{m.opNumber}
                    {m.slotNumber ? ` (${getSlotCoordinateLabel(m.slotNumber)})` : ''}:{' '}
                    {getMistakeTagLabel(m.tag)}
                    {m.note ? ` — ${m.note}` : ''}
                  </Text>
                  <Pressable
                    onPress={() => handleRemoveMistakeMidRun(m.id)}
                    style={styles.mistakeRemoveBtn}
                  >
                    <Text style={styles.mistakeRemoveText}>✕</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {/* BOTTOM THUMB ZONE: Spaced Partial Add Buttons + Giant Primary Clean Pass/Round */}
          <View style={styles.bottomThumbZone}>
            {activeDerived.isHolder ? (
              <>
                <View style={styles.partialRow}>
                  <Pressable
                    onPress={() => handleAddOps(activeDerived.rowOpsToAdd)}
                    style={[styles.partialBtn, styles.partialRowBtn]}
                  >
                    <Text style={styles.partialRowVal}>
                      +Row {activeDerived.rowStep.rowNumber} (+{activeDerived.rowOpsToAdd})
                    </Text>
                    <Text style={styles.partialSub}>
                      {activeDerived.rowStep.rowTotalTips} tips × 2
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleAddOps(10)}
                    style={styles.partialBtn}
                  >
                    <Text style={styles.partialVal}>+10 ops</Text>
                    <Text style={styles.partialSub}>5 cycles</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleAddOps(2)}
                    style={styles.partialBtn}
                  >
                    <Text style={styles.partialVal}>+2 ops</Text>
                    <Text style={styles.partialSub}>1 cycle</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => handleAddOps(activeDerived.remainingOpsInPass)}
                  style={styles.primaryAddBtn}
                >
                  <Text style={styles.primaryAddTitle}>
                    {activeRun.opsInCurrentPass === 0
                      ? '✓ Full Box Round (+50 ops)'
                      : `✓ Finish Round (+${activeDerived.remainingOpsInPass} remaining)`}
                  </Text>
                  <Text style={styles.primaryAddSub}>
                    All 25 tips mounted &amp; returned cleanly
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <View style={styles.partialRow}>
                  <Pressable
                    onPress={() => handleAddOps(activeDerived.rowOpsToAdd)}
                    style={[styles.partialBtn, styles.partialRowBtn]}
                  >
                    <Text style={styles.partialRowVal}>
                      +Row {activeDerived.rowStep.rowNumber} (+{activeDerived.rowOpsToAdd})
                    </Text>
                    <Text style={styles.partialSub}>
                      {activeDerived.rowStep.rowNumber === 4 ? 'Row 4 = 7 tips' : '6 tips'}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleAddOps(5)}
                    style={styles.partialBtn}
                  >
                    <Text style={styles.partialVal}>+5 ops</Text>
                    <Text style={styles.partialSub}>Partial</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleAddOps(1)}
                    style={styles.partialBtn}
                  >
                    <Text style={styles.partialVal}>+1 op</Text>
                    <Text style={styles.partialSub}>Single tip</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => handleAddOps(activeDerived.remainingOpsInPass)}
                  style={styles.primaryAddBtn}
                >
                  <Text style={styles.primaryAddTitle}>
                    {activeRun.opsInCurrentPass === 0
                      ? '✓ Clean Pass (+25)'
                      : `✓ Finish Pass (+${activeDerived.remainingOpsInPass} remaining)`}
                  </Text>
                  <Text style={styles.primaryAddSub}>
                    {activeRun.direction === 'box_to_target'
                      ? `Flips to ${STATION_CONFIG[activeRun.station].toBoxLabel}`
                      : `Refills Box • Flips to ${STATION_CONFIG[activeRun.station].toTargetLabel}`}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      ) : subTab === 'run' ? (
        /* ============================================================ */
        /* NEW RUN SETUP SCREEN                                         */
        /* ============================================================ */
        <View style={styles.setupCard}>
          <Text style={styles.setupTitle}>Start Transfer Practice</Text>
          <Text style={styles.setupSubtitle}>
            Independent 25-tip training mode (4×6 box + slot #25 right of 4F).
          </Text>

          {/* Station Cards with Mini SVGs */}
          <Text style={styles.fieldLabel}>Select Station</Text>
          <View style={styles.stationGrid}>
            {STATION_LIST.map((st) => {
              const cfg = STATION_CONFIG[st];
              const active = setupStation === st;
              return (
                <Pressable
                  key={st}
                  onPress={() => setSetupStation(st)}
                  style={[
                    styles.stationOption,
                    active && {
                      borderColor: cfg.accent,
                      backgroundColor: 'rgba(56, 189, 248, 0.1)',
                    },
                  ]}
                >
                  <View style={styles.stationSvgWrap}>
                    {st === 'glass_stage' && <GlassStageSvg onStageCount={12} />}
                    {st === 'sem_stage' && <SemStageSvg onStageCount={25} />}
                    {st === 'cantilever_holder' && <CantileverHolderSvg />}
                  </View>
                  <Text style={styles.stationOptTitle}>{cfg.label}</Text>
                  <Text style={styles.stationOptGoal}>
                    Goal: {cfg.goalAvgInARow} avg
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Attempt # + Target Ops */}
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Attempt #</Text>
              <TextInput
                value={setupAttemptText}
                onChangeText={setSetupAttemptText}
                keyboardType="number-pad"
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Target Ops (Optional)</Text>
              <TextInput
                value={setupTargetText}
                onChangeText={setSetupTargetText}
                keyboardType="number-pad"
                placeholder="Blank = open-ended"
                placeholderTextColor={THEME.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          {/* Date + Time (HH:MM) */}
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Date (YYYY-MM-DD)</Text>
              <TextInput
                value={setupDate}
                onChangeText={setSetupDate}
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Start Time (HH:MM)</Text>
              <TextInput
                value={setupTime}
                onChangeText={setSetupTime}
                placeholder="16:38"
                placeholderTextColor={THEME.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          <Pressable onPress={startNewRun} style={styles.startBtn}>
            <Text style={styles.startBtnText}>▶ Start Practice Run</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setEditingSavedRun(null);
              setManualDefaultStation(setupStation);
              setManualModalOpen(true);
            }}
            style={styles.archivalSecondaryBtn}
          >
            <Text style={styles.archivalSecondaryText}>
              + Log Past / Archival Run Instead
            </Text>
          </Pressable>
        </View>
      ) : (
        /* ============================================================ */
        /* STATS & HISTORY DASHBOARD                                    */
        /* ============================================================ */
        <PracticeStatsView
          runs={state.runs}
          onOpenLogPastRun={(st) => {
            setEditingSavedRun(null);
            setManualDefaultStation(st);
            setManualModalOpen(true);
          }}
          onEditRun={(run) => {
            setEditingSavedRun(run);
            setManualDefaultStation(run.station);
            setManualModalOpen(true);
          }}
        />
      )}

      {/* Modals for Active Run */}
      {activeRun && activeDerived && (
        <>
          <PracticeMistakeModal
            visible={mistakeModalOpen}
            station={activeRun.station}
            defaultDirection={activeRun.direction}
            defaultSlotNumber={mistakeModalSlot}
            passBaseOps={activeDerived.passBaseOps}
            currentTotalOps={activeRun.totalOps}
            onClose={() => setMistakeModalOpen(false)}
            onConfirm={handleConfirmMistake}
          />

          <PracticeFinishModal
            visible={finishModalOpen}
            attemptNumber={activeRun.attemptNumber}
            station={activeRun.station}
            date={activeRun.date}
            time={activeRun.time}
            totalOps={activeRun.totalOps}
            mistakeCount={activeRun.mistakes.length}
            durationSeconds={elapsedSeconds}
            onKeepPracticing={() => setFinishModalOpen(false)}
            onConfirmSave={handleFinishAndSave}
            onDiscard={handleDiscardRun}
          />

          <EditLiveRunModal
            visible={editLiveModalOpen}
            station={activeRun.station}
            attemptNumber={activeRun.attemptNumber}
            date={activeRun.date}
            time={activeRun.time}
            totalOps={activeRun.totalOps}
            targetOps={activeRun.targetOps}
            direction={activeRun.direction}
            onClose={() => setEditLiveModalOpen(false)}
            onApply={handleApplyLiveEdit}
          />
        </>
      )}

      {/* Modal for Archival Entry / Editing Saved Runs */}
      <ManualRunModal
        visible={manualModalOpen}
        editingRun={editingSavedRun}
        defaultStation={manualDefaultStation}
        getSuggestedAttemptNumber={getNextAttemptNumber}
        onClose={() => {
          setManualModalOpen(false);
          setEditingSavedRun(null);
        }}
        onSave={(data) => {
          if (editingSavedRun) {
            updateRun(editingSavedRun.id, data);
          } else {
            addRun(data);
          }
        }}
        onDelete={(runId) => deleteRun(runId)}
      />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 38,
    gap: 12,
  },
  subTabBar: {
    width: '100%',
    maxWidth: 620,
    flexDirection: 'row',
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 11,
    padding: 4,
    gap: 4,
  },
  subTabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  subTabBtnActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  subTabText: {
    color: THEME.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  subTabTextActive: {
    color: '#7DD3FC',
  },
  setupCard: {
    width: '100%',
    maxWidth: 620,
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 16,
    padding: 16,
  },
  setupTitle: {
    color: THEME.textPrimary,
    fontSize: 18,
    fontWeight: '900',
  },
  setupSubtitle: {
    color: THEME.textSecondary,
    fontSize: 12,
    marginTop: 3,
    marginBottom: 8,
  },
  fieldLabel: {
    color: THEME.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 12,
    marginBottom: 6,
  },
  stationGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  stationOption: {
    flex: 1,
    backgroundColor: '#090C10',
    borderWidth: 1.5,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  stationSvgWrap: {
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stationOptTitle: {
    color: THEME.textPrimary,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 4,
  },
  stationOptGoal: {
    color: THEME.textMuted,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
    color: THEME.textPrimary,
    fontSize: 14,
  },
  startBtn: {
    marginTop: 18,
    backgroundColor: '#16A34A',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  startBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  archivalSecondaryBtn: {
    marginTop: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  archivalSecondaryText: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
  },
  liveContainer: {
    width: '100%',
    maxWidth: 620,
    gap: 12,
  },
  liveHeaderCard: {
    backgroundColor: '#131820',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  liveHeaderTitle: {
    fontSize: 14,
    fontWeight: '900',
  },
  liveHeaderMeta: {
    color: THEME.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
  editTag: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  liveHeaderRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  timerPill: {
    backgroundColor: '#090C10',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  timerText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '800',
  },
  opsBigCounter: {
    color: '#4ADE80',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'right',
  },
  opsTargetSuffix: {
    color: THEME.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  passMeta: {
    color: THEME.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'right',
  },
  topSafetyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 2,
  },
  undoBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: '#334155',
  },
  undoBtnText: {
    color: THEME.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  logMistakeBtn: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    borderWidth: 1,
    borderColor: 'rgba(252, 165, 165, 0.45)',
    alignItems: 'center',
  },
  logMistakeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  finishBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0369A1',
    borderWidth: 1,
    borderColor: 'rgba(125, 211, 252, 0.4)',
  },
  finishBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  mistakesStrip: {
    gap: 6,
  },
  mistakePillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  mistakePillText: {
    flex: 1,
    color: '#FECACA',
    fontSize: 11,
    fontWeight: '700',
  },
  mistakeRemoveBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  mistakeRemoveText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '900',
  },
  bottomThumbZone: {
    marginTop: 6,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    gap: 12,
  },
  partialRow: {
    flexDirection: 'row',
    gap: 10,
  },
  partialBtn: {
    flex: 1,
    backgroundColor: THEME.surfaceElevated,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  partialRowBtn: {
    borderColor: 'rgba(74, 222, 128, 0.5)',
  },
  partialRowVal: {
    color: '#86EFAC',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  partialVal: {
    color: THEME.textPrimary,
    fontSize: 14,
    fontWeight: '900',
  },
  partialSub: {
    color: THEME.textMuted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  primaryAddBtn: {
    backgroundColor: '#16A34A',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryAddTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  primaryAddSub: {
    color: '#DCFCE7',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
});
