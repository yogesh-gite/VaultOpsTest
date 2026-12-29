import { test, expect } from '../../support/fixtures';
import { atmId } from '../../support/config';

test.describe('Security Portal', () => {
  test.beforeEach(async ({ signInAs, security }) => {
    await signInAs('security');
    await security.goto();
  });

  test('TC-SEC-001 guard roster matches the API', async ({ security, bankApi }) => {
    const { guards } = await bankApi.getJson('/vaultops/security/roster', 'security');
    await expect(security.guardRows).toHaveCount(guards.length);
    for (const g of guards) await expect(security.guardRows.filter({ hasText: g.name })).toHaveAttribute('data-on-duty', String(g.onDuty));
    await expect(security.kpi('guards')).toHaveText(String(guards.filter((g: { onDuty: boolean }) => g.onDuty).length));
  });

  test('TC-SEC-002 create an incident and add a note', async ({ security }) => {
    await security.createIncident(atmId(3), 'Broken shutter lock');
    await expect(security.incidentRows).toHaveCount(1);
    await expect(security.incidentRows).toContainText('Broken shutter lock');

    await security.openIncident('INC-0001');
    await security.addNote('Guard sent to check');
    await expect(security.incidentNotes).toContainText('Guard sent to check');
  });

  test('TC-SEC-003 delete an incident; deleting twice is refused', async ({ security, bankApi, page }) => {
    const created = await bankApi.call('POST', '/vaultops/security/incidents', { as: 'security', data: { atmId: atmId(3), title: 'Duplicate report', severity: 'low' } });
    expect(created.status()).toBe(201);
    const { incidentId } = (await created.json()).incident;
    await page.reload();

    await security.openIncident(incidentId);
    await security.deleteIncident();
    await expect(security.incidentRow(incidentId)).toHaveCount(0);

    const again = await bankApi.call('DELETE', `/vaultops/security/incidents/${incidentId}`, { as: 'security' });
    expect(again.status()).toBe(404);
  });

  test('TC-SEC-006 raise an alarm on an ATM; NOC sees it', async ({ security, shell, command }) => {
    const atm = atmId(6);
    await expect(security.kpi('alarms')).toHaveText('0');
    await security.raiseAlarm(atm, 'Suspicious person near kiosk');
    await expect(security.kpi('alarms')).toHaveText('1');

    await shell.switchRole('noc');
    await command.expectAtmState(atm, 'ALARM');
    await command.alerts.expectAlert(atm, atm);
  });

  test('TC-SEC-007 view CCTV; the API is restricted by role', async ({ security, bankApi }) => {
    const atm = atmId(5);
    await security.viewCctv(atm);
    await expect(security.cctvFrame).toHaveAttribute('title', new RegExp(atm));
    await expect(security.cctvFrame.contentFrame().locator('body')).toContainText('CAM-005');

    expect((await bankApi.call('GET', `/vaultops/cctv/${atm}`, { as: 'security' })).status()).toBe(200);
    expect((await bankApi.call('GET', `/vaultops/cctv/${atm}`, { as: 'crew.lead1' })).status()).toBe(403);
  });
});
