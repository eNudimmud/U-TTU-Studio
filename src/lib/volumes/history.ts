// Undo and redo for a scene. A drag is one entry: the first sample is pushed, and later samples of the same gesture replace it.

export interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

export function historyOf<T>(present: T): History<T> {
  return { past: [], present, future: [] };
}

function same<T>(a: T, b: T): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function historyPush<T>(history: History<T>, next: T, cap = 100): History<T> {
  if (same(history.present, next)) return history;
  const past = [...history.past, history.present];
  while (past.length > cap) past.shift();
  return { past, present: next, future: [] };
}

/** Fold another sample of the current gesture into the entry that was just pushed. */
export function historyCoalesce<T>(history: History<T>, next: T, cap = 100): History<T> {
  if (history.past.length === 0) return historyPush(history, next, cap);
  if (same(history.present, next)) return { ...history, future: [] };
  return { past: history.past, present: next, future: [] };
}

export function historyUndo<T>(history: History<T>): History<T> | null {
  const previous = history.past.at(-1);
  if (previous === undefined) return null;
  return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] };
}

export function historyRedo<T>(history: History<T>): History<T> | null {
  const next = history.future[0];
  if (next === undefined) return null;
  return { past: [...history.past, history.present], present: next, future: history.future.slice(1) };
}
