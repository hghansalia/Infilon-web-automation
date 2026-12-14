import { expect, signIn, test } from '../../fixtures';
import { buildIncident, uniqueTitle } from '../../utils/testData';

test.describe('Incident Management - delete an incident', () => {
  test('[TC-003] reporter deletes an incident they just created @regression', async ({
    page,
    loginPage,
    welcomePage,
    incidentForm,
    incidentReport,
    incidentList,
  }) => {
    // A throw-away incident with its own title, so the main "name" incident is never touched.
    const incident = { ...buildIncident(), title: uniqueTitle() };
    let incidentNumber = '';
    let itemUrl = '';

    await test.step('Log in and create an incident', async () => {
      await signIn(loginPage, welcomePage);
      await welcomePage.startCreateIncident();
      await incidentForm.expectOpen();
      await incidentForm.fillAndCreateAndOpen(incident);
      await incidentReport.expectOpened(incident.title);
      incidentNumber = await incidentReport.getIncidentNumber();
      itemUrl = page.url();
      expect(incidentNumber).toMatch(/^\d+$/);
    });

    await test.step('Delete it from the "More actions" menu and confirm the question', async () => {
      const question = await incidentReport.deleteIncident();
      expect(question).toBe(`Are you sure you want to remove '${incident.title}'?`);
    });

    await test.step('The incident is gone from the Incident reports list', async () => {
      await incidentList.expectOpen();
      await incidentList.filterByTitle(incident.title);
      await incidentList.expectIncidentNotListed(incidentNumber);
    });

    await test.step('Opening the deleted incident shows that it is no longer available', async () => {
      await incidentReport.expectItemRemoved(itemUrl);
    });
  });
});
