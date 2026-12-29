import { test, expect } from '../../support/fixtures';
import { atmId } from '../../support/config';

test('TC-API-003 sandbox options offer only the documented clock speeds', async ({ bankApi }) => {
  const { clocks } = await bankApi.getJson('/sandbox/options');
  expect(clocks.length).toBeGreaterThan(0);
  for (const clock of clocks) expect([1, 10, 60, 600]).toContain(clock.speed);
});

test('TC-AUD-002 audit chain verifies in a fresh sandbox', async ({ bankApi }) => {
  const result = await bankApi.getJson('/vaultops/audit/verify', 'auditor');
  expect(result).toMatchObject({ ok: true, valid: true, firstBrokenSeq: null });
  expect(result.checked).toBeGreaterThan(0);
});

test('TC-TCA-001 bank roles cannot use the Test Control API', async ({ bankApi }) => {
  const read = await bankApi.call('GET', '/vaultops/test/state', { as: 'dispatcher' });
  expect(read.status()).toBe(403);
  expect((await read.json()).code).toBe('SIMULATOR_ONLY');

  const write = await bankApi.call('POST', `/vaultops/test/atm/${atmId(7)}/cash`, { as: 'dispatcher', data: { percent: 20 } });
  expect(write.status()).toBe(403);
  expect((await write.json()).code).toBe('SIMULATOR_ONLY');
});
