import { test, expect } from '../../support/fixtures';
import { PASSWORD } from '../../support/config';

test.describe('REST API: sign-in and errors', () => {
  test('TC-API-006 sign in by API and read /auth/me', async ({ bankApi }) => {
    const login = await bankApi.login({ username: 'dispatcher', password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.user).toMatchObject({ username: 'dispatcher', role: 'dispatcher' });
    expect(login.body.token).toBeTruthy();

    const me = await bankApi.getJson('/vaultops/auth/me', 'dispatcher');
    expect(me.user).toEqual(login.body.user);

    const anonymous = await bankApi.call('GET', '/vaultops/auth/me');
    expect(anonymous.status()).toBe(401);
  });

  test('TC-API-007 wrong credentials return 401', async ({ bankApi }) => {
    const { status, body } = await bankApi.login({ username: 'noc', password: 'not-the-password' });
    expect(status).toBe(401);
    expect(body.code).toBe('INVALID_CREDENTIALS');
  });

  test('TC-API-008 invalid login bodies return VALIDATION_FAILED', async ({ bankApi }) => {
    const missing = await bankApi.login({ username: 'noc' });
    expect(missing.status).toBe(400);
    expect(missing.body.code).toBe('VALIDATION_FAILED');
    expect(missing.body.issues.map((i: { path: string }) => i.path)).toContain('password');

    const unknown = await bankApi.login({ username: 'noc', password: PASSWORD, nickname: 'nikhil' });
    expect(unknown.status).toBe(400);
    expect(unknown.body.code).toBe('VALIDATION_FAILED');
    expect(JSON.stringify(unknown.body.issues)).toContain('nickname');
  });

  test('TC-API-009 every answer carries a correlation ID', async ({ bankApi }) => {
    const first = await bankApi.call('GET', '/vaultops/clock');
    const second = await bankApi.call('GET', '/vaultops/clock');
    const refused = await bankApi.call('GET', '/vaultops/auth/me');
    expect(first.status()).toBe(200);
    expect(refused.status()).toBe(401);

    const ids = [first, second, refused].map((r) => r.headers()['x-correlation-id']);
    for (const id of ids) expect(id).toMatch(/^corr-/);
    expect(new Set(ids).size).toBe(3);
    expect((await refused.json()).correlationId).toBe(ids[2]);
  });
});
