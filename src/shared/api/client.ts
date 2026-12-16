import createClient from 'openapi-fetch';
import { getToken } from '@/shared/auth/manager';
import { cfg } from '@/config';
import type { components, paths } from './schema';

export type Schemas = components['schemas'];

/** `status` 0 means the request never got an answer (offline, CORS, DNS). `code` is core-api's problem+json code. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code?: string,
  ) {
    super(`API ${status}${code ? ` ${code}` : ''}`);
  }
}

/** The header core-api reads the active workspace from (it requires one when a user belongs to several workspaces). */
export const TENANT_HEADER = 'X-Tenant-Id';

/** The active workspace id, sent on every request as TENANT_HEADER. Set by WorkspaceProvider; no API call sets it by hand. */
let tenantId: string | undefined;
export const setApiTenant = (id?: string) => {
  tenantId = id;
};

const CONSENT_REQUIRED = 'consent_required'; // core-api ProblemCode.CONSENT_REQUIRED
const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
type ConsentRequiredHandler = () => Promise<boolean>;

/** The mounted dialog that asks the person to accept updated legal documents; it resolves true once they do. */
let onConsentRequired: ConsentRequiredHandler | undefined;
export const setConsentRequiredHandler = (handler?: ConsentRequiredHandler) => {
  onConsentRequired = handler;
};

/** The untouched copy of each write's request, kept so a 428 can be retried once after consent is accepted. */
const retryable = new WeakMap<Request, Request>();

const isConsentPath = (url: string) => new URL(url).pathname.endsWith('/v1/consents');

export const client = createClient<paths>({ baseUrl: cfg.apiUrl });
client.use({
  async onRequest({ request }) {
    const token = await getToken();
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    if (tenantId) request.headers.set(TENANT_HEADER, tenantId);
    if (MUTATING.has(request.method.toUpperCase()) && !isConsentPath(request.url)) retryable.set(request, request.clone());
    return request;
  },
  async onResponse({ request, response }) {
    const retry = retryable.get(request);
    if (!retry || response.status !== 428) return;
    let code: string | undefined;
    try {
      code = ((await response.clone().json()) as { code?: string }).code;
    } catch {
      return;
    }
    if (code !== CONSENT_REQUIRED || !onConsentRequired) return;
    const accepted = await onConsentRequired();
    if (!accepted) return;
    return fetch(retry);
  },
});

/** Resolve to the response body (undefined for 204), or throw an ApiError. */
export async function unwrap<T>(req: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  let r;
  try {
    r = await req;
  } catch {
    throw new ApiError(0);
  }
  if (!r.response.ok) throw new ApiError(r.response.status, (r.error as { code?: string } | undefined)?.code);
  return r.data as T;
}
