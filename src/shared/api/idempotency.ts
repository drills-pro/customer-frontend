import { useRef } from 'react';

/** The header core-api replays an answer under, so a retry of one attempt never makes a second record. */
export const IDEMPOTENCY_HEADER = 'Idempotency-Key';

/** A random v4 UUID. `getRandomValues` works on plain http too, where `randomUUID` is missing. */
export const newIdempotencyKey = (): string => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

/**
 * Keys for one form's attempts. `keyFor(signature)` returns the same key while the signature is unchanged and a fresh one when it
 * changes; `renew()` forces a fresh key. Call them from event handlers, never during render.
 */
export function useIdempotencyKey() {
  const current = useRef<{ signature: string; key: string } | null>(null);
  const keyFor = (signature: string): string => {
    const held = current.current;
    if (held && held.signature === signature) return held.key;
    const key = newIdempotencyKey();
    current.current = { signature, key };
    return key;
  };
  const renew = () => {
    current.current = null;
  };
  return { keyFor, renew };
}
