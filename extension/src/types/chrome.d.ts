export {};

interface ChromeStorageArea {
  get: (
    keys: string | string[] | null,
    callback: (items: Record<string, unknown>) => void,
  ) => void;
  set: (items: Record<string, unknown>, callback?: () => void) => void;
  remove: (keys: string | string[], callback?: () => void) => void;
}

interface ChromeStorageChange {
  oldValue?: unknown;
  newValue?: unknown;
}

interface ChromeAPI {
  storage?: {
    local: ChromeStorageArea;
    onChanged: {
      addListener: (
        callback: (
          changes: Record<string, ChromeStorageChange>,
          areaName: string,
        ) => void,
      ) => void;
      removeListener: (
        callback: (
          changes: Record<string, ChromeStorageChange>,
          areaName: string,
        ) => void,
      ) => void;
    };
  };
  tabs?: {
    create: (createProperties: { url: string }, callback?: () => void) => void;
  };
  runtime?: {
    getURL: (path: string) => string;
    lastError?: { message?: string };
  };
}

declare global {
  var chrome: ChromeAPI | undefined;
}
