import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  BoxState,
  BrokenReasonKey,
  CantileverTip,
  SlotId,
  TipType,
} from '../types/cantilever';
import { getInitialBoxState, loadBoxState, saveBoxState } from '../storage/boxStorage';
import {
  addTipComment,
  appendTipImage,
  createEmptyTip,
  markTipBroken,
  markTipFormed,
  removeTipImage,
  restoreArchivedTip,
  setTipInUse,
  setTipOsmiumCoated,
  updateArchivedBrokenComment,
  updateFormedTraits,
} from './boxActions';

interface BoxContextValue {
  state: BoxState;
  isLoaded: boolean;
  addEmptyTip: (params: {
    slotId: SlotId;
    type: TipType;
    stockDate: string;
    osmiumCoated?: boolean;
    comment?: string;
  }) => void;
  batchAddEmptyTips: (params: {
    slotIds: SlotId[];
    type: TipType;
    stockDate: string;
    osmiumCoated?: boolean;
    comment?: string;
  }) => void;
  batchSetOsmiumCoated: (slotIds: SlotId[], osmiumCoated: boolean, comment?: string) => void;
  batchMarkFormed: (params: {
    slotIds: SlotId[];
    qualityFactor: number;
    depositionDate?: string;
    comment?: string;
  }) => void;
  updateOsmium: (slotId: SlotId, osmiumCoated: boolean, comment?: string) => void;
  formTip: (
    slotId: SlotId,
    params: { qualityFactor: number; depositionDate: string; comment?: string }
  ) => void;
  editFormedTip: (
    slotId: SlotId,
    params: { qualityFactor?: number; depositionDate?: string; comment?: string }
  ) => void;
  attachImage: (slotId: SlotId, kind: 'SEM' | 'AFM', uri: string, fileName?: string) => void;
  deleteImage: (slotId: SlotId, kind: 'SEM' | 'AFM', imageId: string) => void;
  toggleInUse: (slotId: SlotId, inUse: boolean, comment?: string) => void;
  addComment: (slotId: SlotId, comment: string) => void;
  breakAndArchiveTip: (
    slotId: SlotId,
    params: { reasonCategory: BrokenReasonKey; reason: string; comment: string }
  ) => void;
  removeTipFromSlot: (slotId: SlotId) => void;
  updateArchiveComment: (tipId: string, comment: string) => void;
  addArchiveNote: (tipId: string, comment: string) => void;
  deleteArchivedTip: (tipId: string) => void;
  restoreArchivedTipToBox: (tipId: string) => boolean;
}

const BoxContext = createContext<BoxContextValue | null>(null);

