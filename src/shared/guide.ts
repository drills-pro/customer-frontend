import { useSyncExternalStore } from 'react';

/** The workspaces whose Getting started guide this browser has hidden, as a JSON array of ids. */
export const GUIDE_HIDDEN_KEY = 'drills-guide-hidden';

const listeners = new Set<() => void>();

function readStored(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(GUIDE_HIDDEN_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** Kept in memory too, so hiding still works for this visit when storage is blocked (private mode). */
let hiddenIds = readStored();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Hides or shows the guide for one workspace in this browser; every reader re-renders. */
export function setGuideHidden(workspaceId: string, hidden: boolean) {
  const rest = hiddenIds.filter((id) => id !== workspaceId);
  hiddenIds = hidden ? [...rest, workspaceId] : rest;
  try {
    localStorage.setItem(GUIDE_HIDDEN_KEY, JSON.stringify(hiddenIds));
  } catch {
    // Storage blocked: the choice lasts until the page reloads.
  }
  listeners.forEach((listener) => listener());
}

/** Whether this browser hid the workspace's guide. */
export function useGuideHidden(workspaceId: string) {
  return useSyncExternalStore(subscribe, () => hiddenIds.includes(workspaceId));
}
