import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, CloseButton, Dialog, Portal, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { errorKey } from '@/shared/api/errors';
import { meKey } from '@/shared/api/keys';
import { acceptConsents, legalDocumentsQuery, type ConsentAccept, type LegalDocumentKind } from '@/shared/api/legal';
import { setConsentRequiredHandler } from '@/shared/api/client';
import { LegalConsentList } from '@/shared/ui/LegalConsent';

type Pending = { promise: Promise<boolean>; resolve: (accepted: boolean) => void };
const ACCEPTED_NONE: Partial<Record<LegalDocumentKind, boolean>> = {};

/**
 * Mounted once. When a write comes back 428 consent_required, the API client waits for this prompt; once the person
 * accepts the current terms and privacy policy it replays that write, so the page that made it never has to know.
 */
export function ConsentRequiredDialog() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const docs = useQuery(legalDocumentsQuery).data;
  const [open, setOpen] = useState(false);
  const [accepted, setAccepted] = useState(ACCEPTED_NONE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<Pending | null>(null);

  const requestConsent = useCallback(() => {
    const current = pending.current;
    if (current) return current.promise;
    let resolve!: (ok: boolean) => void;
    const promise = new Promise<boolean>((r) => {
      resolve = r;
    });
    pending.current = { promise, resolve };
    setAccepted(ACCEPTED_NONE);
    setError(null);
    setOpen(true);
    return promise;
  }, []);

  useEffect(() => {
    setConsentRequiredHandler(requestConsent);
    return () => setConsentRequiredHandler(undefined);
  }, [requestConsent]);

  const finish = useCallback((ok: boolean) => {
    const current = pending.current;
    pending.current = null;
    current?.resolve(ok);
    setOpen(false);
  }, []);

  const allAccepted = docs !== undefined && docs.length > 0 && docs.every((d) => accepted[d.kind] === true);

  async function confirm() {
    if (!docs || !allAccepted) return;
    setBusy(true);
    setError(null);
    try {
      const documents: ConsentAccept[] = docs.map((d) => ({ kind: d.kind, version: d.version }));
      await acceptConsents(documents);
      void qc.invalidateQueries({ queryKey: meKey });
      finish(true);
    } catch (e) {
      setError(errorKey(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(e) => {
        if (!e.open && !busy) finish(false);
      }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content data-testid="consent-dialog">
            <Dialog.Header>
              <Dialog.Title>{t('legal.consentRequired.title')}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap="4">
                <Text>{t('legal.consentRequired.body')}</Text>
                {docs && (
                  <LegalConsentList
                    documents={docs}
                    accepted={accepted}
                    onToggle={(kind, ok) => setAccepted((prev) => ({ ...prev, [kind]: ok }))}
                    testIdPrefix="consent"
                  />
                )}
                {error && (
                  <Alert.Root status="error" colorPalette="danger">
                    <Alert.Indicator />
                    <Alert.Description>{error}</Alert.Description>
                  </Alert.Root>
                )}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="outline" disabled={busy} onClick={() => finish(false)} data-testid="consent-cancel">
                {t('workspace.cancel')}
              </Button>
              <Button variant="solid" loading={busy} disabled={!allAccepted} onClick={() => void confirm()} data-testid="consent-confirm">
                {t('legal.consentRequired.confirm')}
              </Button>
            </Dialog.Footer>
            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" aria-label={t('members.close')} disabled={busy} />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
