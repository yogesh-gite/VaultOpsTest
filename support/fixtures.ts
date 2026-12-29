import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { ControlRoomPage } from '../pages/controlRoom.page';
import { CommandPage } from '../pages/command.page';
import { RefillPage } from '../pages/refill.page';
import { AuditPage } from '../pages/audit.page';
import { SecurityPage } from '../pages/security.page';
import { ShellComponent } from '../pages/components/shell.component';
import { SandboxClient, type Sandbox } from './sandbox.client';
import { TestControlClient } from './testControl.client';
import { BankApiClient } from './bankApi.client';
import type { Username } from './config';

/** The server scopes its session cookie to the API; use the same path so it can refresh or clear it. */
const SESSION_COOKIE_PATH = '/playground-api';

type WorkerFixtures = { workerSandbox: Sandbox; workerBankApi: BankApiClient };
type Fixtures = {
  sandbox: Sandbox;
  testControl: TestControlClient;
  loginPage: LoginPage;
  shell: ShellComponent;
  controlRoom: ControlRoomPage;
  command: CommandPage;
  refill: RefillPage;
  audit: AuditPage;
  security: SecurityPage;
  /** The bank's REST API, called as any demo user. */
  bankApi: BankApiClient;
  /** Log in through the real login page as any demo user. */
  loginAs: (user: Username) => Promise<void>;
  /** Start already signed in (session cookie). Use this unless the test is about signing in: logins are rate limited. */
  signInAs: (user: Username) => Promise<void>;
};

export const test = base.extend<Fixtures, WorkerFixtures>({
  // One sandbox per worker (the public server rate-limits creation); reset before every test.
  workerSandbox: [async ({ playwright }, use) => {
    const baseURL = process.env.BASE_URL ?? 'http://localhost:5173';
    const boot = await playwright.request.newContext({ baseURL });
    const client = new SandboxClient(boot);
    const sandbox = await client.create();
    await use(sandbox);
    await client.delete(sandbox);
    await boot.dispose();
  }, { scope: 'worker', timeout: 180_000 }],

  // Shared by the worker so each role logs in once, not once per test.
  workerBankApi: [async ({ playwright, workerSandbox }, use) => {
    const client = new BankApiClient(playwright.request, process.env.BASE_URL ?? 'http://localhost:5173', workerSandbox);
    await use(client);
    await client.dispose();
  }, { scope: 'worker' }],

  sandbox: async ({ workerSandbox, context, baseURL, playwright }, use) => {
    const api = await playwright.request.newContext({ baseURL });
    const tc = new TestControlClient(api, workerSandbox);
    await tc.post('reset');                 // same city/situation/seed, chaos + random events off
    await tc.post('clock', { paused: true }); // never let time run behind a test's back
    await api.dispose();
    await context.addCookies([{ name: 'vo_sandbox', value: workerSandbox.sandboxToken, url: baseURL! }]);
    await use(workerSandbox);
  },
  testControl: async ({ page, sandbox }, use) => { await use(new TestControlClient(page.request, sandbox)); },

  loginPage: async ({ page, sandbox }, use) => { void sandbox; await use(new LoginPage(page)); },
  shell: async ({ page }, use) => { await use(new ShellComponent(page)); },
  controlRoom: async ({ page }, use) => { await use(new ControlRoomPage(page)); },
  command: async ({ page }, use) => { await use(new CommandPage(page)); },
  refill: async ({ page }, use) => { await use(new RefillPage(page)); },
  audit: async ({ page }, use) => { await use(new AuditPage(page)); },
  security: async ({ page }, use) => { await use(new SecurityPage(page)); },
  bankApi: async ({ workerBankApi, sandbox }, use) => { void sandbox; await use(workerBankApi); },

  loginAs: async ({ loginPage }, use) => { await use((user) => loginPage.loginSuccessfully(user)); },
  signInAs: async ({ bankApi, context, baseURL }, use) => {
    await use(async (user) => {
      const { hostname } = new URL(baseURL!);
      await context.addCookies([{ name: 'vo_session', value: await bankApi.tokenFor(user), domain: hostname, path: SESSION_COOKIE_PATH }]);
    });
  },
});

export { expect };
