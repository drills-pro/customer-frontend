import { Alert, Box, Button, EmptyState, Heading, Skeleton, Stack, Table, Text } from '@chakra-ui/react';
import { Trash } from 'pixelarticons/react';
import { useTranslation } from 'react-i18next';
import { toaster } from '@/components/toaster';
import { useRestoreProject, useTrashedProjects } from '@/modules/projects';
import { useCan, useWorkspace } from '@/modules/workspaces';
import { errorKey } from '@/shared/api/errors';

function TrashRow({
  id,
  name,
  until,
  restoreLabel,
  restoring,
  onRestore,
}: {
  id: string;
  name: string;
  until: string;
  restoreLabel: string;
  restoring: boolean;
  onRestore: () => Promise<unknown>;
}) {
  const canRestore = useCan('project.delete', id);
  return (
    <Table.Row data-testid="trash-project-row">
      <Table.Cell fontWeight="medium">{name}</Table.Cell>
      <Table.Cell color="fg.muted">{until}</Table.Cell>
      <Table.Cell textAlign="end">
        {canRestore && (
          <Button size="xs" loading={restoring} data-testid="trash-restore-project" onClick={() => void onRestore()}>
            {restoreLabel}
          </Button>
        )}
      </Table.Cell>
    </Table.Row>
  );
}

/** Deleted projects, each with the date it can be restored until. Archived projects are not here: archive only hides. */
export function TrashPage() {
  const { t, i18n } = useTranslation();
  const { id } = useWorkspace();
  const projects = useTrashedProjects(id);
  const restoreProject = useRestoreProject(id);
  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'medium' });
  const until = (iso: string) => t('trash.until', { date: date.format(new Date(iso)) });
  const done = (name: string) => toaster.create({ type: 'success', title: t('trash.restored', { name }) });
  const fail = (e: unknown) => toaster.create({ type: 'error', title: t('trash.restoreFailed'), description: t(errorKey(e)) });

  if (projects.error)
    return (
      <Alert.Root status="error" colorPalette="danger" data-testid="trash-error">
        <Alert.Indicator />
        <Alert.Content gap="3">
          <Alert.Title>{t('trash.loadFailed')}</Alert.Title>
          <Alert.Description>{t(errorKey(projects.error))}</Alert.Description>
          <Box>
            <Button size="sm" onClick={() => void projects.refetch()}>
              {t('trash.retry')}
            </Button>
          </Box>
        </Alert.Content>
      </Alert.Root>
    );

  const loading = projects.isPending;
  const empty = !loading && !projects.projects?.length;

  return (
    <Stack gap="6">
      <Box>
        <Heading as="h1" textStyle="h1">
          {t('trash.title')}
        </Heading>
        <Text mt="1" color="fg.muted">
          {t('trash.subtitle')}
        </Text>
      </Box>
      {loading && <Skeleton h="40" />}
      {empty && (
        <EmptyState.Root borderWidth="2px" borderColor="border" borderRadius="l3" data-testid="trash-empty">
          <EmptyState.Content>
            <EmptyState.Indicator>
              <Trash />
            </EmptyState.Indicator>
            <EmptyState.Title>{t('trash.empty.title')}</EmptyState.Title>
            <EmptyState.Description>{t('trash.empty.body')}</EmptyState.Description>
          </EmptyState.Content>
        </EmptyState.Root>
      )}
      {!!projects.projects?.length && (
        <Stack gap="3">
          <Heading as="h2" textStyle="h3">
            {t('trash.projects')}
          </Heading>
          <Table.ScrollArea borderRadius="l3" borderWidth="1px" borderColor="border" bg="surface-raised">
            <Table.Root variant="data">
              <Table.Body>
                {projects.projects.map((p) => (
                  <TrashRow
                    key={p.id}
                    id={p.id}
                    name={p.name}
                    until={until(p.restorable_until)}
                    restoreLabel={t('trash.restore')}
                    restoring={restoreProject.isPending && restoreProject.variables === p.id}
                    onRestore={() => restoreProject.mutateAsync(p.id).then(() => done(p.name), fail)}
                  />
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        </Stack>
      )}
    </Stack>
  );
}
