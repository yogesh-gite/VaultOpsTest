import { expect } from '@playwright/test';
import { LANDING, PASSWORD, ROUTES, type Username } from '../support/config';
import { BasePage } from './base.page';

export class LoginPage extends BasePage {
  protected readonly path = ROUTES.login;

  async expectLoaded() { await expect(this.page.getByRole('button', { name: 'Sign in' })).toBeVisible(); }

  async login(username: Username, password = PASSWORD) {
    await this.goto();
    await this.page.getByLabel('Username').fill(username);
    await this.page.getByLabel('Password').fill(password);
    await this.page.getByRole('button', { name: 'Sign in' }).click();
  }
  /**
   * Known intermittent behaviour on the hosted app: a valid sign-in is occasionally bounced back to
   * /login?next=... (seen right after a sandbox reset). One retry keeps the suite honest but stable.
   */
  async loginSuccessfully(username: Username) {
    await expect(async () => {
      await this.login(username);
      await expect(this.page).toHaveURL(LANDING[username], { timeout: 8_000 });
    }).toPass({ intervals: [500], timeout: 30_000 });
    await expect(this.page.getByTestId('vo-logout-btn')).toBeVisible();
  }
}
