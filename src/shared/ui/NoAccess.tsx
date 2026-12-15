import { Alert } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';

/** A page the person's role cannot use. The API answers the same way; this just says it before a form is filled. */
export function NoAccess() {
  const { t } = useTranslation();
  return (
    <Alert.Root status="warning" colorPalette="warning" data-testid="no-access">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{t('noAccess.title')}</Alert.Title>
        <Alert.Description>{t('noAccess.body')}</Alert.Description>
      </Alert.Content>
    </Alert.Root>
  );
}
