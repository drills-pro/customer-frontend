import { Alert, Button, HStack } from '@chakra-ui/react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { WarningDiamond } from 'pixelarticons/react';
import { useTranslation } from 'react-i18next';
import { useCan, useWorkspace } from '@/modules/workspaces/context';
import { billingSummaryQuery } from '@/modules/workspaces/api';

/** Owners and admins see a shell banner while the workspace's payment is past due; nothing changes for anyone else. */
export function BillingBanner() {
  const { t } = useTranslation();
  const { id, slug } = useWorkspace();
  const canManage = useCan('billing.manage');
  const summary = useQuery({ ...billingSummaryQuery(id), enabled: canManage });
  if (!canManage || summary.data?.state !== 'past_due') return null;
  return (
    <Alert.Root
      status="warning"
      colorPalette="warning"
      borderRadius="0"
      borderBottomWidth="2px"
      borderColor="border"
      alignItems="center"
      data-testid="billing-past-due-banner"
    >
      <Alert.Indicator>
        <WarningDiamond width={20} height={20} />
      </Alert.Indicator>
      <Alert.Content>
        <HStack justify="space-between" align="center" gap="4" wrap="wrap" w="full">
          <Alert.Description>{t('billing.pastDueBanner')}</Alert.Description>
          <Button asChild size="xs" variant="outline">
            <Link to="/w/$slug/billing" params={{ slug }}>
              {t('billing.openBilling')}
            </Link>
          </Button>
        </HStack>
      </Alert.Content>
    </Alert.Root>
  );
}
