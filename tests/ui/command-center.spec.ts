import { test, expect } from '../../support/fixtures';
import { atmId, FAULTS } from '../../support/config';

test.describe('Command Center', () => {
  test.beforeEach(async ({ signInAs, command }) => {
    await signInAs('noc');
    await command.goto();
  });

  test('TC-CMD-004 filter the ATM list by locality', async ({ command, bankApi }) => {
    const { atm } = await bankApi.getJson(`/vaultops/atms/${atmId(1)}`, 'noc');
    const total = await command.atmRows.count();

    await command.filterByLocality(atm.locality);
    await expect(command.atmRow(atm.atmId)).toBeVisible();
    const shown = await command.atmRows.count();
    expect(shown).toBeLessThan(total);
    await expect(command.atmRows.filter({ hasText: atm.locality })).toHaveCount(shown);
    await expect(command.atmCount).toHaveText(`${shown} of ${total} ATMs`);
  });

  test('TC-CMD-005 ATM details match the API', async ({ command, bankApi, page }) => {
    const id = atmId(1);
    const { atm } = await bankApi.getJson(`/vaultops/atms/${id}`, 'noc');
    await command.openAtmDetails(id);
    await command.drawer.expectState(atm.state);
    await expect(command.drawer.cash).toHaveText(`${atm.cashPercent}%`);

    await page.keyboard.press('Escape');
    await expect(command.drawer.root).toBeHidden();
    await expect(command.atmDetailsLink(id)).toBeFocused();
  });

  test('TC-CMD-007 cash change appears live, without reload', async ({ command, testControl }) => {
    const id = atmId(7);
    await expect(command.kpi('low')).toHaveText('0');
    await testControl.setCash(id, 20);
    await command.expectAtmState(id, 'LOW_CASH');
    await expect(command.atmRow(id)).toContainText('20%');
    await expect(command.kpi('low')).toHaveText('1');
  });

  test('TC-CMD-009 all cash vans are at the vault in a calm world', async ({ command }) => {
    await expect(command.vansPanel.getByRole('heading')).toHaveText('Cash vans · 0 of 5 out');
    for (let n = 1; n <= 5; n++) await expect(command.van(`SNB-VAN-0${n}`)).toContainText('at the vault');
  });

  test('TC-TCA-003 inject and clear an ATM fault', async ({ command, testControl }) => {
    const id = atmId(4);
    await testControl.injectFault(id, 'NETWORK_DOWN');
    await command.expectAtmState(id, 'OUT_OF_SERVICE');
    await command.alerts.expectAlert(FAULTS.NETWORK_DOWN.label, id);

    await testControl.clearFaults(id);
    await command.expectAtmState(id, 'ONLINE');
    await expect(command.alerts.alert(FAULTS.NETWORK_DOWN.label)).toBeHidden();
  });
});
