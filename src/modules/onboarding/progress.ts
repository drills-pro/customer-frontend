import { StageState, type ProjectListItem, type Stage, type StageId } from '@/modules/projects';
import { GUIDE_STEPS, GuideStep } from '@/modules/onboarding/constants';

export interface GuideItem {
  id: GuideStep;
  state: StageState;
}

/** The checklist from what exists: the workspace is there (a head start), a project or not, and that project's stages. */
export function guideItems(stages: Record<StageId, Stage> | null): GuideItem[] {
  const state = (id: GuideStep): StageState => {
    if (id === GuideStep.Workspace) return StageState.Done;
    if (id === GuideStep.Project) return stages ? StageState.Done : StageState.Todo;
    return stages ? stages[id].state : StageState.Todo;
  };
  return GUIDE_STEPS.map((id) => ({ id, state: state(id) }));
}

/** The first step not done yet, or undefined once all are. */
export const currentStep = (items: GuideItem[]) => items.find((item) => item.state !== StageState.Done)?.id;

/** The project the checklist follows: the furthest along by the list's counts (when the server sends them), else the first. */
export function focusProject(projects: ProjectListItem[]): ProjectListItem | undefined {
  return projects.find((p) => (p.deployments ?? 0) > 0) ?? projects.find((p) => (p.datasets ?? 0) > 0) ?? projects[0];
}
