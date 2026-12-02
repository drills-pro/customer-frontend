import { createRoute } from '@tanstack/react-router';
import { workspaceRoute } from '@/modules/workspaces';
import { textCrumb } from '@/shared/ui/crumbs';
import { WorkspaceHomePage } from '@/modules/onboarding/pages/WorkspaceHomePage';

export const overviewRoute = createRoute({
  getParentRoute: () => workspaceRoute,
  path: '/',
  staticData: { crumb: textCrumb('nav.overview') },
  component: WorkspaceHomePage,
});
