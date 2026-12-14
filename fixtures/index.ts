import { test as base, expect } from '@playwright/test';
import { IncidentCreateForm } from '../pages/IncidentCreateForm';
import { IncidentListPage } from '../pages/IncidentListPage';
import { IncidentReportPage } from '../pages/IncidentReportPage';
import { LoginPage } from '../pages/LoginPage';
import { WelcomePage } from '../pages/WelcomePage';
import { credentials } from '../utils/testData';

type Pages = {
  loginPage: LoginPage;
  welcomePage: WelcomePage;
  incidentForm: IncidentCreateForm;
  incidentReport: IncidentReportPage;
  incidentList: IncidentListPage;
};

export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  welcomePage: async ({ page }, use) => use(new WelcomePage(page)),
  incidentForm: async ({ page }, use) => use(new IncidentCreateForm(page)),
  incidentReport: async ({ page }, use) => use(new IncidentReportPage(page)),
  incidentList: async ({ page }, use) => use(new IncidentListPage(page)),
});

/** Logs in through the UI and waits for the welcome page. */
export async function signIn(loginPage: LoginPage, welcomePage: WelcomePage): Promise<void> {
  const { username, password } = credentials();
  await loginPage.open();
  await loginPage.login(username, password);
  await welcomePage.expectLoaded();
}

export { expect };
