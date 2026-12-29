import { test, expect } from '../../support/fixtures';
import { LANDING, PASSWORD } from '../../support/config';

test.describe('Sign in', () => {
  test('TC-AUTH-003 correct sign-in works after a failed attempt', async ({ loginPage, page, shell }) => {
    await loginPage.login('noc', 'not-the-password');
    await expect(loginPage.error).toHaveText('Invalid username or password');

    await loginPage.password.fill(PASSWORD);
    await loginPage.submitButton.click();
    await expect(page).toHaveURL(LANDING.noc);
    await shell.expectLoggedInAs('NOC Operator');
  });

  test('TC-AUTH-005 "Use" on a demo account fills the form', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.useDemoAccount('dispatcher');
    await expect(loginPage.username).toHaveValue('dispatcher');
    await expect(loginPage.password).toHaveValue(PASSWORD);
    await expect(loginPage.submitButton).toBeEnabled();
  });

  test('TC-AUTH-006 Sign in is disabled until the form is complete', async ({ loginPage }) => {
    await loginPage.goto();
    await expect(loginPage.submitButton).toBeDisabled();
    await loginPage.username.fill('noc');
    await expect(loginPage.submitButton).toBeDisabled();
    await loginPage.password.fill(PASSWORD);
    await expect(loginPage.submitButton).toBeEnabled();
  });
});

test('TC-AUTH-008 switch role without logging out', async ({ signInAs, refill, command, shell }) => {
  await signInAs('dispatcher');
  await refill.goto();
  await shell.expectLoggedInAs('Dispatcher');

  await shell.switchRole('noc'); // also checks the landing page
  await shell.expectLoggedInAs('NOC Operator');
  await command.expectLoaded();
});
