import { Alert, Box, Button, Card, EmptyState, Flex, Heading, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Clipboard } from 'pixelarticons/react';
import { useTranslation } from 'react-i18next';
import { errorKey } from '@/shared/api/errors';
import { NotFound } from '@/shared/ui/NotFound';
import { useAuditLog, useWorkspaceProjects, type TenantAuditEntry } from '@/modules/workspaces/api';
import { useCan, useWorkspace } from '@/modules/workspaces/context';

const ACTION_KEYS: Record<string, string> = {
  create: 'create',
  update: 'update',
  delete: 'delete',
  restore: 'restore',
  cancel: 'cancel',
  rename: 'rename',
  update_settings: 'updateSettings',
  redeploy: 'redeploy',
  set_main: 'setMain',
  stop: 'stop',
  start: 'start',
  download: 'download',
  set_member_roles: 'setMemberRoles',
  remove_member: 'removeMember',
  set_role: 'setRole',
  remove: 'remove',
  invite: 'invite',
  accept_invitation: 'acceptInvitation',
  leave: 'leave',
  offer_ownership: 'offerOwnership',
  cancel_ownership_offer: 'cancelOwnershipOffer',
  accept_ownership: 'acceptOwnership',
  import_created: 'importCreated',
  import_started: 'importStarted',
  import_cancelled: 'importCancelled',
  import_committed: 'importCommitted',
  import_discarded: 'importDiscarded',
  import_expired: 'importExpired',
  'webhook.create': 'webhookCreate',
  'webhook.delete': 'webhookDelete',
  'api_key.create': 'apiKeyCreate',
  'api_key.revoke': 'apiKeyRevoke',
};
const ENTITY_KEYS: Record<string, string> = {
  api_key: 'apiKey',
  dataset: 'dataset',
  dataset_import: 'datasetImport',
  deployment: 'deployment',
  model_version: 'modelVersion',
  ownership_offer: 'ownershipOffer',
  project: 'project',
  project_member: 'projectMember',
  tenant: 'tenant',
  tenant_invitation: 'tenantInvitation',
  tenant_member: 'tenantMember',
  training_run: 'trainingRun',
  webhook: 'webhook',
};

function ActionLabel({ action }: { action: string }) {
  const { t } = useTranslation();
  if (action.startsWith('implicit_access.')) return t('audit.actions.implicitAccess');
  const key = ACTION_KEYS[action];
  return key ? t(`audit.actions.${key}`) : t('audit.actions.other');
}

function EntityLabel({ entry }: { entry: TenantAuditEntry }) {
  const { t } = useTranslation();
  const key = ENTITY_KEYS[entry.entity_type];
  return (
    <>
      {key ? t(`audit.entities.${key}`) : t('audit.entities.other')}
      <Text as="span" ml="1" fontFamily="mono" textStyle="xs" color="fg.muted">
        {entry.entity_id}
      </Text>
    </>
  );
}

function AuditRow({ entry, projectName, timestamp }: { entry: TenantAuditEntry; projectName: string | undefined; timestamp: string }) {
  const { t } = useTranslation();
  return (
    <Box
      py="3"
      borderBottomWidth="1px"
      borderColor="border"
      _last={{ borderBottomWidth: 0 }}
      data-testid="audit-row"
      data-action={entry.action}
      data-entity={entry.entity_type}
      data-entity-id={entry.entity_id}
      data-actor={entry.actor}
      data-project={entry.project_id ?? ''}
    >
      <Flex justify="space-between" align="start" gap="4" wrap="wrap">
        <Box minW="0">
          <Text fontWeight="semibold" data-testid="audit-action">
            <ActionLabel action={entry.action} />
          </Text>
          <Text color="fg.muted" textStyle="sm" mt="1">
            <Text as="span" fontWeight="medium">
              {t('audit.entity')}:
            </Text>{' '}
            <Text as="span" data-testid="audit-entity">
              <EntityLabel entry={entry} />
            </Text>
          </Text>
        </Box>
        <Box color="fg.muted" textStyle="sm" flexShrink="0" data-testid="audit-time" data-time={entry.created_at}>
          {timestamp}
        </Box>
      </Flex>
      <Flex gap="4" mt="2" wrap="wrap" color="fg.muted" textStyle="sm">
        <Text data-testid="audit-actor">
          {t('audit.actor')}: {entry.actor === 'system' ? t('audit.system') : entry.actor}
        </Text>
        <Text data-testid="audit-project">
          {t('audit.project')}: {entry.project_id ? (projectName ?? entry.project_id) : t('audit.workspaceLevel')}
        </Text>
      </Flex>
    </Box>
  );
}

function AuditList({ workspaceId }: { workspaceId: string }) {
  const { t, i18n } = useTranslation();
  const { entries, error, isError, isPending, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useAuditLog(workspaceId);
  const projects = useWorkspaceProjects(workspaceId, true);
  const projectNames = new Map((projects.data ?? []).map((p) => [p.id, p.name]));
  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'medium', timeStyle: 'short' });
  const timestamp = (iso: string) => date.format(new Date(iso));

  if (isError)
    return (
      <Alert.Root status="error" colorPalette="danger" data-testid="audit-error">
        <Alert.Indicator />
        <Alert.Content gap="3">
          <Alert.Title>{t('audit.error')}</Alert.Title>
          <Alert.Description>{t(errorKey(error))}</Alert.Description>
          <Box>
            <Button size="sm" onClick={() => void refetch()}>
              {t('audit.retry')}
            </Button>
          </Box>
        </Alert.Content>
      </Alert.Root>
    );
  if (isPending) {
    return (
      <Stack gap="3" data-testid="audit-loading" aria-label={t('audit.loading')}>
        <Skeleton h="20" />
        <Skeleton h="20" />
        <Skeleton h="20" />
      </Stack>
    );
  }
  if (!entries.length) {
    return (
      <EmptyState.Root borderWidth="2px" borderColor="border" borderRadius="l3" data-testid="audit-empty">
        <EmptyState.Content>
          <EmptyState.Indicator>
            <Clipboard />
          </EmptyState.Indicator>
          <EmptyState.Title>{t('audit.empty.title')}</EmptyState.Title>
          <EmptyState.Description>{t('audit.empty.body')}</EmptyState.Description>
        </EmptyState.Content>
      </EmptyState.Root>
    );
  }
  return (
    <Stack gap="4">
      <Card.Root>
        <Card.Body py="1">
          {entries.map((entry) => (
            <AuditRow
              key={entry.id}
              entry={entry}
              projectName={projectNames.get(entry.project_id ?? '')}
              timestamp={timestamp(entry.created_at)}
            />
          ))}
        </Card.Body>
      </Card.Root>
      {hasNextPage && (
        <Box>
          <Button data-testid="audit-load-more" onClick={() => void fetchNextPage()} loading={isFetchingNextPage}>
            {t('audit.loadMore')}
          </Button>
        </Box>
      )}
    </Stack>
  );
}

export function AuditPage() {
  const { t } = useTranslation();
  const { id } = useWorkspace();
  const canRead = useCan('tenant.audit.read');
  if (!canRead) return <NotFound page />;
  return (
    <Stack gap="6" data-testid="audit-page">
      <Box>
        <Heading as="h1" textStyle="h1">
          {t('audit.title')}
        </Heading>
        <Text mt="1" color="fg.muted">
          {t('audit.subtitle')}
        </Text>
      </Box>
      <AuditList workspaceId={id} />
    </Stack>
  );
}
