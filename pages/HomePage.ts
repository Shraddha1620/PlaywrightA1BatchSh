import { Locator, Page } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { LogoutPage } from './LogoutPage';
import { RegistrationPage } from './RegistrationPage';
import { SearchResultsPage } from './SearchResultsPage';

export class HomePage {
  private readonly page: Page;

  // Locators
  private readonly myAccountControl: Locator;
  private readonly registerLink: Locator;
  private readonly loginLink: Locator;
  private readonly logoutLink: Locator;
  private readonly searchInput: Locator;

  constructor(page: Page) {
    this.page = page;

    // Initialize locators with CSS selectors
    const topNavigation = page.getByRole('navigation').first();
    this.myAccountControl = topNavigation
      .getByRole('button', { name: /My Account/ })
      .or(topNavigation.getByRole('link', { name: /My Account/ }))
      .first();
    this.registerLink = page.getByRole('link', { name: 'Register', exact: true }).first();
    this.loginLink = page.getByRole('link', { name: 'Login', exact: true }).first();
    this.logoutLink = page.getByRole('link', { name: 'Logout', exact: true }).first();
    this.searchInput = page.getByRole('textbox', { name: 'Search', exact: true });
  }

  /**
   * Navigates to the storefront home page
   */
  async navigateToHome(): Promise<void> {
    await this.page.locator('a[href*="route=common/home"]').first().click();
  }

  /**
   * Opens the registration page
   * @returns The registration page
   */
  async openRegistration(): Promise<RegistrationPage> {
    if (!(await this.registerLink.isVisible())) {
      await this.myAccountControl.click();
    }
    await this.registerLink.click();
    return new RegistrationPage(this.page);
  }

  /**
   * Opens the login page
   * @returns The login page
   */
  async openLogin(): Promise<LoginPage> {
    if (!(await this.loginLink.isVisible())) {
      await this.myAccountControl.click();
    }
    await this.loginLink.click();
    return new LoginPage(this.page);
  }

  /**
   * Logs out from the account menu
   * @returns The logout page
   */
  async openLogout(): Promise<LogoutPage> {
    if (!(await this.logoutLink.isVisible())) {
      await this.myAccountControl.click();
    }
    await this.logoutLink.click();
    return new LogoutPage(this.page);
  }

  /**
   * Searches for a product
   * @param productName - Product name to search for
   * @returns The search results page
   */
  async searchForProduct(productName: string): Promise<SearchResultsPage> {
    await this.searchInput.fill(productName);
    await Promise.all([
      this.page.waitForURL(/route=product\/search/),
      this.searchInput.press('Enter'),
    ]);
    return new SearchResultsPage(this.page);
  }

  /**
   * Checks whether authenticated account options are unavailable
   * @returns True when Logout is not visible
   */
  async isLoggedOut(): Promise<boolean> {
    if (!(await this.loginLink.isVisible())) {
      await this.myAccountControl.click();
    }
    return (await this.loginLink.isVisible()) && !(await this.logoutLink.isVisible());
  }
}
