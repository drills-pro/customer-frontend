import { useEffect, useRef } from 'react';
import { Button, CloseButton, createSlotRecipeContext, HStack, Portal } from '@chakra-ui/react';
import { Tour as ArkTour, useTour, type TourStepDetails } from '@ark-ui/react/tour';
import { ArrowLeft, ArrowRight, Check } from 'pixelarticons/react';
import { useTranslation } from 'react-i18next';
import { radiusValues } from '@/theme/tokens.generated';
import { endTour, useTourRequest } from '@/shared/tour';

// The Ark tour parts, painted by the theme's `tour` slot recipe.
const { withRootProvider, withContext } = createSlotRecipeContext({ key: 'tour' });
const Root = withRootProvider<ArkTour.RootProps>(ArkTour.Root);
const Backdrop = withContext<HTMLDivElement, ArkTour.BackdropProps>(ArkTour.Backdrop, 'backdrop');
const Spotlight = withContext<HTMLDivElement, ArkTour.SpotlightProps>(ArkTour.Spotlight, 'spotlight');
const Positioner = withContext<HTMLDivElement, ArkTour.PositionerProps>(ArkTour.Positioner, 'positioner');
const Content = withContext<HTMLDivElement, ArkTour.ContentProps>(ArkTour.Content, 'content');
const Arrow = withContext<HTMLDivElement, ArkTour.ArrowProps>(ArkTour.Arrow, 'arrow');
const ArrowTip = withContext<HTMLDivElement, ArkTour.ArrowTipProps>(ArkTour.ArrowTip, 'arrowTip');
const Title = withContext<HTMLHeadingElement, ArkTour.TitleProps>(ArkTour.Title, 'title');
const Description = withContext<HTMLDivElement, ArkTour.DescriptionProps>(ArkTour.Description, 'description');
const ProgressText = withContext<HTMLDivElement, ArkTour.ProgressTextProps>(ArkTour.ProgressText, 'progressText');
const Control = withContext<HTMLDivElement, ArkTour.ControlProps>(ArkTour.Control, 'control');
const CloseTrigger = withContext<HTMLButtonElement, ArkTour.CloseTriggerProps>(ArkTour.CloseTrigger, 'closeTrigger', {
  forwardAsChild: true,
});
const ActionTrigger = withContext<HTMLButtonElement, ArkTour.ActionTriggerProps>(ArkTour.ActionTrigger, 'actionTrigger', {
  forwardAsChild: true,
});

/** The spotlight's corners follow the card radius (l3). */
const SPOTLIGHT_RADIUS = parseInt(radiusValues.lg, 10);

/** Mounted once in the shell, so a tour keeps going while its steps move between pages. Shows whatever `startTour` asked for. */
export function TourHost() {
  const request = useTourRequest();
  // Leaving the shell (signing out) drops the tour, so it does not come back on the next visit.
  useEffect(() => endTour, []);
  return request ? <TourRun key={request.id} steps={request.steps} /> : null;
}

/** One tour run. A step's `title` and `description` are locale keys, so the text follows a language change mid-tour. */
function TourRun({ steps }: { steps: TourStepDetails[] }) {
  const { t } = useTranslation();
  const tour = useTour({
    steps,
    spotlightRadius: SPOTLIGHT_RADIUS,
    translations: {
      progressText: ({ current, total }) => t('tour.progress', { current: current + 1, total }),
      nextStep: t('tour.next'),
      prevStep: t('tour.back'),
      close: t('tour.close'),
    },
    // A step whose control never appeared closes the tour before it opens, so there is no exit to wait for.
    onStatusChange: ({ status }) => {
      if (status === 'not-found') endTour();
    },
  });

  const { start } = tour;
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    start();
  }, [start]);

  const step = tour.step;
  return (
    <Root tour={tour} onExitComplete={endTour}>
      <Portal>
        <Backdrop />
        <Spotlight data-testid="tour-spotlight" />
        <Positioner>
          <Content data-testid="tour" data-index={tour.stepIndex}>
            <Arrow>
              <ArrowTip />
            </Arrow>
            <Title>{step ? t(String(step.title)) : null}</Title>
            <Description>{step ? t(String(step.description)) : null}</Description>
            <Control>
              <ProgressText data-testid="tour-progress" />
              <HStack gap="2">
                {tour.hasPrevStep && (
                  <ActionTrigger asChild action={{ label: t('tour.back'), action: 'prev' }}>
                    <Button size="sm" variant="outline" data-testid="tour-back">
                      <ArrowLeft />
                      {t('tour.back')}
                    </Button>
                  </ActionTrigger>
                )}
                {tour.hasNextStep ? (
                  <ActionTrigger asChild action={{ label: t('tour.next'), action: 'next' }}>
                    <Button size="sm" variant="solid" data-testid="tour-next">
                      {t('tour.next')}
                      <ArrowRight />
                    </Button>
                  </ActionTrigger>
                ) : (
                  <ActionTrigger asChild action={{ label: t('tour.done'), action: 'dismiss' }}>
                    <Button size="sm" variant="solid" data-testid="tour-done">
                      <Check />
                      {t('tour.done')}
                    </Button>
                  </ActionTrigger>
                )}
              </HStack>
            </Control>
            <CloseTrigger asChild>
              <CloseButton size="sm" data-testid="tour-close" />
            </CloseTrigger>
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}
