import { Locator, Page } from '@playwright/test';

export class ProductPage {
  private readonly page: Page;

  // Locators
  private readonly productHeading: Locator;
  private readonly quantityInput: Locator;
  private readonly addToCartButton: Locator;
  private readonly successAlert: Locator;
  private readonly productPrice: Locator;

  constructor(page: Page) {
    this.page = page;

    // Initialize locators with CSS selectors
    this.productHeading = page.getByRole('heading', { level: 1 });
    this.quantityInput = page.locator('#input-quantity');
    this.addToCartButton = page.getByRole('button', { name: 'Add to Cart', exact: true });
    this.successAlert = page.getByText('Success: You have added', { exact: false });
    this.productPrice = page.getByRole('heading', { level: 2 });
  }

  /**
   * Checks whether product details are displayed
   * @returns True when the product heading is visible
   */
  async isProductDetailsExists(): Promise<boolean> {
    await this.productHeading.waitFor({ state: 'visible' });
    return true;
  }

  /**
   * Gets the product name
   * @returns The product name
   */
  async getProductName(): Promise<string> {
    return (await this.productHeading.textContent())?.trim() ?? '';
  }

  /**
   * Gets the displayed product price
   * @returns The product price
   */
  async getProductPrice(): Promise<string> {
    return (await this.productPrice.textContent())?.trim() ?? '';
  }

  /**
   * Sets the product quantity and adds it to the cart
   * @param quantity - Quantity to add
   */
  async addToCart(quantity: string = '1'): Promise<void> {
    await this.quantityInput.fill(quantity);
    await this.addToCartButton.click();
  }

  /**
   * Gets the product-added confirmation message
   * @returns The success alert text
   */
  async getSuccessMessage(): Promise<string> {
    return (await this.successAlert.textContent())?.trim() ?? '';
  }
}
