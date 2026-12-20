import { Locator, Page } from '@playwright/test';
import { MyAccountPage } from './MyAccountPage';

export class LoginPage {
  private readonly page: Page;

  // Locators
  private readonly emailInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;
  private readonly warningAlert: Locator;

  constructor(page: Page) {
    this.page = page;

    // Initialize locators with CSS selectors
    this.emailInput = page.locator('#input-email');
    this.passwordInput = page.locator('#input-password');
    this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
    this.warningAlert = page.locator('.alert-danger');
  }

  /**
   * Checks whether the login page is displayed
   * @returns True when the login form is visible
   */
  async isLoginPageExists(): Promise<boolean> {
    return await this.emailInput.isVisible();
  }

  /**
   * Logs in with the supplied credentials
   * @param email - Customer email address
   * @param password - Customer password
   * @returns The My Account page
   */
  async login(email: string, password: string): Promise<MyAccountPage> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    return new MyAccountPage(this.page);
  }

  /**
   * Gets the login warning message
   * @returns The warning text
   */
  async getWarningMessage(): Promise<string> {
    return (await this.warningAlert.textContent())?.trim() ?? '';
  }
}
