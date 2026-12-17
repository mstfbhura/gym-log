// Saved data lives in this browser's local storage, under the same key and in
// the same shape as the original offline page, so existing data carries over.

import {createContext, useCallback, useContext, useMemo, useRef, useSyncExternalStore, type ReactNode} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {useToast} from '@astryxdesign/core/Toast';
import {norm} from './logic';
import {today} from './dates';
import type {AppData, Day} from './types';

const LS = 'gymlog.v1';

function load(): AppData {
  const S: AppData = {P: null, D: {}, PH: [], CO: []};
  try {
    const o = JSON.parse(localStorage.getItem(LS) || '{}');
    S.P = o.P || null;
    S.D = o.D || {};
    S.PH = Array.isArray(o.PH) ? o.PH : [];
    S.CO = Array.isArray(o.CO) ? o.CO : [];
    for (const k in S.D) norm(S.D[k]);
  } catch {
    // Unreadable data: start empty rather than break the app.
  }
  return S;
}

let data: AppData = load();
let version = 0;
const listeners = new Set<() => void>();
let onSaveError: (() => void) | null = null;

function persist() {
  try {
    localStorage.setItem(LS, JSON.stringify({P: data.P, D: data.D, PH: data.PH, CO: data.CO}));
  } catch {
    onSaveError?.();
  }
}

function commit(next: AppData) {
  data = next;
  version++;
  persist();
  listeners.forEach(l => l());
}

// Another tab saved: pick its data up.
if (typeof window !== 'undefined')
  window.addEventListener('storage', e => {
    if (e.key === LS) {
      data = load();
      version++;
      listeners.forEach(l => l());
    }
  });

type Ctx = {
  S: AppData;
  /** Change the data. The draft is a deep copy, so mutate it freely. */
  update: (fn: (draft: AppData) => void) => void;
  /** Change the data and show a toast whose Undo restores the data before the change. */
  updateWithUndo: (fn: (draft: AppData) => void, message: string) => void;
  /** Get or create a day on a draft. */
  dayOf: (draft: AppData, k: string) => Day;
  replaceAll: (next: AppData) => void;
  toast: (message: string) => void;
  /** The day being viewed. */
  cur: string;
  setCur: (k: string) => void;
};

const StoreContext = createContext<Ctx | null>(null);

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

let curDay = today();
const curListeners = new Set<() => void>();
const setCurDay = (k: string) => {
  curDay = k;
  curListeners.forEach(l => l());
};
const subscribeCur = (l: () => void) => {
  curListeners.add(l);
  return () => curListeners.delete(l);
};

export function StoreProvider({children}: {children: ReactNode}) {
  const S = useSyncExternalStore(subscribe, () => data);
  const cur = useSyncExternalStore(subscribeCur, () => curDay);
  const showToast = useToast();
  const dismissRef = useRef<(() => void) | null>(null);

  const toast = useCallback(
    (message: string) => {
      dismissRef.current = showToast({body: message, uniqueID: 'fitcore', autoHideDuration: 2500});
    },
    [showToast],
  );
  onSaveError = () => showToast({body: 'Storage is full on this device, so the last change was not saved.', type: 'error'});

  const update = useCallback((fn: (draft: AppData) => void) => {
    const draft = structuredClone(data);
    fn(draft);
    commit(draft);
  }, []);

  const updateWithUndo = useCallback(
    (fn: (draft: AppData) => void, message: string) => {
      const before = data;
      update(fn);
      const after = version;
      const dismiss = showToast({
        body: message,
        uniqueID: 'fitcore',
        endContent: (
          <Button
            label="Undo"
            variant="ghost"
            onClick={() => {
              // Only undo if nothing else changed since.
              if (version === after) commit(before);
              dismiss();
            }}
          />
        ),
      });
    },
    [showToast, update],
  );

  const value = useMemo<Ctx>(
    () => ({
      S,
      update,
      updateWithUndo,
      dayOf: (draft, k) => draft.D[k] || (draft.D[k] = norm({kind: 'day', date: k})),
      replaceAll: next => commit(next),
      toast,
      cur,
      setCur: setCurDay,
    }),
    [S, update, updateWithUndo, toast, cur],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const c = useContext(StoreContext);
  if (!c) throw new Error('useStore must be used inside StoreProvider');
  return c;
}

/** Download all data as a JSON file. */
export function exportData() {
  const blob = new Blob([JSON.stringify({app: 'fitcore', v: 1, ...data})], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fitcore-backup-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Read a backup made by exportData. Throws if the file is not one. */
export async function readBackup(file: File): Promise<AppData> {
  const o = JSON.parse(await file.text());
  if (!o || typeof o !== 'object' || typeof o.D !== 'object') throw new Error('Not a FITCORE backup');
  const S: AppData = {P: o.P || null, D: o.D || {}, PH: Array.isArray(o.PH) ? o.PH : [], CO: Array.isArray(o.CO) ? o.CO : []};
  for (const k in S.D) norm(S.D[k]);
  return S;
}
