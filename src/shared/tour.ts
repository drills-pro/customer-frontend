import { useSyncExternalStore } from 'react';
import type { TourStepDetails } from '@ark-ui/react/tour';

/** The attribute a tour step finds its target by. A control opts in with `{...tourTarget(TourTarget.X)}`. */
export const TOUR_ATTR = 'data-tour';

/** The controls a tour can point at, named once here and set on the control by the module that renders it. */
export const TourTarget = {
  NavProjects: 'nav-projects',
  ProjectsCreate: 'projects-create',
  ProjectTabDatasets: 'project-tab-datasets',
  ProjectTabTraining: 'project-tab-training',
  DatasetsImport: 'datasets-import',
  TrainingCreate: 'training-create',
  TrainingRuns: 'training-runs',
} as const;
export type TourTarget = (typeof TourTarget)[keyof typeof TourTarget];

/** Spread onto the control a tour points at. */
export const tourTarget = (name: TourTarget | undefined) => (name ? { [TOUR_ATTR]: name } : {});

/** The control on screen now, or null while it is not rendered or is hidden (a closed drawer, a phone layout). */
export function findTourTarget(name: TourTarget): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(`[${TOUR_ATTR}="${name}"]`);
  return el && el.getClientRects().length > 0 ? el : null;
}

export interface TourRequest {
  /** New on every start, so the host mounts a fresh tour even for the same steps. */
  id: number;
  steps: TourStepDetails[];
}

let current: TourRequest | null = null;
let seq = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function publish(next: TourRequest | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

/** Starts a tour from anywhere; the host in the shell shows it and keeps it across page changes. */
export const startTour = (steps: TourStepDetails[]) => publish(steps.length > 0 ? { id: ++seq, steps } : null);

/** Called by the host when the tour closes (finished, dismissed, or its target never showed up). */
export const endTour = () => publish(null);

export const useTourRequest = () => useSyncExternalStore(subscribe, () => current);
