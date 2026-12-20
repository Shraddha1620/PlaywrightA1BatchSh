import { Locator, Page } from '@playwright/test';
import { ProductPage } from './ProductPage';

export class SearchResultsPage {
  private readonly page: Page;

  // Locators
  private readonly heading: Locator;
  private readonly productLinks: Locator;

  constructor(page: Page) {
    this.page = page;

    // Initialize locators with CSS selectors
    this.heading = page.locator('#content').getByRole('heading', { level: 1 });
    this.productLinks = page.getByRole('heading', { level: 4 }).getByRole('link');
  }

  /**
   * Checks whether search results are displayed
   * @returns True when the search heading is visible
   */
  async isSearchResultsPageExists(): Promise<boolean> {
    return await this.heading.isVisible();
  }

  /**
   * Gets the first product name
   * @returns The first product name
   */
  async getFirstProductName(): Promise<string> {
    return (await this.productLinks.first().textContent())?.trim() ?? '';
  }

  /**
   * Opens a product from the search results
   * @param productName - Exact product name
   * @returns The product details page
   */
  async openProduct(productName: string): Promise<ProductPage> {
    await this.productLinks.filter({ hasText: productName }).first().click();
    return new ProductPage(this.page);
  }
}
