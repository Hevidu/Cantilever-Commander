import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { BoxState, SlotId } from '../types/cantilever';
import { ALL_SLOT_IDS, createEmptySlots } from '../constants/cantilever';

const STORAGE_KEY = '@cantilever_commander_box_v1';

export function getInitialBoxState(): BoxState {
  return {
    slots: createEmptySlots(),
    archive: [],
  };
}

export async function loadBoxState(): Promise<BoxState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialBoxState();
    const parsed = JSON.parse(raw) as Partial<BoxState>;
    const slots = createEmptySlots() as Record<SlotId, BoxState['slots'][SlotId]>;
    if (parsed.slots) {
      for (const id of ALL_SLOT_IDS) {
        slots[id] = parsed.slots[id] ?? null;
      }
    }
    return {
      slots,
      archive: Array.isArray(parsed.archive) ? parsed.archive : [],
    };
  } catch (err) {
    console.warn('Failed to load box state:', err);
    return getInitialBoxState();
  }
}

export async function saveBoxState(state: BoxState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save box state:', err);
  }
}

/**
 * Persist a picked image URI on native devices into the app document directory
 * when possible; on web (or if filesystem copy isn't available), keeps the URI directly.
 */
export async function persistTipImageUri(sourceUri: string, kind: 'SEM' | 'AFM'): Promise<string> {
  if (Platform.OS === 'web') {
    return sourceUri;
  }
  try {
    // Dynamically import expo-file-system so web/bundled environments never break
    const FileSystem = await import('expo-file-system');
    if (FileSystem.Directory && FileSystem.File && FileSystem.Paths) {
      const imagesDir = new FileSystem.Directory(FileSystem.Paths.document, 'cantilever_images');
      if (!imagesDir.exists) {
        imagesDir.create();
      }
      const extMatch = sourceUri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
      const ext = extMatch ? extMatch[1] : 'png';
      const destFile = new FileSystem.File(
        imagesDir,
        `${kind.toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`
      );
      const srcFile = new FileSystem.File(sourceUri);
      srcFile.copy(destFile);
      return destFile.uri;
    }
  } catch (err) {
    console.warn('Image copy fallback to source URI:', err);
  }
  return sourceUri;
}
