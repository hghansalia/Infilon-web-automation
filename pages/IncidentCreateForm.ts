import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export type IncidentType = 'Incident' | 'Near miss';

export interface IncidentInput {
  title: string;
  type: IncidentType;
  description: string;
  /** Location title as configured in Shared Data (the list contains e.g. "Production Area"). */
  location: string;
}

/**
 * Modal "Create new 'Incident reports' item".
 * Fields are addressed through the app's own `data-ft-field-label` hooks, not auto-generated ids.
 */
export class IncidentCreateForm extends BasePage {
  readonly heading: Locator;
  readonly createAndOpenButton: Locator;
  readonly cancelLink: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByText(/Create new 'Incident reports' item/i);
    this.createAndOpenButton = page.getByText('Create & open', { exact: true });
    this.cancelLink = page.locator('a.cancel');
  }

  private field(label: string): Locator {
    return this.page.locator(`[data-ft-field-label="${label}"]`);
  }

  async expectOpen(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.field('Title').locator('input')).toBeVisible();
  }

  async setTitle(title: string): Promise<void> {
    await this.field('Title').locator('input').fill(title);
  }

  async setType(type: IncidentType): Promise<void> {
    const option = this.field('Type').locator('.button').filter({ hasText: new RegExp(`^${type}$`) });
    await option.click();
    await expect(option).toHaveClass(/selected/);
  }

  async setDescription(description: string): Promise<void> {
    await this.field('Description').locator('textarea').fill(description);
  }

  /** Picks today's date in the calendar (the input then shows it as DD/MM/YYYY). */
  async setDateOfOccurrenceToday(): Promise<void> {
    await this.field('Date of occurrence').click();
    await this.page.locator('table.datepicker td.today a').click();
    await expect(this.field('Date of occurrence').locator('input')).not.toHaveValue('');
  }

  async selectLocation(location: string): Promise<void> {
    await this.field('Location').locator('.itemselect-edit').click();
    // Match the row by its Title column (an outer list element also contains every title).
    const row = this.page.locator('li.item[data-itemid]').filter({
      has: this.page.locator('[data-ft-column-label="Title"]', {
        hasText: new RegExp(`^${location}$`),
      }),
    });
    await row.locator('input[type="checkbox"]').check();
    await this.page.getByText('Confirm selection').click();
    await expect(this.field('Location')).toContainText(location);
  }

  async createAndOpen(): Promise<void> {
    await this.createAndOpenButton.click();
  }

  /**
   * Clicks "Create & open" while required fields are missing. The app then shows a browser alert listing the
   * problems and keeps the form open. Returns the alert text, split into one entry per problem.
   */
  async submitExpectingValidationAlert(): Promise<string[]> {
    const dialogPromise = this.page.waitForEvent('dialog');
    const clickDone = this.createAndOpenButton.click();
    const dialog = await dialogPromise;
    expect(dialog.type()).toBe('alert');
    const lines = dialog
      .message()
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    await dialog.dismiss();
    await clickDone;
    return lines;
  }

  async expectStillOpen(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  async cancel(): Promise<void> {
    // Closing a form with unsaved input asks for confirmation (native confirm dialog).
    let message = '';
    this.page.once('dialog', async (dialog) => {
      message = `${dialog.type()}: ${dialog.message()}`;
      await dialog.accept();
    });
    await this.cancelLink.click();
    await expect(this.heading).toBeHidden();
    expect(message).toMatch(/^confirm: .*all changes will be lost/is);
  }

  async fillAndCreateAndOpen(input: IncidentInput): Promise<void> {
    await this.setTitle(input.title);
    await this.setType(input.type);
    await this.setDescription(input.description);
    await this.setDateOfOccurrenceToday();
    await this.selectLocation(input.location);
    await this.createAndOpen();
  }
}
