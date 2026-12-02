import { Clipboard, HStack, IconButton, Text } from '@chakra-ui/react';
import { Check, Copy } from 'pixelarticons/react';
import { useTranslation } from 'react-i18next';

/** A project ID in mono with a button that copies it. */
export function CopyId({ id }: { id: string }) {
  const { t } = useTranslation();
  return (
    // The root sits in a flex row (DataList value, table cell); without minW 0 it never shrinks below the full ID, so truncate never kicks in.
    <Clipboard.Root value={id} minW="0">
      <HStack gap="1" minW="0">
        <Text textStyle="mono-sm" color="fg.muted" truncate>
          {id}
        </Text>
        <Clipboard.Trigger asChild>
          <IconButton variant="hint" size="xs" aria-label={t('projects.copyId')}>
            <Clipboard.Indicator copied={<Check />}>
              <Copy />
            </Clipboard.Indicator>
          </IconButton>
        </Clipboard.Trigger>
      </HStack>
    </Clipboard.Root>
  );
}
