import { expect } from '@playwright/test';
import { ROUTES } from '../support/config';
import { BasePage } from './base.page';
import { AlertFeedComponent } from './components/alertFeed.component';
import { AtmDrawerComponent } from './components/atmDrawer.component';

/** NOC's Command Center: KPIs, map, ATM table, alert feed, ATM drawer. */
export class CommandPage extends BasePage {
  protected readonly path = ROUTES.command;
  readonly alerts = new AlertFeedComponent(this.page);
  readonly drawer = new AtmDrawerComponent(this.page);

  async expectLoaded() { await expect(this.byId('vo-command-map')).toBeVisible(); }

  async openFromNav() {
    await this.byId('vo-nav-command').click();
    await this.expectUrl();
    await this.expectLoaded();
  }

  atmRow(atm: string) { return this.byId(`vo-command-atm-row-${atm}`); }
  async expectAtmState(atm: string, state: string) { await expect(this.atmRow(atm)).toHaveAttribute('data-state', state); }
  async expectAtmNotState(atm: string, state: string) { await expect(this.atmRow(atm)).not.toHaveAttribute('data-state', state); }
  async expectActiveAlarms(count: number) { await expect(this.byId('vo-command-kpi-alarms-value')).toHaveText(String(count)); }
}
