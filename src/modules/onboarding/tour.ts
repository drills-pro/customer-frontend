import { useNavigate } from '@tanstack/react-router';
import type { TourStepDetails } from '@ark-ui/react/tour';
import { useWorkspace } from '@/modules/workspaces';
import { findTourTarget, startTour, TOUR_ATTR, TourTarget } from '@/shared/tour';
import { GuideStep } from '@/modules/onboarding/constants';

/** The two stops of a step's "Show me": where the section is, then the control that does the step. Each is a key under `onboarding.tour.<step>`. */
export const TourSpot = { Where: 'where', What: 'what' } as const;
export type TourSpot = (typeof TourSpot)[keyof typeof TourSpot];

/** The page a stop's control is on. A stop with none points at the shell, which is on every page. */
const TourPage = { Projects: 'projects', Project: 'project', Datasets: 'datasets', Training: 'training' } as const;
type TourPage = (typeof TourPage)[keyof typeof TourPage];

interface Stop {
  spot: TourSpot;
  target: TourTarget;
  placement: TourStepDetails['placement'];
  page?: TourPage;
}

/** The steps a tour can show; the workspace step is done before the guide ever shows. */
type TourStep = Exclude<GuideStep, typeof GuideStep.Workspace>;

const STOPS: Record<TourStep, readonly Stop[]> = {
  [GuideStep.Project]: [
    { spot: TourSpot.Where, target: TourTarget.NavProjects, placement: 'right-start' },
    { spot: TourSpot.What, target: TourTarget.ProjectsCreate, placement: 'bottom-end', page: TourPage.Projects },
  ],
  [GuideStep.Data]: [
    { spot: TourSpot.Where, target: TourTarget.ProjectTabDatasets, placement: 'bottom-start', page: TourPage.Project },
    { spot: TourSpot.What, target: TourTarget.DatasetsImport, placement: 'bottom', page: TourPage.Datasets },
  ],
  [GuideStep.Train]: [
    { spot: TourSpot.Where, target: TourTarget.ProjectTabTraining, placement: 'bottom-start', page: TourPage.Project },
    { spot: TourSpot.What, target: TourTarget.TrainingCreate, placement: 'bottom-end', page: TourPage.Training },
  ],
  [GuideStep.Deploy]: [
    { spot: TourSpot.Where, target: TourTarget.ProjectTabTraining, placement: 'bottom-start', page: TourPage.Project },
    { spot: TourSpot.What, target: TourTarget.TrainingRuns, placement: 'top', page: TourPage.Training },
  ],
};

export const hasTour = (step: GuideStep): step is TourStep => step in STOPS;

/** Starts a step's "Show me": each stop opens its page, rings the control and explains it. Pressing the ringed control
 * moves on, or ends the tour on the last stop, so the user learns the path by walking it. */
export function useStepTour() {
  const navigate = useNavigate();
  const { slug } = useWorkspace();

  const open = (page: TourPage, projectId: string | null) => {
    if (page === TourPage.Projects) return void navigate({ to: '/w/$slug/projects', params: { slug } });
    if (!projectId) return;
    if (page === TourPage.Project) return void navigate({ to: '/w/$slug/projects/$projectId', params: { slug, projectId } });
    if (page === TourPage.Datasets) return void navigate({ to: '/w/$slug/projects/$projectId/datasets', params: { slug, projectId } });
    return void navigate({ to: '/w/$slug/projects/$projectId/training', params: { slug, projectId } });
  };

  return (step: TourStep, projectId: string | null) => {
    // A stop on this page whose control is hidden (the sidebar on a phone) is left out rather than pointing at nothing.
    const stops = STOPS[step].filter((stop) => stop.page || findTourTarget(stop.target));
    const steps = stops.map((stop, index): TourStepDetails => {
      const last = index === stops.length - 1;
      return {
        id: `${step}-${stop.spot}`,
        type: 'tooltip',
        target: () => findTourTarget(stop.target),
        placement: stop.placement,
        backdrop: true,
        arrow: true,
        title: `onboarding.tour.${step}.${stop.spot}.title`,
        description: `onboarding.tour.${step}.${stop.spot}.body`,
        effect: ({ show, next, dismiss }) => {
          if (stop.page) open(stop.page, projectId);
          // Shown at once; the tour waits for the control to render on the new page.
          show();
          const onClick = (event: MouseEvent) => {
            if (!(event.target instanceof Element) || !event.target.closest(`[${TOUR_ATTR}="${stop.target}"]`)) return;
            if (last) dismiss();
            else next();
          };
          document.addEventListener('click', onClick, true);
          return () => document.removeEventListener('click', onClick, true);
        },
      };
    });
    startTour(steps);
  };
}
