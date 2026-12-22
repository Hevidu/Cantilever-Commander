import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Share } from 'react-native';
import { PracticeRun, PracticeState } from '../types/practice';
import { buildPracticeCsv, buildPracticeJson } from '../constants/practice';

const PRACTICE_STORAGE_KEY = '@cantilever_commander_practice_v1';

export function getInitialPracticeState(): PracticeState {
  return { runs: [] };
}

export async function loadPracticeState(): Promise<PracticeState> {
  try {
    const raw = await AsyncStorage.getItem(PRACTICE_STORAGE_KEY);
    if (!raw) return getInitialPracticeState();
    const parsed = JSON.parse(raw) as Partial<PracticeState>;
    return {
      runs: Array.isArray(parsed.runs) ? parsed.runs : [],
    };
  } catch (err) {
    console.warn('Failed to load practice state:', err);
    return getInitialPracticeState();
  }
}

export async function savePracticeState(state: PracticeState): Promise<void> {
  try {
    await AsyncStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save practice state:', err);
  }
}

/**
 * Exports practice data as CSV or JSON.
 * - On Web: triggers a direct file download (.csv / .json).
 * - On Android/iOS: opens the native Share sheet (works via Drive, Email, Files, etc.)
 *   with zero extra native modules required.
 */
export async function exportPracticeData(
  runs: PracticeRun[],
  format: 'csv' | 'json'
): Promise<boolean> {
  const content =
    format === 'csv' ? buildPracticeCsv(runs) : buildPracticeJson(runs);
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `cantilever_practice_${stamp}.${format}`;

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const mime = format === 'csv' ? 'text/csv;charset=utf-8;' : 'application/json;charset=utf-8;';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  }

  try {
    await Share.share({
      title: filename,
      message: content,
    });
    return true;
  } catch (err) {
    console.warn('Export share failed:', err);
    return false;
  }
}
