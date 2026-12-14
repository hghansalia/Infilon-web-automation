import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** "Incident reports" list. Columns: Nr, Title, Description, Date of occurrence, Assigned to, Status. */
export class IncidentListPage extends BasePage {
  readonly titleFilter: Locator;
  readonly filterToggle: Locator;
  /** The funnel in the filter row that applies the typed criteria (not the header toggle that shows/hides the row). */
  readonly applyFilterButton: Locator;
  readonly rows: Locator;

  constructor(page: Page) {
    super(page);
    this.titleFilter = page.locator('[data-ft-column-label="Title"] input').first();
    this.filterToggle = page.locator('#datalist_filter_button');
    this.applyFilterButton = page.locator('table.filtermode a.search');
    this.rows = page.locator('li.item[data-itemid]');
  }

  async expectOpen(): Promise<void> {
    await expect(this.page).toHaveURL(/\/workspace\/\d+\/\w+$/);
    await expect(this.filterToggle).toBeVisible();
    await this.page.waitForLoadState('networkidle');
  }

  /** The header filter row can be hidden (the app remembers the choice per user), so show it if needed. */
  private async ensureFilterRowVisible(): Promise<void> {
    if ((await this.titleFilter.count()) === 0) {
      await this.filterToggle.click();
    }
    await expect(this.titleFilter).toBeVisible();
  }

  /** Types the title into the Title column filter and applies it with the Filter (funnel) icon. */
  async filterByTitle(title: string): Promise<void> {
    await this.ensureFilterRowVisible();
    await this.titleFilter.fill(title);
    await this.applyFilterButton.click();
  }

  /** A single row, identified by its unique incident number (titles are not unique). */
  rowByNumber(incidentNumber: string): Locator {
    return this.rows.filter({
      has: this.page.locator('[data-ft-column-label="Nr"]', { hasText: incidentNumber }),
    });
  }

  async expectIncidentListed(incidentNumber: string, title: string, status: string): Promise<void> {
    const row = this.rowByNumber(incidentNumber);
    await expect(row).toHaveCount(1);
    await expect(row.locator('[data-ft-column-label="Title"]')).toContainText(title);
    await expect(row.locator('[data-ft-column-label="Status"]')).toContainText(status);
  }

  /** Waits until the list has finished reloading after a filter change. */
  private async waitUntilListSettled(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await expect(this.page.locator('[data-ft-loading="true"]')).toHaveCount(0);
  }

  /** After filtering by title, no row with that incident number remains (e.g. after deleting it). */
  async expectIncidentNotListed(incidentNumber: string): Promise<void> {
    await this.waitUntilListSettled();
    await expect(this.rowByNumber(incidentNumber)).toHaveCount(0);
  }

  /** After filtering by title, the list is empty (e.g. nothing was created). */
  async expectNoIncidents(): Promise<void> {
    await this.waitUntilListSettled();
    await expect(this.rows).toHaveCount(0);
  }
}
