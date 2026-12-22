import {
  BrokenReasonKey,
  CantileverTip,
  HistoryEntry,
  HistoryEventType,
  SlotId,
  TipImage,
  TipType,
} from '../types/cantilever';
import { generateId } from '../constants/cantilever';

function makeHistory(
  type: HistoryEventType,
  summary: string,
  comment?: string
): HistoryEntry {
  const trimmed = comment?.trim();
  return {
    id: generateId('hist'),
    timestamp: new Date().toISOString(),
    type,
    summary,
    ...(trimmed ? { comment: trimmed } : {}),
  };
}

export function createEmptyTip(params: {
  slotId: SlotId;
  type: TipType;
  stockDate: string;
  osmiumCoated?: boolean;
  comment?: string;
}): CantileverTip {
  const now = new Date().toISOString();
  const coated = params.osmiumCoated ?? false;
  const summary = `Added ${params.type} (Empty / No EBD) — Stock date: ${params.stockDate}, Osmium: ${
    coated ? 'Coated' : 'Not coated'
  }`;

  return {
    id: generateId('tip'),
    slotId: params.slotId,
    type: params.type,
    condition: 'empty',
    inUse: false,
    createdAt: now,
    updatedAt: now,
    emptyTraits: {
      stockDate: params.stockDate,
      osmiumCoated: coated,
    },
    history: [makeHistory('created', summary, params.comment)],
  };
}

export function setTipOsmiumCoated(
  tip: CantileverTip,
  osmiumCoated: boolean,
  comment?: string
): CantileverTip {
  if (tip.emptyTraits.osmiumCoated === osmiumCoated && !comment?.trim()) {
    return tip;
  }
  const now = new Date().toISOString();
  const entry = makeHistory(
    'osmium_changed',
    `Osmium coating set to ${osmiumCoated ? 'Coated' : 'Not coated'}`,
    comment
  );
  return {
    ...tip,
    updatedAt: now,
    emptyTraits: {
      ...tip.emptyTraits,
      osmiumCoated,
    },
    history: [entry, ...tip.history],
  };
}

export function markTipFormed(
  tip: CantileverTip,
  params: {
    qualityFactor?: number;
    depositionDate?: string;
    comment?: string;
  }
): CantileverTip {
  const now = new Date().toISOString();
  const qualityFactor = Math.min(10, Math.max(1, Math.round(params.qualityFactor ?? 5)));
  const depositionDate = params.depositionDate?.trim() || tip.emptyTraits.stockDate;

  const entry = makeHistory(
    'formed',
    `EBD formed — Quality: ${qualityFactor}/10, Deposition date: ${depositionDate}`,
    params.comment
  );

  return {
    ...tip,
    condition: 'formed',
    updatedAt: now,
    formedTraits: {
      qualityFactor,
      depositionDate,
      semImages: tip.formedTraits?.semImages ?? [],
      afmImages: tip.formedTraits?.afmImages ?? [],
    },
    history: [entry, ...tip.history],
  };
}

export function updateFormedTraits(
  tip: CantileverTip,
  params: {
    qualityFactor?: number;
    depositionDate?: string;
    comment?: string;
  }
): CantileverTip {
  if (!tip.formedTraits) return tip;
  const now = new Date().toISOString();
  const entries: HistoryEntry[] = [];

  let nextQuality = tip.formedTraits.qualityFactor;
  if (
    params.qualityFactor !== undefined &&
    params.qualityFactor !== tip.formedTraits.qualityFactor
  ) {
    nextQuality = Math.min(10, Math.max(1, Math.round(params.qualityFactor)));
    entries.push(
      makeHistory(
        'quality_changed',
        `Quality factor updated: ${tip.formedTraits.qualityFactor}/10 → ${nextQuality}/10`,
        params.comment
      )
    );
  }

  let nextDepDate = tip.formedTraits.depositionDate;
  if (
    params.depositionDate !== undefined &&
    params.depositionDate.trim() !== tip.formedTraits.depositionDate
  ) {
    nextDepDate = params.depositionDate.trim() || tip.emptyTraits.stockDate;
    entries.push(
      makeHistory(
        'deposition_date_changed',
        `Deposition date updated: ${tip.formedTraits.depositionDate} → ${nextDepDate}`,
        entries.length === 0 ? params.comment : undefined
      )
    );
  }

  if (entries.length === 0) return tip;

  return {
    ...tip,
    updatedAt: now,
    formedTraits: {
      ...tip.formedTraits,
      qualityFactor: nextQuality,
      depositionDate: nextDepDate,
    },
    history: [...entries, ...tip.history],
  };
}

