import { Briefcase, Building, CloudServer, Cpu, Database } from 'pixelarticons/react';
import type { PixelIcon } from '@/shared/ui/icons';

/** The Getting started checklist, in order; each id is also its `onboarding.step.*` key. */
export const GuideStep = {
  Workspace: 'workspace',
  Project: 'project',
  Data: 'data',
  Train: 'train',
  Deploy: 'deploy',
} as const;
export type GuideStep = (typeof GuideStep)[keyof typeof GuideStep];
export const GUIDE_STEPS: readonly GuideStep[] = [
  GuideStep.Workspace,
  GuideStep.Project,
  GuideStep.Data,
  GuideStep.Train,
  GuideStep.Deploy,
];

export const GUIDE_ICONS: Record<GuideStep, PixelIcon> = {
  [GuideStep.Workspace]: Building,
  [GuideStep.Project]: Briefcase,
  [GuideStep.Data]: Database,
  [GuideStep.Train]: Cpu,
  [GuideStep.Deploy]: CloudServer,
};

/** Bit's size on the finished checklist. */
export const DONE_BIT_SIZE = 128;
