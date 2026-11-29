import { emptyData, validateData } from '../index';
import type { HabitLedgerData } from '../index';

const KEY = 'habitledger.data.v1';

export function loadData(): HabitLedgerData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw);
    if (validateData(parsed)) return parsed;
    return emptyData();
  } catch {
    return emptyData();
  }
}

export function saveData(d: HabitLedgerData): void {
  localStorage.setItem(KEY, JSON.stringify(d));
}

export function clearData(): void {
  localStorage.removeItem(KEY);
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
