import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { ControlRoomPage } from '../pages/controlRoom.page';
import { CommandPage } from '../pages/command.page';
import { ShellComponent } from '../pages/components/shell.component';
import { SandboxClient, type Sandbox } from './sandbox.client';
import { TestControlClient } from './testControl.client';
import type { Username } from './config';

type WorkerFixtures = { workerSandbox: Sandbox };
type Fixtures = {
  sandbox: Sandbox;
  testControl: TestControlClient;
  loginPage: LoginPage;
  shell: ShellComponent;
  controlRoom: ControlRoomPage;
  command: CommandPage;
  /** Log in through the real login page as any demo user. */
  loginAs: (user: Username) => Promise<void>;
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

  loginAs: async ({ loginPage }, use) => { await use((user) => loginPage.loginSuccessfully(user)); },
});

export { expect };
