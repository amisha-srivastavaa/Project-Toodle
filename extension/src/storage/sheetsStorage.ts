export const SHEET_PROGRESS_STORAGE_KEY = 'toodle_sheet_completed';

function hasChromeStorage(): boolean {
  return Boolean(globalThis.chrome?.storage?.local);
}

export async function getCompletedSheetIds(): Promise<string[]> {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      globalThis.chrome!.storage!.local.get(
        [SHEET_PROGRESS_STORAGE_KEY],
        (result) => {
          const val = result[SHEET_PROGRESS_STORAGE_KEY];
          resolve(Array.isArray(val) ? (val as string[]) : []);
        },
      );
    });
  }

  try {
    const raw = localStorage.getItem(SHEET_PROGRESS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export async function saveCompletedSheetIds(ids: string[]): Promise<void> {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      globalThis.chrome!.storage!.local.set(
        { [SHEET_PROGRESS_STORAGE_KEY]: ids },
        () => resolve(),
      );
    });
  }

  try {
    localStorage.setItem(SHEET_PROGRESS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore quota errors
  }
}

export async function toggleCompletedSheetId(
  problemId: string,
): Promise<string[]> {
  const current = await getCompletedSheetIds();
  const set = new Set(current);
  if (set.has(problemId)) {
    set.delete(problemId);
  } else {
    set.add(problemId);
  }
  const next = Array.from(set);
  await saveCompletedSheetIds(next);
  return next;
}

export function subscribeToSheetChanges(
  onChange: (ids: string[]) => void,
): () => void {
  if (hasChromeStorage() && globalThis.chrome?.storage?.onChanged) {
    const listener = (
      changes: Record<string, { newValue?: unknown }>,
      areaName: string,
    ) => {
      if (areaName !== 'local') return;
      if (SHEET_PROGRESS_STORAGE_KEY in changes) {
        const nextVal = changes[SHEET_PROGRESS_STORAGE_KEY].newValue;
        onChange(Array.isArray(nextVal) ? (nextVal as string[]) : []);
      }
    };
    globalThis.chrome.storage.onChanged.addListener(listener);
    return () => {
      globalThis.chrome?.storage?.onChanged.removeListener(listener);
    };
  }

  const listener = (event: StorageEvent) => {
    if (event.key !== SHEET_PROGRESS_STORAGE_KEY) return;
    try {
      const parsed = event.newValue ? JSON.parse(event.newValue) : [];
      onChange(Array.isArray(parsed) ? (parsed as string[]) : []);
    } catch {
      onChange([]);
    }
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}
