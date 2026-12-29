import { expect, type Page } from '@playwright/test';

/** The ATM detail drawer opened from a map pin. */
export class AtmDrawerComponent {
  constructor(private readonly page: Page) {}
  get cash() { return this.root.getByTestId('vo-command-drawer-cash'); }
  get root() { return this.page.getByTestId('vo-command-drawer'); }

  async open(atm: string) {
    await this.page.locator(`.vo-map-atm-${atm}`).click();
    await expect(this.root).toContainText(atm);
  }
  async expectState(state: string) {
    await expect(this.root.getByTestId('vo-command-drawer-state')).toHaveAttribute('data-state', state);
  }
  async expectTicket() { await expect(this.root.getByTestId('vo-command-drawer-ticket')).toContainText('TKT-'); }
}
