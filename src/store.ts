import { defaultState, sanitizeState, type State } from './logic';

const KEY = 'hasheten-state-v1';
export let state: State = load();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return sanitizeState(JSON.parse(raw));
  } catch { /* fall through to a fresh state */ }
  return defaultState(Date.now());
}
export function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
}
export function replaceState(s: State): void { state = s; save(); }
