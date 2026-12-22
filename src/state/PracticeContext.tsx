import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { PracticeRun, PracticeState, PracticeStation } from '../types/practice';
import {
  getInitialPracticeState,
  loadPracticeState,
  savePracticeState,
} from '../storage/practiceStorage';
import { generateId } from '../constants/cantilever';

interface PracticeContextValue {
  state: PracticeState;
  isLoaded: boolean;
  getNextAttemptNumber: (station?: PracticeStation) => number;
  addRun: (
    run: Omit<PracticeRun, 'id' | 'createdAt' | 'updatedAt'>
  ) => PracticeRun;
  updateRun: (runId: string, updated: Partial<Omit<PracticeRun, 'id' | 'createdAt'>>) => void;
  deleteRun: (runId: string) => void;
}

const PracticeContext = createContext<PracticeContextValue | null>(null);

function sortRunsNewestFirst(runs: PracticeRun[]): PracticeRun[] {
  return [...runs].sort((a, b) => {
    if (b.attemptNumber !== a.attemptNumber) {
      return b.attemptNumber - a.attemptNumber;
    }
    const keyA = `${a.date} ${a.time}`;
    const keyB = `${b.date} ${b.time}`;
    return keyB.localeCompare(keyA);
  });
}

export function PracticeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PracticeState>(getInitialPracticeState);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    loadPracticeState().then((loaded) => {
      if (active) {
        setState({ runs: sortRunsNewestFirst(loaded.runs) });
        setIsLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const commit = useCallback((updater: (prev: PracticeState) => PracticeState) => {
    setState((prev) => {
      const next = updater(prev);
      const sorted = { runs: sortRunsNewestFirst(next.runs) };
      savePracticeState(sorted);
      return sorted;
    });
  }, []);

  const getNextAttemptNumber = useCallback(
    (station?: PracticeStation): number => {
      const relevant = station
        ? state.runs.filter((r) => r.station === station)
        : state.runs;
      if (relevant.length === 0) return 1;
      const maxNum = relevant.reduce(
        (max, r) => (r.attemptNumber > max ? r.attemptNumber : max),
        0
      );
      return maxNum + 1;
    },
    [state.runs]
  );

  const addRun = useCallback(
    (runData: Omit<PracticeRun, 'id' | 'createdAt' | 'updatedAt'>): PracticeRun => {
      const now = new Date().toISOString();
      const created: PracticeRun = {
        ...runData,
        id: generateId('run'),
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({
        runs: [created, ...prev.runs],
      }));
      return created;
    },
    [commit]
  );

  const updateRun = useCallback(
    (runId: string, updated: Partial<Omit<PracticeRun, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        runs: prev.runs.map((r) =>
          r.id === runId ? { ...r, ...updated, updatedAt: now } : r
        ),
      }));
    },
    [commit]
  );

  const deleteRun = useCallback(
    (runId: string) => {
      commit((prev) => ({
        runs: prev.runs.filter((r) => r.id !== runId),
      }));
    },
    [commit]
  );

  return (
    <PracticeContext.Provider
      value={{
        state,
        isLoaded,
        getNextAttemptNumber,
        addRun,
        updateRun,
        deleteRun,
      }}
    >
      {children}
    </PracticeContext.Provider>
  );
}

export function usePractice(): PracticeContextValue {
  const ctx = useContext(PracticeContext);
  if (!ctx) {
    throw new Error('usePractice must be used inside PracticeProvider');
  }
  return ctx;
}
