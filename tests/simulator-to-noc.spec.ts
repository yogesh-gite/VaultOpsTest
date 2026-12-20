/**
 * Flow: Test Simulator breaks something in the Control Room → Switch role to NOC →
 * the Command Center shows it. City / situation come from CITY / SITUATION in .env.
 */
import { test, expect } from '../support/fixtures';
import { atmId, FAULTS, type FaultType, type SecurityEvent } from '../support/config';

test.describe('Simulator triggers a fault → NOC sees it', () => {
  for (const fault of Object.keys(FAULTS) as FaultType[]) {
    test(fault, async ({ loginAs, shell, controlRoom, command }) => {
      const atm = atmId(7);
      const spec = FAULTS[fault];

      await loginAs('test_simulator');
      await shell.expectSimulatorMode();
      await controlRoom.openFromNav();
      await controlRoom.injectFault(atm, fault);

      await shell.switchRole('noc');
      await shell.expectLoggedInAs(/noc/i);
      await command.openFromNav();

      await command.alerts.expectAlert(spec.label, atm);
      if ('atmState' in spec) await command.expectAtmState(atm, spec.atmState);
    });
  }

  test('NOC acknowledges the alert and it stays acknowledged after reload', async ({ loginAs, shell, controlRoom, command, page }) => {
    const atm = atmId(5);
    const label = FAULTS.DOOR_SENSOR_STUCK.label;
    await loginAs('test_simulator');
    await controlRoom.openFromNav();
    await controlRoom.injectFault(atm, 'DOOR_SENSOR_STUCK');

    await shell.switchRole('noc');
    await command.openFromNav();
    await command.alerts.acknowledge(label);

    await page.reload();
    await command.alerts.expectAcknowledged(label);
  });
});

test.describe('Simulator triggers a security event → NOC sees the ALARM', () => {
  for (const event of ['UNAUTHORIZED_DOOR_OPEN', 'VIBRATION_TAMPER'] as SecurityEvent[]) {
    test(event, async ({ loginAs, shell, controlRoom, command }) => {
      const atm = atmId(9);
      await loginAs('test_simulator');
      await controlRoom.openFromNav();
      await controlRoom.triggerSecurityEvent(atm, event);

      await shell.switchRole('noc');
      await command.openFromNav();
      await command.expectAtmState(atm, 'ALARM');
      await command.expectActiveAlarms(1);
    });
  }
});

test('Simulator makes an ATM low on cash → NOC sees LOW_CASH and a ticket', async ({ loginAs, shell, controlRoom, command }) => {
  const atm = atmId(14);
  await loginAs('test_simulator');
  await controlRoom.openFromNav();
  await controlRoom.makeCashLow(atm);

  await shell.switchRole('noc');
  await command.openFromNav();
  await command.expectAtmState(atm, 'LOW_CASH');
  await command.drawer.open(atm);
  await command.drawer.expectTicket();
});

test('NOC sees a fault live, without reload', async ({ loginAs, command, testControl }) => {
  const atm = atmId(3);
  await loginAs('noc');
  await command.openFromNav();
  await command.expectAtmNotState(atm, 'OUT_OF_SERVICE');

  await testControl.injectFault(atm, 'NETWORK_DOWN');

  await command.expectAtmState(atm, 'OUT_OF_SERVICE'); // pushed over the socket
  await command.alerts.expectAlert(FAULTS.NETWORK_DOWN.label, atm);
});

test('Role boundaries: NOC is denied the Control Room; Simulator cannot acknowledge', async ({ page, loginAs, shell, command, testControl }) => {
  const atm = atmId(2);
  await testControl.injectFault(atm, 'TEMP_HIGH');

  await loginAs('noc');
  await page.goto('/playground/vaultops/control-room');
  await shell.expectAccessDenied();

  // leave the 403 page first: a role switch redirects to the new role's home, so don't start from it
  await command.openFromNav();
  await shell.switchRole('test_simulator');
  await command.openFromNav();
  const alert = command.alerts.alert(FAULTS.TEMP_HIGH.label);
  await expect(alert).toBeVisible();
  await expect(command.alerts.acknowledgeButton(alert)).toHaveCount(0);
});
