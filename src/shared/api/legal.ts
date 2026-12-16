import { queryOptions } from '@tanstack/react-query';
import { client, unwrap, type Schemas } from '@/shared/api/client';

export type LegalDocument = Schemas['LegalDocument'];
export type LegalDocumentKind = Schemas['LegalDocumentKind'];
export type ConsentAccept = Schemas['ConsentAccept'];

export const CONSENT_VERSION_NOT_CURRENT = 'consent_version_not_current';

export const LEGAL_KINDS = ['terms', 'privacy'] as const satisfies readonly LegalDocumentKind[];

export const isLegalDocumentKind = (value: string): value is LegalDocumentKind => (LEGAL_KINDS as readonly string[]).includes(value);

export const legalDocumentsKey = ['legal-documents'] as const;

/** The current terms and privacy versions, public so sign-in and consent screens can read them too. */
export const legalDocumentsQuery = queryOptions({
  queryKey: legalDocumentsKey,
  queryFn: () => unwrap(client.GET('/v1/legal/documents')),
});

/** Record the person's acceptance of the current documents for the active workspace. */
export const acceptConsents = (documents: ConsentAccept[]) => unwrap(client.POST('/v1/consents', { body: { documents } }));
