import { expect } from '@playwright/test';
import { ROUTES } from '../support/config';
import { BasePage } from './base.page';

/** Audit Vault: filterable event log and exports. */
export class AuditPage extends BasePage {
  protected readonly path = ROUTES.audit;

  get rows() { return this.byId('vo-audit-row'); }
  rowsWithAction(action: string) { return this.byId('vo-audit-table').locator(`tr[data-action="${action}"]`); }

  async expectLoaded() { await expect(this.byId('vo-area-audit')).toBeVisible(); }

  async filterByAction(action: string) {
    await this.byId('vo-audit-filter-action').fill(action);
    await this.byId('vo-audit-filter-apply').click();
  }
  async clearFilters() { await this.byId('vo-audit-filter-clear').click(); }

  async exportCsv() {
    const download = this.page.waitForEvent('download');
    await this.byId('vo-audit-export-btn').click();
    return download;
  }
}
