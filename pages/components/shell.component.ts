import { expect, type Page } from '@playwright/test';
import { LANDING, type Username } from '../../support/config';

/** The app shell shown on every mini site: sandbox banner, top bar, nav, role switch, toasts. */
export class ShellComponent {
  constructor(private readonly page: Page) {}

  get logoutButton() { return this.page.getByTestId('vo-logout-btn'); }
  get topbarUser() { return this.page.getByTestId('vo-topbar-user'); }
  get simulatorBadge() { return this.page.getByTestId('vo-sim-badge'); }
  get toast() { return this.page.getByTestId('vo-toast'); }
  get accessDenied() { return this.page.getByTestId('vo-403'); }
  navLink(area: 'command' | 'refill' | 'security' | 'audit' | 'scanner' | 'inbox' | 'control-room') {
    return this.page.getByTestId(`vo-nav-${area}`);
  }

  async switchRole(to: Username) {
    await this.page.getByTestId('vo-role-switch').click();
    await this.page.getByTestId(`vo-role-switch-${to}`).click();
    await expect(this.page).toHaveURL(LANDING[to]); // wait for the redirect to the new role's home
    await expect(this.logoutButton).toBeVisible();
  }
  async logout() { await this.logoutButton.click(); await expect(this.page).toHaveURL(/\/login/); }

  async expectLoggedInAs(text: string | RegExp) { await expect(this.topbarUser).toContainText(text); }
  async expectSimulatorMode() { await expect(this.simulatorBadge).toHaveText(/outside the bank/i); }
  async expectAccessDenied() { await expect(this.accessDenied).toBeVisible(); }
}
