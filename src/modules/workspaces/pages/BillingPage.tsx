import { Alert, Badge, Box, Button, Card, Flex, Heading, HStack, SimpleGrid, Skeleton, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { Coins, CreditCard, WarningDiamond } from 'pixelarticons/react';
import { useTranslation } from 'react-i18next';
import { errorKey } from '@/shared/api/errors';
import { NotFound } from '@/shared/ui/NotFound';
import {
  billingSummaryQuery,
  useOpenPortal,
  useStartCheckout,
  type BillingMeterSummary,
  type BillingSummary,
} from '@/modules/workspaces/api';
import { useCan, useWorkspace } from '@/modules/workspaces/context';

const PlanTier = { FREE: 'free', PRO: 'pro' } as const;
const StateIcons: Record<BillingSummary['state'], typeof Coins> = {
  free: Coins,
  free_exhausted: WarningDiamond,
  active: Coins,
  past_due: WarningDiamond,
};

function money(value: string, digits = 2) {
  return `$${Number(value).toFixed(digits)}`;
}

function quantity(value: string) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(Number(value));
}

function MeterRow({ meter }: { meter: BillingMeterSummary }) {
  const { t } = useTranslation();
  const label = t(`billing.meter.${meter.meter}`);
  return (
    <Flex
      gap="4"
      align="center"
      justify="space-between"
      py="3"
      borderBottomWidth="1px"
      borderColor="border"
      _last={{ borderBottomWidth: 0 }}
      data-testid={`billing-meter-${meter.meter}`}
      data-quantity={meter.quantity}
      data-estimated={meter.estimated_usd}
      data-reported={String(meter.reported)}
    >
      <Box minW="0">
        <Text fontWeight="medium">{label}</Text>
        <Text color="fg.muted" textStyle="sm">
          {t('billing.quantity')}: {quantity(meter.quantity)}
        </Text>
      </Box>
      <Stack align="end" gap="1" flexShrink="0">
        <Text fontWeight="semibold">{money(meter.estimated_usd, 4)}</Text>
        <Badge colorPalette={meter.reported ? 'accent' : 'neutral'} variant="subtle">
          {t(meter.reported ? 'billing.reported' : 'billing.recorded')}
        </Badge>
      </Stack>
    </Flex>
  );
}

function Summary({ summary }: { summary: BillingSummary }) {
  const { t, i18n } = useTranslation();
  const upgrade = useStartCheckout();
  const portal = useOpenPortal();
  const isFree = summary.plan_tier === PlanTier.FREE;
  const mutation = isFree ? upgrade : portal;
  const StateIcon = StateIcons[summary.state];
  const period = new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${summary.period_start}T00:00:00Z`),
  );
  return (
    <Stack gap="6" data-testid="billing-page">
      <Box>
        <Heading as="h2" textStyle="h2">
          {t('billing.title')}
        </Heading>
        <Text mt="1" color="fg.muted">
          {t('billing.subtitle')}
        </Text>
      </Box>
      <Card.Root>
        <Card.Body gap="5">
          <Flex justify="space-between" align="start" gap="4" wrap="wrap">
            <Stack gap="1">
              <Text color="fg.muted" textStyle="sm">
                {t('billing.plan')}
              </Text>
              <Heading as="h3" textStyle="h3" data-testid="billing-plan" data-plan={summary.plan_tier}>
                {t(`billing.planNames.${summary.plan_tier}`)}
              </Heading>
              <Text color="fg.muted" textStyle="sm" data-testid="billing-period" data-period={summary.period_start}>
                {period}
              </Text>
            </Stack>
            <Badge
              size="lg"
              colorPalette={summary.state === 'past_due' || summary.state === 'free_exhausted' ? 'warning' : 'accent'}
              variant="subtle"
              data-testid="billing-state"
              data-state={summary.state}
            >
              <HStack gap="1.5">
                <StateIcon width={16} height={16} />
                <Text>{t(`billing.state.${summary.state}`)}</Text>
              </HStack>
            </Badge>
          </Flex>

          <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
            <Box>
              <Text color="fg.muted" textStyle="sm">
                {t('billing.activeMembers')}
              </Text>
              <Text fontWeight="semibold" data-testid="billing-active-members">
                {summary.active_members}
              </Text>
            </Box>
            <Box>
              <Text color="fg.muted" textStyle="sm">
                {t('billing.platformFee')}
              </Text>
              <Text fontWeight="semibold" data-testid="billing-platform-fee" data-usd={summary.platform_fee_usd}>
                {money(summary.platform_fee_usd)}
              </Text>
            </Box>
          </SimpleGrid>

          {isFree ? (
            <Text
              color={summary.state === 'free_exhausted' ? 'fg.error' : 'fg.muted'}
              data-testid="billing-gpu-remaining"
              data-minutes={summary.gpu_minutes_remaining ?? ''}
            >
              {t('billing.gpuRemaining', {
                remaining: quantity(summary.gpu_minutes_remaining ?? '0'),
                included: summary.included_gpu_minutes,
              })}
            </Text>
          ) : (
            <Text color="fg.muted">{t('billing.gpuIncluded')}</Text>
          )}
        </Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Header>
          <Heading as="h3" textStyle="h3">
            {t('billing.meters')}
          </Heading>
        </Card.Header>
        <Card.Body>
          {summary.meters.map((meter) => (
            <MeterRow key={meter.meter} meter={meter} />
          ))}
        </Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Body gap="3">
          <Flex justify="space-between" align="center" gap="4">
            <Text fontWeight="medium">{t('billing.total')}</Text>
            <Text fontWeight="bold" data-testid="billing-total" data-usd={summary.estimated_total_usd}>
              {money(summary.estimated_total_usd)}
            </Text>
          </Flex>
          <Text color="fg.muted" textStyle="sm">
            {t('billing.testModeNote')}
          </Text>
        </Card.Body>
      </Card.Root>

      {mutation.isError && (
        <Alert.Root status="error" colorPalette="danger">
          <Alert.Indicator />
          <Alert.Description>{t(errorKey(mutation.error))}</Alert.Description>
        </Alert.Root>
      )}

      {isFree ? (
        <Button
          variant="solid"
          alignSelf="start"
          loading={upgrade.isPending}
          data-testid="billing-upgrade"
          onClick={() => upgrade.mutate()}
        >
          <CreditCard width={18} height={18} />
          {t('billing.upgrade')}
        </Button>
      ) : summary.plan_tier === PlanTier.PRO ? (
        <Button variant="outline" alignSelf="start" loading={portal.isPending} data-testid="billing-manage" onClick={() => portal.mutate()}>
          <CreditCard width={18} height={18} />
          {t('billing.manage')}
        </Button>
      ) : null}
    </Stack>
  );
}

export function BillingPage() {
  const { t } = useTranslation();
  const { id } = useWorkspace();
  const canManage = useCan('billing.manage');
  const summary = useQuery({ ...billingSummaryQuery(id), enabled: canManage });
  if (!canManage) return <NotFound page />;
  if (summary.isPending) {
    return (
      <Stack gap="4" data-testid="billing-loading" aria-label={t('billing.loading')}>
        <Skeleton h="10" w="64" />
        <Skeleton h="48" />
        <Skeleton h="64" />
      </Stack>
    );
  }
  if (summary.isError) {
    return (
      <Alert.Root status="error" colorPalette="danger" data-testid="billing-error">
        <Alert.Indicator />
        <Alert.Description>{t(errorKey(summary.error))}</Alert.Description>
      </Alert.Root>
    );
  }
  return <Summary summary={summary.data} />;
}
