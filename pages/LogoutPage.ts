import { Locator, Page } from '@playwright/test';
import { HomePage } from './HomePage';

export class LogoutPage {
  private readonly page: Page;

  // Locators
  private readonly heading: Locator;
  private readonly continueButton: Locator;

  constructor(page: Page) {
    this.page = page;

    // Initialize locators with CSS selectors
    this.heading = page.getByRole('heading', { name: /Account Logout/ });
    this.continueButton = page.getByRole('link', { name: 'Continue', exact: true });
  }

  /**
   * Checks whether the logout confirmation is displayed
   * @returns True when the logout heading is visible
   */
  async isLogoutPageExists(): Promise<boolean> {
    return await this.heading.isVisible();
  }

  /**
   * Continues to the homepage
   * @returns The homepage
   */
  async continueToHome(): Promise<HomePage> {
    await this.continueButton.click();
    return new HomePage(this.page);
  }
}
