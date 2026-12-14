import { expect, FrameLocator, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** An opened Incident report item (shown after "Create & open"). */
export class IncidentReportPage extends BasePage {
  readonly itemNumber: Locator;
  readonly titleInput: Locator;
  readonly statusField: Locator;
  readonly submitForValidationButton: Locator;
  readonly incidentLocationField: Locator;
  readonly mapFrame: FrameLocator;
  readonly drawMarkerControl: Locator;
  readonly locationPolygon: Locator;
  readonly markers: Locator;
  readonly moreActionsButton: Locator;
  readonly deleteMenuItem: Locator;
  readonly removedItemMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.itemNumber = page.locator('#newui-itemNumber');
    // The big title in the item header is an editable input, so its text lives in the value.
    this.titleInput = page.locator('input.h2[data-testid="input"]');
    // The "Status" field of the Overview tab. (The step list on the left always shows every
    // status name, so it cannot be used to detect the current status.)
    this.statusField = page.locator('[data-ft-field-label="Status"]').first();
    this.submitForValidationButton = page.getByRole('button', { name: 'Submit for validation' });
    // "Incident location" is a Leaflet site-layout map rendered inside an iframe; the yellow polygon is the
    // area of the selected Location, and the incident can only be marked inside it.
    this.incidentLocationField = page.locator('[data-ft-field-label="Incident location"]');
    this.mapFrame = page.frameLocator('#customViewFrame');
    this.drawMarkerControl = this.mapFrame.getByTitle('Draw a marker');
    this.locationPolygon = this.mapFrame.locator('path.leaflet-interactive');
    this.markers = this.mapFrame.locator('.leaflet-marker-icon');
    // Header "More actions" menu (Save changes / Copy / Email / Print / Delete).
    this.moreActionsButton = page.locator('#optionalHeaderButtonsButton');
    this.deleteMenuItem = page.getByRole('button', { name: /delete/i });
    this.removedItemMessage = page.getByText(/no longer available/i);
  }

  async expectOpened(title: string): Promise<void> {
    await expect(this.itemNumber).toHaveText(/^\d+$/);
    await expect(this.titleInput).toHaveValue(title);
  }

  async getIncidentNumber(): Promise<string> {
    return (await this.itemNumber.innerText()).trim();
  }

  async expectStatus(status: string): Promise<void> {
    await expect(this.statusField).toContainText(status);
  }

  /** Scrolls to the map (it only loads once visible) and waits until it is ready. */
  private async openIncidentLocationMap(): Promise<void> {
    // Let the item's background requests finish so the layout stops shifting under the sticky header/footer.
    await this.page.waitForLoadState('networkidle');
    await this.incidentLocationField.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(this.drawMarkerControl).toBeVisible();
    await expect(this.locationPolygon).toBeVisible();
  }

  /** Marks where the incident occurred: draw-marker tool, then a click in the middle of the location polygon. */
  async markIncidentLocation(): Promise<void> {
    await this.openIncidentLocationMap();
    await expect(this.markers).toHaveCount(0);
    // Retry: the click is rejected while a sticky bar or the map is still moving over the toolbar button.
    await expect(async () => {
      // Centre the tool button itself (the map can be taller than the window, hiding it under the sticky bars).
      await this.drawMarkerControl.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await this.drawMarkerControl.click({ timeout: 5_000 });
    }).toPass({ timeout: 60_000 });
    const box = await this.locationPolygon.boundingBox();
    if (!box) throw new Error('The location polygon on the site layout map has no bounding box');
    // A real mouse click: Leaflet's drawing layer handles the map click, not the SVG element itself.
    await this.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(this.markers).toHaveCount(1);
  }

  /** The marker is saved automatically, so it must still be there after reloading the item. */
  async expectIncidentLocationPersistedAfterReload(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await expect(this.itemNumber).toHaveText(/^\d+$/);
    await this.openIncidentLocationMap();
    await expect(this.markers).toHaveCount(1);
  }

  async submitForValidation(): Promise<void> {
    // The app ignores clicks until its post-creation background requests have finished.
    await this.page.waitForLoadState('networkidle');
    await this.submitForValidationButton.click();
  }

  /**
   * Deletes the incident through "More actions" > "Delete" and accepts the browser confirmation.
   * Returns the confirmation text; the app then goes back to the Incident reports list.
   */
  async deleteIncident(): Promise<string> {
    // Same as for submitting: clicks are ignored until the post-creation requests have finished.
    await this.page.waitForLoadState('networkidle');
    const dialogPromise = this.page.waitForEvent('dialog');
    await this.moreActionsButton.click();
    const clickDone = this.deleteMenuItem.click();
    const dialog = await dialogPromise;
    expect(dialog.type()).toBe('confirm');
    const message = dialog.message();
    await dialog.accept();
    await clickDone;
    await expect(this.page).toHaveURL(/\/workspace\/\d+\/\w+$/);
    return message;
  }

  /** A deleted item's address no longer shows the item. */
  async expectItemRemoved(itemUrl: string): Promise<void> {
    await this.goto(itemUrl);
    await expect(this.removedItemMessage).toBeVisible();
    await expect(this.itemNumber).toHaveCount(0);
  }
}
