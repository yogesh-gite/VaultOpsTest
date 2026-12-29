import { test, expect } from '../../support/fixtures';
import { ACCESS, ROUTES, USERS } from '../../support/config';

test('TC-RBAC-001 navigation shows exactly the permitted areas for all 9 users', async ({ signInAs, command, shell, bankApi }) => {
  const { users } = await bankApi.getJson('/vaultops/auth/demo-users');
  expect(users).toHaveLength(USERS.length);

  await signInAs('noc');
  await command.goto();
  for (const user of USERS) {
    await test.step(user, async () => {
      if (user !== 'noc') await shell.switchRole(user);
      const expected = [...ACCESS[user]].sort();
      await expect(shell.navLinks).toHaveCount(expected.length);
      const shown = await shell.navLinks.evaluateAll((links) => links.map((l) => l.getAttribute('data-testid')!.replace('vo-nav-', '')));
      expect.soft(shown.sort(), `${user}: navigation`).toEqual(expected);
      const api = users.find((u: { username: string }) => u.username === user);
      expect.soft([...api.areas].sort(), `${user}: API`).toEqual(expected);
    });
  }
});

test('TC-RBAC-002 crew lead cannot open the Command Center by URL', async ({ signInAs, page, shell, command, bankApi }) => {
  await signInAs('crew.lead1');
  await page.goto(ROUTES.command);
  await shell.expectAccessDenied();
  await expect(command.atmRows).toHaveCount(0);

  const res = await bankApi.call('GET', '/vaultops/areas/command', { as: 'crew.lead1' });
  expect(res.status()).toBe(403);

  const { items } = await bankApi.getJson('/vaultops/audit?action=ACCESS_DENIED', 'auditor');
  expect(items.length).toBeGreaterThan(0);
  for (const e of items) expect(e).toMatchObject({ actor: { id: 'crew.lead1' }, entity: { id: 'command' } });
});
