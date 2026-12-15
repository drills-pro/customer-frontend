import { useState } from 'react';
import { Alert, Button, Checkbox, CloseButton, Dialog, Portal, Stack } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import { toaster } from '@/components/toaster';
import { useSetProjectMemberRoles, type ProjectRole } from '@/modules/projects/api';
import { PROJECT_ROLES } from '@/modules/projects/constants';
import type { Person } from '@/modules/projects/components/RemoveMemberDialog';
import { errorKey } from '@/shared/api/errors';

/** Set someone's roles on the project. Empty means no bound role: the project's visibility still grants its default access. */
export function EditRolesDialog({
  workspaceId,
  projectId,
  target,
  onClose,
}: {
  workspaceId: string;
  projectId: string;
  target: Person | null;
  onClose: () => void;
}) {
  return (
    <Dialog.Root open={!!target} onOpenChange={(e) => !e.open && onClose()}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          {target && <RolesEditor key={target.sub} workspaceId={workspaceId} projectId={projectId} target={target} onClose={onClose} />}
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

function RolesEditor({
  workspaceId,
  projectId,
  target,
  onClose,
}: {
  workspaceId: string;
  projectId: string;
  target: Person;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const saveRoles = useSetProjectMemberRoles(workspaceId, projectId);
  const [roles, setRoles] = useState<ProjectRole[]>(target.roles);

  const toggle = (role: ProjectRole, on: boolean) =>
    setRoles((current) => (on ? [...new Set([...current, role])] : current.filter((r) => r !== role)));

  const close = () => {
    saveRoles.reset();
    onClose();
  };
  const save = async () => {
    try {
      await saveRoles.mutateAsync({ sub: target.sub, roles });
      toaster.create({ type: 'success', title: t('projects.overview.team.roles.saved', { name: target.name }) });
      close();
    } catch {
      // shown in the dialog
    }
  };

  return (
    <Dialog.Content data-testid="edit-roles-dialog">
      <Dialog.Header>
        <Dialog.Title>{t('projects.overview.team.roles.title', { name: target.name })}</Dialog.Title>
      </Dialog.Header>
      <Dialog.Body>
        <Stack gap="4">
          <Dialog.Description>{t('projects.overview.team.roles.body')}</Dialog.Description>
          <Stack gap="3">
            {PROJECT_ROLES.map((role) => (
              <Checkbox.Root
                key={role}
                size="sm"
                checked={roles.includes(role)}
                onCheckedChange={(e) => toggle(role, e.checked === true)}
                data-testid={`edit-role-${role}`}
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control />
                <Checkbox.Label>{t(`projects.role.${role}`)}</Checkbox.Label>
              </Checkbox.Root>
            ))}
          </Stack>
          {saveRoles.error && (
            <Alert.Root status="error" colorPalette="danger">
              <Alert.Indicator />
              <Alert.Description>{t(errorKey(saveRoles.error))}</Alert.Description>
            </Alert.Root>
          )}
        </Stack>
      </Dialog.Body>
      <Dialog.Footer>
        <Dialog.ActionTrigger asChild>
          <Button>{t('projects.overview.team.roles.cancel')}</Button>
        </Dialog.ActionTrigger>
        <Button variant="solid" loading={saveRoles.isPending} onClick={() => void save()} data-testid="edit-roles-save">
          {t('projects.overview.team.roles.save')}
        </Button>
      </Dialog.Footer>
      <Dialog.CloseTrigger asChild>
        <CloseButton size="sm" aria-label={t('projects.overview.team.roles.close')} />
      </Dialog.CloseTrigger>
    </Dialog.Content>
  );
}
