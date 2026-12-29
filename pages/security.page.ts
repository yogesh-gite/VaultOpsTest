import { expect } from '@playwright/test';
import { ROUTES } from '../support/config';
import { BasePage } from './base.page';

/** Security Portal: alarms, CCTV, incidents and the guard roster. */
export class SecurityPage extends BasePage {
  protected readonly path = ROUTES.security;

  get guardRows() { return this.byId('vo-security-roster').locator('tr[data-testid^=vo-security-guard-]'); }
  get cctvFrame() { return this.byId('vo-security-cctv-frame'); }
  get incidentNotes() { return this.byId('vo-security-incident-notes'); }
  get incidentRows() { return this.byId('vo-security-incident-table').locator('tr[data-testid^=vo-security-incident-row-]'); }
  incidentRow(id: string) { return this.byId(`vo-security-incident-row-${id}`); }
  kpi(id: 'alarms' | 'incidents' | 'unauthorized' | 'guards') { return this.byId(`vo-security-kpi-${id}-value`); }

  async expectLoaded() { await expect(this.byId('vo-area-security')).toBeVisible(); }

  async createIncident(atm: string, title: string) {
    await this.byId('vo-security-incident-new').click();
    await this.byId('vo-security-incident-atm').selectOption(atm);
    await this.byId('vo-security-incident-title').fill(title);
    await this.byId('vo-security-incident-save').click();
  }
  async openIncident(id: string) { await this.byId(`vo-security-incident-open-${id}`).click(); }
  async addNote(text: string) {
    await this.byId('vo-security-incident-note').fill(text);
    await this.byId('vo-security-incident-note-add').click();
  }
  /** Delete the open incident, accepting the browser's confirm box. */
  async deleteIncident() {
    this.page.once('dialog', (d) => d.accept());
    await this.byId('vo-security-incident-delete').click();
  }

  async raiseAlarm(atm: string, reason: string) {
    await this.byId('vo-security-raise-toggle').click();
    await this.byId('vo-security-raise-atm').selectOption(atm);
    await this.byId('vo-security-raise-reason').fill(reason);
    await this.byId('vo-security-raise-submit').click();
  }
  async viewCctv(atm: string) { await this.byId('vo-security-cctv-atm').selectOption(atm); }
}
