export type PracticeStation = 'glass_stage' | 'sem_stage' | 'cantilever_holder';

export type TransferDirection = 'box_to_target' | 'target_to_box';

export type MistakeTag =
  | 'dropped'
  | 'tweezers_slip'
  | 'moved_too_fast'
  | 'flipped'
  | 'touched_beam'
  | 'missed_slot'
  | 'other';

export interface PracticeMistake {
  id: string;
  opNumber: number; // 1-based overall operation number in the run
  slotNumber?: number; // 1..25 (where 25 is right of 4F)
  direction: TransferDirection;
  tag: MistakeTag;
  note: string;
}

export interface PracticeRun {
  id: string;
  attemptNumber: number;
  station: PracticeStation;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h, e.g., 16:38)
  targetOps?: number; // editable target (default 200), undefined = open-ended
  totalOps: number;
  durationSeconds?: number; // undefined for untimed archival runs
  mistakes: PracticeMistake[];
  notes?: string;
  isArchival?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PracticeState {
  runs: PracticeRun[];
}

export interface StationStats {
  totalRuns: number;
  totalOps: number;
  totalMistakes: number;
  avgOpsBeforeMistake: number | null; // totalOps / totalMistakes (or totalOps if 0 mistakes)
  avgOpsToFirstMistake: number | null;
  longestCleanStreak: number;
  accuracyPercent: number | null;
  avgSecondsPerOp: number | null; // timed runs only
  boxToTargetMistakes: number;
  targetToBoxMistakes: number;
  mistakeTagCounts: { tag: MistakeTag; label: string; count: number }[];
  goalAvgInARow: number | null;
}
