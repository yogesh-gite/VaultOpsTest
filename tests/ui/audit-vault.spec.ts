import { readFile } from 'node:fs/promises';
import { test, expect } from '../../support/fixtures';

test.describe('Audit Vault', () => {
  test('TC-AUD-001 filter by LOGIN_FAILED, then clear', async ({ signInAs, audit, bankApi }) => {
    expect((await bankApi.login({ username: 'noc', password: 'not-the-password' })).status).toBe(401);
    await signInAs('auditor');
    await audit.goto();
    await expect(audit.rowsWithAction('SANDBOX_RESET')).not.toHaveCount(0);

    await audit.filterByAction('LOGIN_FAILED');
    await expect(audit.rows).toHaveCount(1);
    await expect(audit.rowsWithAction('LOGIN_FAILED')).toHaveCount(1);

    await audit.clearFilters();
    await expect(audit.rowsWithAction('SANDBOX_RESET')).not.toHaveCount(0);
  });

  test('TC-AUD-004 export the audit trail as CSV', async ({ signInAs, audit, bankApi }) => {
    expect((await bankApi.login({ username: 'noc', password: 'not-the-password' })).status).toBe(401);
    await signInAs('auditor');
    await audit.goto();
    await audit.filterByAction('LOGIN_FAILED'); // a fixed set: the page itself keeps adding UI events
    await expect(audit.rows).toHaveCount(1);

    const download = await audit.exportCsv();
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
    const lines = (await readFile(await download.path(), 'utf8')).replace(/^\uFEFF/, '').trim().split(/\r?\n/);
    expect(lines[0]).toMatch(/^seq,simTime,.*,action,.*,correlationId,.*,hash$/);
    const { total } = await bankApi.getJson('/vaultops/audit?action=LOGIN_FAILED', 'auditor');
    expect(lines.slice(1)).toHaveLength(total);
  });
});
