import { expect, signIn, test } from '../../fixtures';
import { buildIncident } from '../../utils/testData';

test.describe('Incident Management - create and track an incident', () => {
  test('[TC-001] reporter creates an incident, submits it for validation and finds it in the list @smoke', async ({
    loginPage,
    welcomePage,
    incidentForm,
    incidentReport,
    incidentList,
  }) => {
    const incident = buildIncident();
    let incidentNumber = '';

    await test.step('Log in and land on the Welcome page', async () => {
      await signIn(loginPage, welcomePage);
    });

    await test.step('Open the creation form via the "Create new incident report" shortcut', async () => {
      await welcomePage.startCreateIncident();
      await incidentForm.expectOpen();
    });

    await test.step('Fill the mandatory fields (location "Production Area") and Create & open', async () => {
      await incidentForm.fillAndCreateAndOpen(incident);
      await incidentReport.expectOpened(incident.title);
      await incidentReport.expectStatus('Incident Created');
      incidentNumber = await incidentReport.getIncidentNumber();
      expect(incidentNumber).toMatch(/^\d+$/);
    });

    await test.step('Set the location where the incident occurred (marker on the site layout map)', async () => {
      await incidentReport.markIncidentLocation();
      await incidentReport.expectIncidentLocationPersistedAfterReload();
    });

    await test.step('Submit the incident for validation', async () => {
      await incidentReport.submitForValidation();
      await incidentReport.expectStatus('Incident Validation');
    });

    await test.step('Find the incident in the Incident reports list with its new status', async () => {
      await welcomePage.open();
      await welcomePage.openIncidentReports();
      await incidentList.expectOpen();
      await incidentList.filterByTitle(incident.title);
      await incidentList.expectIncidentListed(incidentNumber, incident.title, 'Incident Validation');
    });
  });
});
