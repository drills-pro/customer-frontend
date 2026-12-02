import { Box, Button, Card, Center, Flex, Heading, HStack, IconButton, List, Progress, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Check, Close, Directions } from 'pixelarticons/react';
import { useTranslation } from 'react-i18next';
import {
  NEXT_ACTION_LINKS,
  nextAction,
  settledStages,
  StageBadge,
  StageState,
  useProjectPipeline,
  useProjects,
  type Stage,
  type StageId,
} from '@/modules/projects';
import { useWorkspace } from '@/modules/workspaces';
import { Bit } from '@/brand/Bit';
import { setGuideHidden } from '@/shared/guide';
import { DONE_BIT_SIZE, GUIDE_ICONS, GuideStep } from '@/modules/onboarding/constants';
import { currentStep, focusProject, guideItems, type GuideItem } from '@/modules/onboarding/progress';
import { hasTour, useStepTour } from '@/modules/onboarding/tour';

/** Getting started: what the product does and the five steps to a live model, ticked from what the workspace really has.
 * Hidden per browser from its close button; the user menu brings it back. */
export function GettingStartedCard() {
  const { id: workspaceId } = useWorkspace();
  const { items, isPending, isError } = useProjects(workspaceId);
  // The checklist is help, not content: if the projects cannot load, it stays out of the way.
  if (isError) return null;
  if (isPending || !items) return <GuideSkeleton />;
  const project = focusProject(items);
  return project ? <ProjectGuide projectId={project.id} /> : <Checklist stages={null} projectId={null} />;
}

function ProjectGuide({ projectId }: { projectId: string }) {
  const stages = settledStages(useProjectPipeline(projectId));
  return stages ? <Checklist stages={stages} projectId={projectId} /> : <GuideSkeleton />;
}

function Checklist({ stages, projectId }: { stages: Record<StageId, Stage> | null; projectId: string | null }) {
  const { t } = useTranslation();
  const { id: workspaceId } = useWorkspace();
  const items = guideItems(stages);
  const current = currentStep(items);
  const done = items.filter((item) => item.state === StageState.Done).length;

  return (
    <Card.Root variant="outline" data-testid="guide" data-current={current ?? 'done'} aria-labelledby="guide-title">
      <Card.Header gap="3">
        <Flex justify="space-between" align="start" gap="3">
          <Box minW="0">
            <Heading as="h2" id="guide-title" textStyle="h3">
              {t('onboarding.title')}
            </Heading>
            <Text mt="1" color="fg.muted">
              {t('onboarding.subtitle')}
            </Text>
          </Box>
          <IconButton
            variant="ghost"
            size="sm"
            flexShrink={0}
            aria-label={t('onboarding.hide')}
            data-testid="guide-hide"
            onClick={() => setGuideHidden(workspaceId, true)}
          >
            <Close />
          </IconButton>
        </Flex>
        <Progress.Root size="xs" value={done} max={items.length} colorPalette="brand" data-testid="guide-progress" data-done={done}>
          <HStack justify="space-between" mb="1">
            <Progress.Label textStyle="body-sm" color="fg.muted">
              {t('onboarding.progress', { done, total: items.length })}
            </Progress.Label>
          </HStack>
          <Progress.Track>
            <Progress.Range />
          </Progress.Track>
        </Progress.Root>
      </Card.Header>
      <Card.Body>
        {current ? (
          <List.Root as="ol" variant="plain" gap="1">
            {items.map((item, index) => (
              <GuideRow key={item.id} item={item} index={index} current={item.id === current} stages={stages} projectId={projectId} />
            ))}
          </List.Root>
        ) : (
          <AllDone stages={stages} projectId={projectId} />
        )}
      </Card.Body>
    </Card.Root>
  );
}

