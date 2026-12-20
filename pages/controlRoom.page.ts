import { expect } from '@playwright/test';
import { ROUTES, type FaultType, type SecurityEvent } from '../support/config';
import { BasePage } from './base.page';

type Tab = 'time' | 'cash' | 'faults' | 'security' | 'vans';

/** Test Simulator's Control Room: every control that changes or breaks the world on purpose. */
export class ControlRoomPage extends BasePage {
  protected readonly path = ROUTES.controlRoom;

  async expectLoaded() { await expect(this.byId('vo-area-control-room')).toBeVisible(); }

  /** Open via the nav link (the user's path) and wait for the area to render. */
  async openFromNav() {
    await this.byId('vo-nav-control-room').click();
    await this.expectUrl();
    await this.expectLoaded();
  }
  private async selectTab(tab: Tab) { await this.byId(`vo-sim-tab-${tab}`).click(); }

  async injectFault(atm: string, fault: FaultType, durationMinutes?: number) {
    await this.selectTab('faults');
    await this.byId('vo-sim-faults-atm').selectOption(atm);
    await this.byId('vo-sim-faults-type').selectOption(fault);
    if (durationMinutes) await this.byId('vo-sim-faults-duration').fill(String(durationMinutes));
    await this.byId('vo-sim-faults-inject').click();
    await expect(this.byId(`vo-sim-faults-${atm}-${fault}`)).toBeVisible();
  }

  async triggerSecurityEvent(atm: string, event: SecurityEvent) {
    await this.selectTab('security');
    await this.byId('vo-sim-security-atm').selectOption(atm);
    await this.byId('vo-sim-security-event').selectOption(event);
    await this.byId('vo-sim-security-trigger').click();
  }

  async makeCashLow(atm: string) {
    await this.selectTab('cash');
    await this.byId('vo-sim-cash-atm').selectOption(atm);
    await this.byId('vo-sim-cash-low').click();
    await expect(this.byId('vo-toast')).toContainText(`${atm} set to LOW`);
  }

  async setSpeedAndPlay(speed: 1 | 10 | 60 | 600) {
    await this.selectTab('time');
    await this.byId(`vo-sim-time-speed-${speed}`).click();
    await this.byId('vo-sim-time-play').click();
  }
}
