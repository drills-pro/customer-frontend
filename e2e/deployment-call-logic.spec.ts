import { execFileSync } from 'node:child_process';
import { test, expect } from '@playwright/test';
import { buildCall } from '@/modules/deployments/call';
import type { DeploymentSchema } from '@/modules/deployments/api';
import { newIdempotencyKey } from '@/shared/api/idempotency';

const schema = { deployment_id: 'dep-1', input: { text: {} }, output: {} } as unknown as DeploymentSchema;

test('the Python snippet keeps the words true and null inside text and maps JSON literals', () => {
  const body = { input: { text: 'this is true, not null', ok: true, none: null } };
  const python = buildCall('https://api.example', 'proj-1', schema, body).python;
  expect(python).toContain('"text": "this is true, not null"');
  expect(python).toContain('"ok": True');
  expect(python).toContain('"none": None');
});

test('the curl snippet passes a value with an apostrophe to the shell unchanged', () => {
  const body = { input: { name: "it's" } };
  const curl = buildCall('https://api.example', 'proj-1', schema, body).curl;
  const dataArg = curl.slice(curl.lastIndexOf('  -d ') + '  -d '.length);
  const received = execFileSync('sh', ['-c', `printf %s ${dataArg}`], { encoding: 'utf8' });
  expect(received).toBe(JSON.stringify(body));
});

test('an idempotency key is a v4 UUID', () => {
  expect(newIdempotencyKey()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
