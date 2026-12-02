import { useDeployments } from '@/modules/projects/api';
import type { StageId } from '@/modules/projects/constants';
import { dataStage, deployStage, trainStage, type Stage } from '@/modules/projects/pipeline';
import { useWorkspace } from '@/modules/workspaces';
import { useDatasetCount, useTrainingRuns } from '@/shared/api/overview';

export type PipelineStages = Record<StageId, { stage: Stage; loading: boolean }>;

/** Data, train, deploy: how far the project has come, from what each part of the API reports. A part that fails to load reads as unavailable. */
export function useProjectPipeline(projectId: string): PipelineStages {
  const { id: workspaceId } = useWorkspace();
  const datasets = useDatasetCount(projectId);
  const runs = useTrainingRuns(workspaceId, projectId);
  const deployments = useDeployments(workspaceId, projectId);
  return {
    data: { stage: dataStage(datasets.data, datasets.isError), loading: datasets.isPending },
    train: { stage: trainStage(runs.data, runs.isError), loading: runs.isPending },
    deploy: { stage: deployStage(deployments.data, deployments.isError), loading: deployments.isPending },
  };
}

/** The stages alone, once none is loading; undefined until then. */
export function settledStages(stages: PipelineStages): Record<StageId, Stage> | undefined {
  if (stages.data.loading || stages.train.loading || stages.deploy.loading) return undefined;
  return { data: stages.data.stage, train: stages.train.stage, deploy: stages.deploy.stage };
}
