import { Locator, Page } from '@playwright/test';
import { MyAccountPage } from './MyAccountPage';

export class RegistrationPage {
  private readonly page: Page;

  // Locators
  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;
  private readonly emailInput: Locator;
  private readonly telephoneInput: Locator;
  private readonly passwordInput: Locator;
  private readonly passwordConfirmationInput: Locator;
  private readonly privacyPolicyCheckbox: Locator;
  private readonly continueButton: Locator;
  private readonly accountCreatedMessage: Locator;

  constructor(page: Page) {
    this.page = page;

    // Initialize locators with CSS selectors
    this.firstNameInput = page.locator('#input-firstname, input[placeholder="First Name"]');
    this.lastNameInput = page.locator('#input-lastname, input[placeholder="Last Name"]');
    this.emailInput = page.locator('#input-email, input[placeholder*="E-Mail"], input[placeholder*="Email"]');
    this.telephoneInput = page.locator('#input-telephone, input[placeholder="Telephone"]');
    this.passwordInput = page.locator('input[type="password"]').first();
    this.passwordConfirmationInput = page.locator('input[type="password"]').nth(1);
    this.privacyPolicyCheckbox = page.locator('input[name="agree"]');
    this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    this.accountCreatedMessage = page.locator('#content h1').filter({
      hasText: /Your Account Has Been Created!|Congratulations! Your new account has been successfully created!/,
    });
  }

  /**
   * Checks whether the registration page is displayed
   * @returns True when the registration form is visible
   */
  async isRegistrationPageExists(): Promise<boolean> {
    await this.firstNameInput.waitFor({ state: 'visible' });
    return true;
  }

  /**
   * Registers a new customer
   * @param customer - Registration field values
   * @returns The My Account page
   */
  async register(customer: {
    firstName: string;
    lastName: string;
    email: string;
    telephone?: string;
    password: string;
  }): Promise<MyAccountPage> {
    await this.firstNameInput.fill(customer.firstName);
    await this.lastNameInput.fill(customer.lastName);
    await this.emailInput.fill(customer.email);
    if (await this.telephoneInput.isVisible()) {
      if (!customer.telephone) {
        throw new Error('Telephone is required by this registration form.');
      }
      await this.telephoneInput.fill(customer.telephone);
    }
    await this.passwordInput.fill(customer.password);
    if (await this.passwordConfirmationInput.count() > 0) {
      await this.passwordConfirmationInput.fill(customer.password);
    }
    await this.privacyPolicyCheckbox.check();
    await this.continueButton.click();
    await this.accountCreatedMessage.waitFor({ state: 'visible' });
    return new MyAccountPage(this.page);
  }

  /**
   * Gets the account-created confirmation text
   * @returns The account-created heading
   */
  async getConfirmationText(): Promise<string> {
    return (await this.page.locator('#content').innerText()).trim();
  }
}
