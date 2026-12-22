export type TipType = 'AC7' | 'AC9' | 'AC10';

export type TipCondition = 'empty' | 'formed' | 'broken';

export type RowId = '1' | '2' | '3' | '4';
export type ColId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type SlotId = `${RowId}${ColId}`;

export type BrokenReasonKey =
  | 'tip_crash'
  | 'tweezers_slip'
  | 'ebd_failure'
  | 'contamination'
  | 'cantilever_snap'
  | 'other';

export type HistoryEventType =
  | 'created'
  | 'osmium_changed'
  | 'formed'
  | 'quality_changed'
  | 'deposition_date_changed'
  | 'image_added'
  | 'image_removed'
  | 'in_use_started'
  | 'in_use_ended'
  | 'comment'
  | 'broken'
  | 'broken_comment_edited'
  | 'restored';

export interface HistoryEntry {
  id: string;
  timestamp: string;
  type: HistoryEventType;
  summary: string;
  comment?: string;
}

export interface TipImage {
  id: string;
  uri: string;
  kind: 'SEM' | 'AFM';
  addedAt: string;
  fileName?: string;
}

export interface EmptyTraits {
  stockDate: string; // YYYY-MM-DD
  osmiumCoated: boolean;
}

export interface FormedTraits {
  qualityFactor: number; // 1 (poor) to 10 (excellent), default 5
  depositionDate: string; // YYYY-MM-DD, defaults to stockDate
  semImages: TipImage[];
  afmImages: TipImage[];
}

export interface BrokenTraits {
  reasonCategory: BrokenReasonKey;
  reason: string;
  comment: string;
  brokenAt: string;
}

export interface CantileverTip {
  id: string;
  slotId: SlotId;
  type: TipType;
  condition: TipCondition;
  inUse: boolean;
  createdAt: string;
  updatedAt: string;
  emptyTraits: EmptyTraits;
  formedTraits?: FormedTraits;
  brokenTraits?: BrokenTraits;
  history: HistoryEntry[];
}

export interface BoxState {
  slots: Record<SlotId, CantileverTip | null>;
  archive: CantileverTip[];
}
