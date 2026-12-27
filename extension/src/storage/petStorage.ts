export type PetAnimal = 'cat' | 'bunny' | 'fox';
export type PetMovementMode = 'roaming' | 'stationary';

export interface PetPreferences {
  animal: PetAnimal;
  enabled: boolean;
  movementMode: PetMovementMode;
}

export const PET_PREFS_STORAGE_KEY = 'toodle_pet_prefs';

export const DEFAULT_PET_PREFERENCES: PetPreferences = {
  animal: 'cat',
  enabled: true,
  movementMode: 'roaming',
};

const VALID_ANIMALS = new Set<PetAnimal>(['cat', 'bunny', 'fox']);
const VALID_MODES = new Set<PetMovementMode>(['roaming', 'stationary']);

export function normalizePetPreferences(raw: unknown): PetPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PET_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;
  const animal =
    typeof obj.animal === 'string' && VALID_ANIMALS.has(obj.animal as PetAnimal)
      ? (obj.animal as PetAnimal)
      : DEFAULT_PET_PREFERENCES.animal;
  const enabled =
    typeof obj.enabled === 'boolean'
      ? obj.enabled
      : DEFAULT_PET_PREFERENCES.enabled;
  const movementMode =
    typeof obj.movementMode === 'string' &&
    VALID_MODES.has(obj.movementMode as PetMovementMode)
      ? (obj.movementMode as PetMovementMode)
      : DEFAULT_PET_PREFERENCES.movementMode;

  return { animal, enabled, movementMode };
}

function hasChromeStorage(): boolean {
  return Boolean(globalThis.chrome?.storage?.local);
}

export async function getPetPreferences(): Promise<PetPreferences> {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      globalThis.chrome!.storage!.local.get([PET_PREFS_STORAGE_KEY], (result) => {
        resolve(normalizePetPreferences(result[PET_PREFS_STORAGE_KEY]));
      });
    });
  }

  try {
    const raw = localStorage.getItem(PET_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PET_PREFERENCES };
    return normalizePetPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PET_PREFERENCES };
  }
}

export async function savePetPreferences(
  prefs: PetPreferences,
): Promise<PetPreferences> {
  const normalized = normalizePetPreferences(prefs);
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      globalThis.chrome!.storage!.local.set(
        { [PET_PREFS_STORAGE_KEY]: normalized },
        () => resolve(normalized),
      );
    });
  }

  try {
    localStorage.setItem(PET_PREFS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore quota errors in fallback mode
  }
  return normalized;
}

export function subscribeToPetPreferences(
  onChange: (prefs: PetPreferences) => void,
): () => void {
  if (hasChromeStorage() && globalThis.chrome?.storage?.onChanged) {
    const listener = (
      changes: Record<string, { newValue?: unknown }>,
      areaName: string,
    ) => {
      if (areaName !== 'local') return;
      if (PET_PREFS_STORAGE_KEY in changes) {
        onChange(normalizePetPreferences(changes[PET_PREFS_STORAGE_KEY].newValue));
      }
    };
    globalThis.chrome.storage.onChanged.addListener(listener);
    return () => {
      globalThis.chrome?.storage?.onChanged.removeListener(listener);
    };
  }

  const listener = (event: StorageEvent) => {
    if (event.key !== PET_PREFS_STORAGE_KEY) return;
    try {
      const parsed = event.newValue ? JSON.parse(event.newValue) : null;
      onChange(normalizePetPreferences(parsed));
    } catch {
      onChange({ ...DEFAULT_PET_PREFERENCES });
    }
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}
