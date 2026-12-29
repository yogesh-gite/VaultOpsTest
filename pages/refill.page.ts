import { expect } from '@playwright/test';
import { ROUTES } from '../support/config';
import { BasePage } from './base.page';

/** Dispatcher's Refill Ops: ticket queue, new-ticket dialog and ticket detail. */
export class RefillPage extends BasePage {
  protected readonly path = ROUTES.refill;

  get rows() { return this.byId('vo-refill-table').locator('tr[data-testid^=vo-refill-row-]'); }
  get emptyMessage() { return this.byId('vo-refill-empty'); }
  get loadError() { return this.byId('vo-refill-load-error'); }
  get newTicketDialog() { return this.byId('vo-refill-new-modal'); }
  get newTicketError() { return this.byId('vo-refill-new-error'); }
  get cancelDialog() { return this.byId('vo-refill-cancel-modal'); }
  get detail() { return this.byId('vo-refill-detail'); }
  row(ticketId: string) { return this.byId(`vo-refill-row-${ticketId}`); }
  rowForAtm(atm: string) { return this.rows.filter({ hasText: atm }); }

  async expectLoaded() { await expect(this.byId('vo-area-refill')).toBeVisible(); }

  async openNewTicket() {
    await this.byId('vo-refill-new-btn').click();
    await expect(this.newTicketDialog).toBeVisible();
  }
  async submitNewTicket() { await this.byId('vo-refill-new-submit').click(); }

  /** Create a ticket through the dialog and return its id (TKT-…), read from the detail panel. */
  async createTicket(atm: string): Promise<string> {
    await this.openNewTicket();
    await this.byId('vo-refill-new-atm').selectOption(atm);
    await this.submitNewTicket();
    await expect(this.detail).toContainText(/TKT-\d+/);
    return (await this.detail.innerText()).match(/TKT-\d+/)![0];
  }

  async search(text: string) {
    await this.byId('vo-refill-filter-q').fill(text);
    await this.byId('vo-refill-filter-apply').click();
  }
  async openTicket(ticketId: string) {
    await this.byId(`vo-refill-open-${ticketId}`).click();
    await expect(this.detail).toContainText(ticketId);
  }
  async openCancelDialog() {
    await this.byId('vo-refill-cancel-btn').click();
    await expect(this.cancelDialog).toBeVisible();
  }
  async keepTicket() { await this.cancelDialog.getByRole('button', { name: 'Keep ticket' }).click(); }
  async confirmCancel(reason: string) {
    await this.byId('vo-refill-cancel-reason-input').fill(reason);
    await this.byId('vo-refill-cancel-confirm').click();
  }
}
