import { Locator, Page } from '@playwright/test';

export type AdminCustomerDetails = {
  firstName: string;
  lastName: string;
  email: string;
  enabled: boolean;
};

export class AdminCustomersPage {
  private readonly page: Page;

  // Locators
  private readonly customerMenu: Locator;
  private readonly customersLink: Locator;
  private readonly emailFilter: Locator;
  private readonly filterButton: Locator;
  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;
  private readonly customerEmailInput: Locator;
  private readonly statusCheckbox: Locator;

  constructor(page: Page) {
    this.page = page;

    // Initialize locators with controls verified in the OpenCart admin templates
    this.customerMenu = page.locator('#menu-customer > a');
    this.customersLink = page.locator('#menu-customer a[href*="route=customer/customer&"]');
    this.emailFilter = page.locator('#input-email');
    this.filterButton = page.locator('#button-filter');
    this.firstNameInput = page.locator('#input-firstname');
    this.lastNameInput = page.locator('#input-lastname');
    this.customerEmailInput = page.locator('#input-email');
    this.statusCheckbox = page.locator('#input-status');
  }

  /**
   * Opens the customer list in the administration portal
   */
  async openCustomers(): Promise<void> {
    await this.customerMenu.click();
    await this.customersLink.click();
    await this.emailFilter.waitFor({ state: 'visible' });
  }

  /**
   * Searches for a customer by email
   * @param email - Unique customer email address
   */
  async searchCustomerByEmail(email: string): Promise<void> {
    await this.emailFilter.fill(email);
    await this.filterButton.click();
    await this.customerRow(email).waitFor({ state: 'visible' });
  }

  /**
   * Checks whether a customer appears in the filtered customer list
   * @param email - Customer email address
   * @returns True when the customer row is present
   */
  async isCustomerVisible(email: string): Promise<boolean> {
    return (await this.customerRow(email).count()) > 0;
  }

  /**
   * Opens the matching customer record
   * @param email - Customer email address
   */
  async openCustomerDetails(email: string): Promise<void> {
    await this.customerRow(email).locator('a').first().click();
    await this.firstNameInput.waitFor({ state: 'visible' });
  }

  /**
   * Reads the current customer record values
   * @returns Customer fields shown in the administration form
   */
  async getCustomerDetails(): Promise<AdminCustomerDetails> {
    return {
      firstName: await this.firstNameInput.inputValue(),
      lastName: await this.lastNameInput.inputValue(),
      email: await this.customerEmailInput.inputValue(),
      enabled: await this.statusCheckbox.isChecked(),
    };
  }

  private customerRow(email: string): Locator {
    return this.page.locator('#customer tbody tr').filter({
      has: this.page.getByText(email, { exact: true }),
    });
  }
}