function GuideRow({
  item,
  index,
  current,
  stages,
  projectId,
}: {
  item: GuideItem;
  index: number;
  current: boolean;
  stages: Record<StageId, Stage> | null;
  projectId: string | null;
}) {
  const { t } = useTranslation();
  const Icon = GUIDE_ICONS[item.id];
  const done = item.state === StageState.Done;
  return (
    <List.Item
      display="flex"
      flexDirection={{ base: 'column', md: 'row' }}
      alignItems={{ base: 'stretch', md: 'center' }}
      gap="3"
      px="3"
      py="2.5"
      borderRadius="l2"
      bg={current ? 'selected-bg' : undefined}
      transitionProperty="background"
      transitionDuration="bounce-relaxed"
      transitionTimingFunction="bounce-relaxed-in-out"
      data-testid={`guide-step-${item.id}`}
      data-state={item.state}
      data-current={current || undefined}
      aria-current={current ? 'step' : undefined}
    >
      <HStack gap="3" flex="1" minW="0" align="start">
        <Center
          boxSize="8"
          flexShrink={0}
          borderRadius="l2"
          borderWidth="2px"
          borderColor={done || current ? 'outline' : 'border'}
          color={done ? 'fg' : 'fg.muted'}
          aria-hidden="true"
        >
          {done ? <Check width={16} height={16} /> : <Icon width={16} height={16} />}
        </Center>
        <Box minW="0">
          <Text fontWeight={current ? 'semibold' : 'medium'} color={done || current ? 'fg' : 'fg.muted'}>
            <Text as="span" srOnly>
              {t('onboarding.stepNumber', { number: index + 1 })}
            </Text>
            {t(`onboarding.step.${item.id}.title`)}
          </Text>
          <Text textStyle="body-sm" color="fg.muted">
            {t(`onboarding.step.${item.id}.body`)}
          </Text>
        </Box>
      </HStack>
      {/* On a phone this row wraps under the text; the inset (icon plus gap) lines it up with the title. */}
      <HStack gap="3" justify={{ base: 'space-between', md: 'end' }} flexShrink={0} ps={{ base: '11', md: '0' }}>
        <StageBadge state={item.state} />
        {current && <ShowMe step={item.id} projectId={projectId} />}
        {current && <StepAction step={item.id} stages={stages} projectId={projectId} />}
      </HStack>
    </List.Item>
  );
}

/** Walks the user to where the step is done, one ringed control at a time, instead of jumping there. */
function ShowMe({ step, projectId }: { step: GuideStep; projectId: string | null }) {
  const { t } = useTranslation();
  const showTour = useStepTour();
  if (!hasTour(step)) return null;
  return (
    <Button size="sm" variant="outline" data-testid="guide-step-tour" onClick={() => showTour(step, projectId)}>
      <Directions />
      {t('onboarding.tour.show')}
    </Button>
  );
}

/** The current step's one button: create the first project, else the project's next action. */
function StepAction({ step, stages, projectId }: { step: GuideStep; stages: Record<StageId, Stage> | null; projectId: string | null }) {
  const { t } = useTranslation();
  const { slug } = useWorkspace();
  if (step === GuideStep.Project || !stages || !projectId)
    return (
      <Button asChild size="sm" variant="solid" data-testid="guide-step-action">
        <Link to="/w/$slug/projects/new" params={{ slug }}>
          {t('onboarding.step.project.action')}
          <ArrowRight />
        </Link>
      </Button>
    );
  const action = nextAction(stages);
  return (
    <Button asChild size="sm" variant="solid" data-testid="guide-step-action" data-action={action}>
      <Link to={NEXT_ACTION_LINKS[action]} params={{ slug, projectId }}>
        {t(`projects.overview.pipeline.next.${action}.action`)}
        <ArrowRight />
      </Link>
    </Button>
  );
}

/** Every step is done: say so once, point at trying the model, and let the user put the guide away. */
function AllDone({ stages, projectId }: { stages: Record<StageId, Stage> | null; projectId: string | null }) {
  const { t } = useTranslation();
  const { id: workspaceId, slug } = useWorkspace();
  const action = stages ? nextAction(stages) : undefined;
  return (
    <Flex direction={{ base: 'column', sm: 'row' }} align="center" gap="6" data-testid="guide-done">
      <Bit pose="ship" size={DONE_BIT_SIZE} label={t('onboarding.done.label')} />
      <Stack gap="3" textAlign={{ base: 'center', sm: 'start' }} align={{ base: 'center', sm: 'start' }}>
        <Box>
          <Heading as="h3" textStyle="h4">
            {t('onboarding.done.title')}
          </Heading>
          <Text mt="1" color="fg.muted">
            {t('onboarding.done.body')}
          </Text>
        </Box>
        <HStack gap="3" wrap="wrap">
          {action && projectId && (
            <Button asChild variant="solid" data-testid="guide-try">
              <Link to={NEXT_ACTION_LINKS[action]} params={{ slug, projectId }}>
                {t(`projects.overview.pipeline.next.${action}.action`)}
                <ArrowRight />
              </Link>
            </Button>
          )}
          <Button data-testid="guide-finish" onClick={() => setGuideHidden(workspaceId, true)}>
            {t('onboarding.done.hide')}
          </Button>
        </HStack>
      </Stack>
    </Flex>
  );
}

function GuideSkeleton() {
  return <Skeleton h="72" borderRadius="l3" data-testid="guide-loading" />;
}
