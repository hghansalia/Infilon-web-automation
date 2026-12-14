import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Name of the real workspace instance (the "Template" workspace must not be used for incidents). */
export const WORKSPACE = 'Incident Management - Leuven';

export class WelcomePage extends BasePage {
  readonly greeting: Locator;

  constructor(page: Page) {
    super(page);
    this.greeting = page.getByRole('heading', { name: /good (morning|afternoon|evening)/i });
  }

  /** Shortcut tile of the real workspace, identified by the exact text of its title element. */
  private shortcut(title: RegExp): Locator {
    return this.page
      .locator('[data-ft-type="shortcut"]')
      .filter({ has: this.page.locator('[data-ft-component="title"]', { hasText: title }) })
      .filter({ hasText: WORKSPACE });
  }

  async open(): Promise<void> {
    await this.goto('/welcome');
    await this.expectLoaded();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/welcome/);
    await expect(this.greeting).toBeVisible({ timeout: 120_000 });
    // The tiles are rendered after the page's background requests settle.
    await this.page.waitForLoadState('networkidle');
    await expect(this.shortcut(/create new incident report/i)).toHaveCount(1, { timeout: 120_000 });
  }

  async startCreateIncident(): Promise<void> {
    await this.shortcut(/create new incident report/i).locator('[data-ft-component="title"]').click();
  }

  async openIncidentReports(): Promise<void> {
    await this.shortcut(/incident reports(?! assigned)/i).locator('[data-ft-component="title"]').click();
  }
}
