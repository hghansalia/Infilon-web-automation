import { expect, signIn, test } from '../../fixtures';
import { uniqueTitle } from '../../utils/testData';

test.describe('Incident Management - mandatory fields on creation', () => {
  test('[TC-002] incident cannot be created while mandatory fields are missing @regression', async ({
    loginPage,
    welcomePage,
    incidentForm,
    incidentList,
  }) => {
    const title = uniqueTitle();

    await test.step('Log in and open the creation form', async () => {
      await signIn(loginPage, welcomePage);
      await welcomePage.startCreateIncident();
      await incidentForm.expectOpen();
    });

    await test.step('Submitting an empty form is refused: the title is required', async () => {
      const problems = await incidentForm.submitExpectingValidationAlert();
      expect(problems).toEqual(['Please give a valid title.']);
      await incidentForm.expectStillOpen();
    });

    await test.step('With only the title filled, every other mandatory field is reported', async () => {
      await incidentForm.setTitle(title);
      const problems = await incidentForm.submitExpectingValidationAlert();
      expect(problems).toEqual([
        'Please select a valid value for Type',
        'Please enter a value for Description',
        'Please enter a value for Date of occurrence',
        'Please select a valid value for Location',
      ]);
      await incidentForm.expectStillOpen();
    });

    await test.step('Cancel the form and confirm that no incident was created', async () => {
      await incidentForm.cancel();
      await welcomePage.open();
      await welcomePage.openIncidentReports();
      await incidentList.expectOpen();
      await incidentList.filterByTitle(title);
      await incidentList.expectNoIncidents();
    });
  });
});
