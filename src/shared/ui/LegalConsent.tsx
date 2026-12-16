import { Checkbox, HStack, Link, Stack, Text } from '@chakra-ui/react';
import { useTranslation } from 'react-i18next';
import type { LegalDocument, LegalDocumentKind } from '@/shared/api/legal';

/** Current legal documents with their versions, links and an explicit acceptance checkbox each. */
export function LegalConsentList({
  documents,
  accepted,
  onToggle,
  testIdPrefix,
}: {
  documents: LegalDocument[];
  accepted: Partial<Record<LegalDocumentKind, boolean>>;
  onToggle: (kind: LegalDocumentKind, accepted: boolean) => void;
  testIdPrefix: string;
}) {
  const { t } = useTranslation();
  return (
    <Stack gap="3" data-testid={`${testIdPrefix}-documents`}>
      {documents.map((doc) => (
        <Stack key={doc.kind} gap="1" data-testid={`${testIdPrefix}-document-${doc.kind}`} data-version={doc.version}>
          <HStack gap="2" wrap="wrap" align="baseline">
            <Text fontWeight="medium">{t(`legal.documents.${doc.kind}`)}</Text>
            <Text textStyle="body-sm" color="fg.muted" data-testid={`${testIdPrefix}-version-${doc.kind}`}>
              {t('legal.version', { version: doc.version })}
            </Text>
            <Link
              href={doc.url}
              target="_blank"
              rel="noreferrer"
              color="brand-text"
              textStyle="body-sm"
              data-testid={`${testIdPrefix}-link-${doc.kind}`}
            >
              {t('legal.open')}
            </Link>
          </HStack>
          <Checkbox.Root
            size="sm"
            checked={accepted[doc.kind] === true}
            onCheckedChange={(e) => onToggle(doc.kind, e.checked === true)}
            data-testid={`${testIdPrefix}-accept-${doc.kind}`}
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control />
            <Checkbox.Label>{t('legal.accept', { document: t(`legal.documents.${doc.kind}`) })}</Checkbox.Label>
          </Checkbox.Root>
        </Stack>
      ))}
    </Stack>
  );
}
