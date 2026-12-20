import { Locator, Page } from '@playwright/test';

export class ShoppingCartPage {
  private readonly page: Page;

  // Locators
  private readonly heading: Locator;
  private readonly cartTable: Locator;

  constructor(page: Page) {
    this.page = page;

    // Initialize locators with CSS selectors
    this.heading = page.getByRole('heading', { name: /Shopping Cart/ });
    this.cartTable = page.getByRole('table');
  }

  /**
   * Opens the shopping cart
   * @returns The shopping cart page
   */
  async openCart(): Promise<ShoppingCartPage> {
    await this.page.getByRole('link', { name: /Shopping Cart/ }).first().click();
    return this;
  }

  /**
   * Checks whether the shopping cart page is displayed
   * @returns True when the cart heading is visible
   */
  async isShoppingCartPageExists(): Promise<boolean> {
    return await this.heading.isVisible();
  }

  /**
   * Gets cart quantity for a product
   * @param productName - Product name to find
   * @returns The displayed quantity
   */
  async getProductQuantity(productName: string): Promise<string> {
    const row = this.cartTable.getByRole('row').filter({ hasText: productName });
    return await row.getByRole('textbox').inputValue();
  }

  /**
   * Checks whether a product is present in the cart
   * @param productName - Product name to find
   * @returns True when the product appears in the cart
   */
  async isProductInCart(productName: string): Promise<boolean> {
    const row = this.cartTable.getByRole('row').filter({ hasText: productName });
    return await row.isVisible();
  }

  /**
   * Gets the unit price displayed for a product in the cart
   * @param productName - Product name to find
   * @returns The displayed unit price
   */
  async getProductPrice(productName: string): Promise<string> {
    const row = this.cartTable.getByRole('row').filter({ hasText: productName });
    const headerCells = await this.cartTable.getByRole('row').first().getByRole('cell').allTextContents();
    const priceColumn = headerCells.findIndex((header) => header.trim() === 'Unit Price');

    if (priceColumn < 0) {
      throw new Error('The shopping cart table does not contain a Unit Price column.');
    }

    return (await row.getByRole('cell').nth(priceColumn).textContent())?.trim() ?? '';
  }

  /**
   * Gets the displayed cart total
   * @returns The cart total
   */
  async getCartTotal(): Promise<string> {
    const totalRow = this.cartTable.getByRole('row').filter({ hasText: 'Total' }).last();
    return (await totalRow.getByRole('cell').last().textContent())?.trim() ?? '';
  }
}
