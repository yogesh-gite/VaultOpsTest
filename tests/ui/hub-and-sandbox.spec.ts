import { test, expect } from '../../support/fixtures';
import { atmId, ROUTES } from '../../support/config';

test('TC-NAV-003 API docs open from the Hub', async ({ page }) => {
  await page.goto(ROUTES.hub);
  const popup = page.waitForEvent('popup');
  await page.getByTestId('vo-hub-api-docs').click();
  const docs = await popup;
  await expect(docs).toHaveURL(/\/playground-api\/docs\//);
  await expect(docs.getByRole('heading', { name: 'VaultOps Playground API' })).toBeVisible();
  await expect(docs.locator('.opblock-tag').first()).toBeVisible();
});

test('TC-SBX-003 Reset restores the world to its starting state', async ({ signInAs, refill, shell, testControl }) => {
  const before = (await testControl.state()).world;
  await signInAs('dispatcher');
  await refill.goto();
  const ticketId = await refill.createTicket(atmId(10));
  expect((await testControl.state()).world.tickets).toHaveLength(1);

  await shell.resetSandbox();
  await expect(refill.row(ticketId)).toHaveCount(0);
  expect((await testControl.state()).world).toEqual(before);
});

test('TC-TIME-001 sim clock in the UI matches the API and stands still while paused', async ({ signInAs, command, shell, bankApi, page }) => {
  await signInAs('noc');
  await command.goto();
  const { simTimeISO, paused } = await bankApi.getJson('/vaultops/clock');
  expect(paused).toBe(true);
  await expect(shell.simClock).toHaveAttribute('data-sim-iso', simTimeISO);
  const text = await shell.simClock.innerText();

  await page.waitForTimeout(5_000); // the case is that time does NOT move
  await expect(shell.simClock).toHaveAttribute('data-sim-iso', simTimeISO);
  expect(await shell.simClock.innerText()).toBe(text);
});
