import { expect, type Locator, type Page } from '@playwright/test';

/** Parent of every page object: shared navigation and a tiny helper vocabulary. */
export abstract class BasePage {
  /** Path fragment that identifies this page in the URL. */
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  protected byId(id: string): Locator { return this.page.getByTestId(id); }

  async goto() { await this.page.goto(this.path); await this.expectLoaded(); }
  abstract expectLoaded(): Promise<void>;

  async expectUrl() { await expect(this.page).toHaveURL(new RegExp(this.path)); }
}