export function appendTipImage(
  tip: CantileverTip,
  kind: 'SEM' | 'AFM',
  uri: string,
  fileName?: string
): CantileverTip {
  if (!tip.formedTraits) return tip;
  const now = new Date().toISOString();
  const image: TipImage = {
    id: generateId(kind.toLowerCase()),
    uri,
    kind,
    addedAt: now,
    fileName,
  };

  const entry = makeHistory(
    'image_added',
    `Attached ${kind} image${fileName ? ` (${fileName})` : ''}`
  );

  return {
    ...tip,
    updatedAt: now,
    formedTraits: {
      ...tip.formedTraits,
      semImages:
        kind === 'SEM'
          ? [...tip.formedTraits.semImages, image]
          : tip.formedTraits.semImages,
      afmImages:
        kind === 'AFM'
          ? [...tip.formedTraits.afmImages, image]
          : tip.formedTraits.afmImages,
    },
    history: [entry, ...tip.history],
  };
}

export function removeTipImage(
  tip: CantileverTip,
  kind: 'SEM' | 'AFM',
  imageId: string
): CantileverTip {
  if (!tip.formedTraits) return tip;
  const now = new Date().toISOString();
  const entry = makeHistory('image_removed', `Removed ${kind} image`);

  return {
    ...tip,
    updatedAt: now,
    formedTraits: {
      ...tip.formedTraits,
      semImages:
        kind === 'SEM'
          ? tip.formedTraits.semImages.filter((img) => img.id !== imageId)
          : tip.formedTraits.semImages,
      afmImages:
        kind === 'AFM'
          ? tip.formedTraits.afmImages.filter((img) => img.id !== imageId)
          : tip.formedTraits.afmImages,
    },
    history: [entry, ...tip.history],
  };
}

export function setTipInUse(
  tip: CantileverTip,
  inUse: boolean,
  comment?: string
): CantileverTip {
  if (tip.inUse === inUse) return tip;
  const now = new Date().toISOString();
  const entry = makeHistory(
    inUse ? 'in_use_started' : 'in_use_ended',
    inUse ? 'Mounted for use (In-Use)' : 'Returned to tip box (Idle)',
    comment
  );

  return {
    ...tip,
    inUse,
    updatedAt: now,
    history: [entry, ...tip.history],
  };
}

export function addTipComment(tip: CantileverTip, comment: string): CantileverTip {
  const trimmed = comment.trim();
  if (!trimmed) return tip;
  const now = new Date().toISOString();
  const entry = makeHistory('comment', 'Note added', trimmed);
  return {
    ...tip,
    updatedAt: now,
    history: [entry, ...tip.history],
  };
}

export function markTipBroken(
  tip: CantileverTip,
  params: {
    reasonCategory: BrokenReasonKey;
    reason: string;
    comment: string;
  }
): CantileverTip {
  const now = new Date().toISOString();
  const entry = makeHistory(
    'broken',
    `Marked Broken — Reason: ${params.reason}`,
    params.comment
  );

  return {
    ...tip,
    condition: 'broken',
    inUse: false,
    updatedAt: now,
    brokenTraits: {
      reasonCategory: params.reasonCategory,
      reason: params.reason,
      comment: params.comment.trim(),
      brokenAt: now,
    },
    history: [entry, ...tip.history],
  };
}

export function updateArchivedBrokenComment(
  tip: CantileverTip,
  newComment: string
): CantileverTip {
  if (!tip.brokenTraits) return tip;
  const trimmed = newComment.trim();
  if (!trimmed || trimmed === tip.brokenTraits.comment) return tip;
  const now = new Date().toISOString();
  const entry = makeHistory(
    'broken_comment_edited',
    'Updated breakage comment',
    trimmed
  );
  return {
    ...tip,
    updatedAt: now,
    brokenTraits: {
      ...tip.brokenTraits,
      comment: trimmed,
    },
    history: [entry, ...tip.history],
  };
}

export function restoreArchivedTip(tip: CantileverTip): CantileverTip {
  const now = new Date().toISOString();
  const restoredCondition = tip.formedTraits ? 'formed' : 'empty';
  const entry = makeHistory(
    'restored',
    `Restored from Broken Archive to slot ${tip.slotId} (${
      restoredCondition === 'formed' ? 'Formed / EBD' : 'Empty / No EBD'
    })`
  );
  const { brokenTraits: _removed, ...rest } = tip;
  return {
    ...rest,
    condition: restoredCondition,
    inUse: false,
    updatedAt: now,
    history: [entry, ...tip.history],
  };
}