export function BoxProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BoxState>(getInitialBoxState);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    loadBoxState().then((loaded) => {
      if (active) {
        setState(loaded);
        setIsLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const commit = useCallback((updater: (prev: BoxState) => BoxState) => {
    setState((prev) => {
      const next = updater(prev);
      saveBoxState(next);
      return next;
    });
  }, []);

  const updateSlotTip = useCallback(
    (slotId: SlotId, fn: (tip: CantileverTip) => CantileverTip) => {
      commit((prev) => {
        const existing = prev.slots[slotId];
        if (!existing) return prev;
        return {
          ...prev,
          slots: {
            ...prev.slots,
            [slotId]: fn(existing),
          },
        };
      });
    },
    [commit]
  );

  const addEmptyTip = useCallback(
    (params: {
      slotId: SlotId;
      type: TipType;
      stockDate: string;
      osmiumCoated?: boolean;
      comment?: string;
    }) => {
      commit((prev) => ({
        ...prev,
        slots: {
          ...prev.slots,
          [params.slotId]: createEmptyTip(params),
        },
      }));
    },
    [commit]
  );

  const batchAddEmptyTips = useCallback(
    (params: {
      slotIds: SlotId[];
      type: TipType;
      stockDate: string;
      osmiumCoated?: boolean;
      comment?: string;
    }) => {
      commit((prev) => {
        const nextSlots = { ...prev.slots };
        for (const slotId of params.slotIds) {
          if (!nextSlots[slotId]) {
            nextSlots[slotId] = createEmptyTip({
              slotId,
              type: params.type,
              stockDate: params.stockDate,
              osmiumCoated: params.osmiumCoated,
              comment: params.comment,
            });
          }
        }
        return { ...prev, slots: nextSlots };
      });
    },
    [commit]
  );

  const batchSetOsmiumCoated = useCallback(
    (slotIds: SlotId[], osmiumCoated: boolean, comment?: string) => {
      commit((prev) => {
        const nextSlots = { ...prev.slots };
        for (const slotId of slotIds) {
          const tip = nextSlots[slotId];
          if (tip && tip.condition === 'empty') {
            nextSlots[slotId] = setTipOsmiumCoated(tip, osmiumCoated, comment);
          }
        }
        return { ...prev, slots: nextSlots };
      });
    },
    [commit]
  );

  const batchMarkFormed = useCallback(
    (params: {
      slotIds: SlotId[];
      qualityFactor: number;
      depositionDate?: string;
      comment?: string;
    }) => {
      commit((prev) => {
        const nextSlots = { ...prev.slots };
        for (const slotId of params.slotIds) {
          const tip = nextSlots[slotId];
          if (tip && tip.condition === 'empty') {
            nextSlots[slotId] = markTipFormed(tip, {
              qualityFactor: params.qualityFactor,
              depositionDate: params.depositionDate || tip.emptyTraits.stockDate,
              comment: params.comment,
            });
          }
        }
        return { ...prev, slots: nextSlots };
      });
    },
    [commit]
  );

  const updateOsmium = useCallback(
    (slotId: SlotId, osmiumCoated: boolean, comment?: string) => {
      updateSlotTip(slotId, (tip) => setTipOsmiumCoated(tip, osmiumCoated, comment));
    },
    [updateSlotTip]
  );

  const formTip = useCallback(
    (
      slotId: SlotId,
      params: { qualityFactor: number; depositionDate: string; comment?: string }
    ) => {
      updateSlotTip(slotId, (tip) => markTipFormed(tip, params));
    },
    [updateSlotTip]
  );

  const editFormedTip = useCallback(
    (
      slotId: SlotId,
      params: { qualityFactor?: number; depositionDate?: string; comment?: string }
    ) => {
      updateSlotTip(slotId, (tip) => updateFormedTraits(tip, params));
    },
    [updateSlotTip]
  );

  const attachImage = useCallback(
    (slotId: SlotId, kind: 'SEM' | 'AFM', uri: string, fileName?: string) => {
      updateSlotTip(slotId, (tip) => appendTipImage(tip, kind, uri, fileName));
    },
    [updateSlotTip]
  );

  const deleteImage = useCallback(
    (slotId: SlotId, kind: 'SEM' | 'AFM', imageId: string) => {
      updateSlotTip(slotId, (tip) => removeTipImage(tip, kind, imageId));
    },
    [updateSlotTip]
  );

  const toggleInUse = useCallback(
    (slotId: SlotId, inUse: boolean, comment?: string) => {
      updateSlotTip(slotId, (tip) => setTipInUse(tip, inUse, comment));
    },
    [updateSlotTip]
  );

  const addComment = useCallback(
    (slotId: SlotId, comment: string) => {
      updateSlotTip(slotId, (tip) => addTipComment(tip, comment));
    },
    [updateSlotTip]
  );

  const breakAndArchiveTip = useCallback(
    (
      slotId: SlotId,
      params: { reasonCategory: BrokenReasonKey; reason: string; comment: string }
    ) => {
      commit((prev) => {
        const existing = prev.slots[slotId];
        if (!existing) return prev;
        const brokenTip = markTipBroken(existing, params);
        return {
          slots: {
            ...prev.slots,
            [slotId]: null,
          },
          archive: [brokenTip, ...prev.archive],
        };
      });
    },
    [commit]
  );

  const removeTipFromSlot = useCallback(
    (slotId: SlotId) => {
      commit((prev) => ({
        ...prev,
        slots: {
          ...prev.slots,
          [slotId]: null,
        },
      }));
    },
    [commit]
  );

  const updateArchiveComment = useCallback(
    (tipId: string, comment: string) => {
      commit((prev) => ({
        ...prev,
        archive: prev.archive.map((t) =>
          t.id === tipId ? updateArchivedBrokenComment(t, comment) : t
        ),
      }));
    },
    [commit]
  );

  const addArchiveNote = useCallback(
    (tipId: string, comment: string) => {
      commit((prev) => ({
        ...prev,
        archive: prev.archive.map((t) =>
          t.id === tipId ? addTipComment(t, comment) : t
        ),
      }));
    },
    [commit]
  );

  const deleteArchivedTip = useCallback(
    (tipId: string) => {
      commit((prev) => ({
        ...prev,
        archive: prev.archive.filter((t) => t.id !== tipId),
      }));
    },
    [commit]
  );

  const restoreArchivedTipToBox = useCallback(
    (tipId: string): boolean => {
      const target = state.archive.find((t) => t.id === tipId);
      if (!target || state.slots[target.slotId] !== null) {
        return false;
      }
      commit((prev) => {
        const found = prev.archive.find((t) => t.id === tipId);
        if (!found || prev.slots[found.slotId] !== null) return prev;
        const restored = restoreArchivedTip(found);
        return {
          slots: {
            ...prev.slots,
            [found.slotId]: restored,
          },
          archive: prev.archive.filter((t) => t.id !== tipId),
        };
      });
      return true;
    },
    [commit, state.archive, state.slots]
  );

  return (
    <BoxContext.Provider
      value={{
        state,
        isLoaded,
        addEmptyTip,
        batchAddEmptyTips,
        batchSetOsmiumCoated,
        batchMarkFormed,
        updateOsmium,
        formTip,
        editFormedTip,
        attachImage,
        deleteImage,
        toggleInUse,
        addComment,
        breakAndArchiveTip,
        removeTipFromSlot,
        updateArchiveComment,
        addArchiveNote,
        deleteArchivedTip,
        restoreArchivedTipToBox,
      }}
    >
      {children}
    </BoxContext.Provider>
  );
}

export function useBox(): BoxContextValue {
  const ctx = useContext(BoxContext);
  if (!ctx) {
    throw new Error('useBox must be used inside BoxProvider');
  }
  return ctx;
}
