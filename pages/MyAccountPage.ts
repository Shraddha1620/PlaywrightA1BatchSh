import { Locator, Page } from '@playwright/test';

export class MyAccountPage {
  private readonly heading: Locator;
  private readonly accountLinks: Locator;

  constructor(page: Page) {
    // Locators
    this.heading = page.locator('#content').getByRole('heading', { name: 'My Account', exact: true });
    this.accountLinks = page.getByRole('link', { name: 'Logout', exact: true }).first();
  }

  /**
   * Checks whether the My Account page is displayed
   * @returns True when the account heading is visible
   */
  async isMyAccountPageExists(): Promise<boolean> {
    return await this.heading.isVisible();
  }

  /**
   * Checks whether account navigation is visible
   * @returns True when account links are visible
   */
  async isAccountNavigationVisible(): Promise<boolean> {
    return await this.accountLinks.isVisible();
  }
}
