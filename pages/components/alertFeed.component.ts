import { expect, type Locator, type Page } from '@playwright/test';

/** The Command Center alert feed. */
export class AlertFeedComponent {
  constructor(private readonly page: Page) {}

  private get items() {
    return this.page.getByTestId('vo-command-alerts').locator('[data-testid^=vo-command-alert-ALR]');
  }
  alert(text: string | RegExp): Locator { return this.items.filter({ hasText: text }).first(); }
  acknowledgeButton(alert: Locator) { return alert.getByRole('button', { name: 'Acknowledge' }); }

  async acknowledge(text: string | RegExp) {
    const a = this.alert(text);
    await this.acknowledgeButton(a).click();
    await expect(a).toHaveAttribute('data-status', 'acknowledged');
  }
  async expectAlert(text: string | RegExp, atm: string) { await expect(this.alert(text)).toContainText(atm); }
  async expectAcknowledged(text: string | RegExp) {
    await expect(this.alert(text)).toHaveAttribute('data-status', 'acknowledged');
  }
}
