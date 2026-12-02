import { OverviewPage, useWorkspace } from '@/modules/workspaces';
import { useGuideHidden } from '@/shared/guide';
import { GettingStartedCard } from '@/modules/onboarding/components/GettingStartedCard';

/** The workspace's home: its overview with the Getting started checklist under the heading, until this browser hides it. */
export function WorkspaceHomePage() {
  const { id } = useWorkspace();
  const hidden = useGuideHidden(id);
  return <OverviewPage>{!hidden && <GettingStartedCard />}</OverviewPage>;
}
