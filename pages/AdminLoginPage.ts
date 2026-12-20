import { Locator, Page } from '@playwright/test';
import { AdminCustomersPage } from './AdminCustomersPage';

export class AdminLoginPage {
  private readonly page: Page;

  // Locators
  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;
  private readonly adminNavigation: Locator;
  private readonly securityNotice: Locator;
  private readonly closeSecurityNoticeButton: Locator;

  constructor(page: Page) {
    this.page = page;

    // Initialize locators with controls verified on the admin login page
    this.usernameInput = page.getByLabel('Username');
    this.passwordInput = page.getByLabel('Password');
    this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
    this.adminNavigation = page.locator('#menu');
    this.securityNotice = page.locator('#modal-security');
    this.closeSecurityNoticeButton = this.securityNotice.locator('button.btn-close');
  }

  /**
   * Signs in to the OpenCart administration portal
   * @param adminUrl - Administration portal URL
   * @param username - Configured administrator username
   * @param password - Configured administrator password
   * @returns The customer administration page object
   */
  async login(adminUrl: string, username: string, password: string): Promise<AdminCustomersPage> {
    await this.page.goto(adminUrl);
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await this.adminNavigation.waitFor({ state: 'visible' });
    if (await this.securityNotice.isVisible()) {
      await this.closeSecurityNoticeButton.click();
    }

    return new AdminCustomersPage(this.page);
  }
}
