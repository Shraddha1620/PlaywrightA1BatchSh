import * as path from 'path';
import { test, expect } from '../../fixtures/pageFixtures';
import { RandomDataUtil } from '../../utils/dataGenerator';
import { DataProvider } from '../../utils/DataReader';
import { Helper } from '../../utils/helper';

//test code
const validLogin = {
  email: 'mani@xyz.com',
  password: 'test@123',
};

test('User registration flow @master @sanity @regression @web', async ({ homePage }) => {
  const email = `test${Date.now()}@example.com`;
  const password = RandomDataUtil.getPassword(12);
  const registration = await homePage.openRegistration();

  await test.step('Open registration page', async () => {
    expect(await registration.isRegistrationPageExists()).toBe(true);
  });

  await test.step('Complete registration', async () => {
    const customer = {
      firstName: RandomDataUtil.getFirstName(),
      lastName: RandomDataUtil.getLastName(),
      email,
      telephone: RandomDataUtil.getPhoneNumber(),
      password,
    };
    const myAccount = await registration.register(customer);

    await expect.poll(() => myAccount.isAccountNavigationVisible()).toBe(true);
  });
});

test('Valid login flow @master @sanity @regression @web', async ({ homePage }) => {
  const loginPage = await homePage.openLogin();

  expect(await loginPage.isLoginPageExists()).toBe(true);

  const myAccount = await loginPage.login(validLogin.email, validLogin.password);

  await expect.poll(() => myAccount.isMyAccountPageExists()).toBe(true);
  expect(await myAccount.isAccountNavigationVisible()).toBe(true);
});

test('Invalid login flow @master @sanity @regression @web', async ({ homePage }) => {
  const loginPage = await homePage.openLogin();

  await loginPage.login('abcxyz@xyz.com', 'abcxyz');

  expect(await loginPage.getWarningMessage()).toMatch(
    /Warning: (No match for E-Mail Address and\/or Password\.|Your account has exceeded allowed number of login attempts\.)/,
  );
});

test('Logout flow @master @sanity @regression @web', async ({ homePage }) => {
  const email = RandomDataUtil.getEmail().replace('@', `.${Date.now()}@`);
  const password = RandomDataUtil.getPassword(12);

  const registrationPage = await homePage.openRegistration();
  await registrationPage.register({
    firstName: RandomDataUtil.getFirstName(),
    lastName: RandomDataUtil.getLastName(),
    email,
    telephone: RandomDataUtil.getPhoneNumber(),
    password,
  });

  const initialLogout = await homePage.openLogout();
  await initialLogout.continueToHome();

  const loginPage = await homePage.openLogin();
  const myAccount = await loginPage.login(email, password);
  await expect.poll(() => myAccount.isMyAccountPageExists()).toBe(true);

  const logoutPage = await homePage.openLogout();

  expect(await logoutPage.isLogoutPageExists()).toBe(true);

  await logoutPage.continueToHome();
  expect(await homePage.isLoggedOut()).toBe(true);
});

test('Product search flow @master @sanity @regression @web', async ({ homePage }) => {
  const searchResults = await homePage.searchForProduct('MacBook');

  expect(await searchResults.isSearchResultsPageExists()).toBe(true);
  expect(await searchResults.getFirstProductName()).toContain('MacBook');
});

test('Add product to cart @master @sanity @regression @web', async ({
  homePage,
  shoppingCartPage,
}) => {
  const searchResults = await homePage.searchForProduct('MacBook');
  const productPage = await searchResults.openProduct('MacBook');

  expect(await productPage.isProductDetailsExists()).toBe(true);

  await productPage.addToCart('1');
  expect(await productPage.getSuccessMessage()).toContain('Success');

  const cart = await shoppingCartPage.openCart();

  expect(await cart.isShoppingCartPageExists()).toBe(true);
  expect(await cart.isProductInCart('MacBook')).toBe(true);
  expect(await cart.getProductQuantity('MacBook')).toBe('1');
});

test('End-to-end shopping flow @master @regression @end-to-end @web', async ({
  homePage,
  shoppingCartPage,
}) => {
  const { productName, productQuantity, totalPrice } = Helper.getProductDetails();
  const email = RandomDataUtil.getEmail().replace('@', `.${Date.now()}@`);
  const password = RandomDataUtil.getPassword(12);

  await test.step('1) Open the application and register a customer', async () => {
    const registrationPage = await homePage.openRegistration();
    expect(await registrationPage.isRegistrationPageExists()).toBeTruthy();

    await registrationPage.register({
      firstName: RandomDataUtil.getFirstName(),
      lastName: RandomDataUtil.getLastName(),
      email,
      telephone: RandomDataUtil.getPhoneNumber(),
      password,
    });

    expect(await registrationPage.getConfirmationText()).toMatch(
      /Your Account Has Been Created!|Congratulations! Your new account has been successfully created!/,
    );
  });

  await test.step('2) Log out of the new account', async () => {
    const logoutPage = await homePage.openLogout();
    expect(await logoutPage.isLogoutPageExists()).toBeTruthy();
    await logoutPage.continueToHome();
    expect(await homePage.isLoggedOut()).toBeTruthy();
  });

  await test.step('3) Log in again with the newly created credentials', async () => {
    const loginPage = await homePage.openLogin();
    const myAccount = await loginPage.login(email, password);
    await expect.poll(() => myAccount.isMyAccountPageExists()).toBe(true);
  });

  await test.step('4) Search for the known product and open its details', async () => {
    await homePage.navigateToHome();
    const searchResults = await homePage.searchForProduct(productName);
    expect(await searchResults.isSearchResultsPageExists()).toBeTruthy();
    expect(await searchResults.getFirstProductName()).toBe(productName);

    const productPage = await searchResults.openProduct(productName);
    expect(await productPage.isProductDetailsExists()).toBeTruthy();
    expect(await productPage.getProductName()).toBe(productName);
    expect(await productPage.getProductPrice()).toBe(totalPrice);

    await productPage.addToCart(productQuantity);
    expect(await productPage.getSuccessMessage()).toContain('Success: You have added');
  });

  await test.step('5) Verify the product, quantity, price, and cart total', async () => {
    const cart = await shoppingCartPage.openCart();
    expect(await cart.isShoppingCartPageExists()).toBeTruthy();
    expect(await cart.isProductInCart(productName)).toBeTruthy();
    expect(await cart.getProductQuantity(productName)).toBe(productQuantity);
    expect(await cart.getProductPrice(productName)).toBe(totalPrice);
    expect(await cart.getCartTotal()).toBe(totalPrice);
  });

  console.log('✅ End-to-end customer shopping flow completed successfully.');
});

const loginDataPath = path.resolve(__dirname, '../../testdata/opencart_logindata.json');
const loginRows = DataProvider.readJson(loginDataPath) as Array<{
  testName: string;
  email: string;
  password: string;
  expected: 'success' | 'failure';
}>;

loginRows.forEach((row, index) => {
  test(`${row.testName} row ${index + 1} - data driven login @master @datadriven @web`, async ({ homePage }) => {
    const loginPage = await homePage.openLogin();
    const myAccount = await loginPage.login(row.email.trim(), row.password.trim());

    if (row.expected === 'success') {
      await expect.poll(() => myAccount.isMyAccountPageExists()).toBe(true);
    } else {
      expect(await myAccount.isMyAccountPageExists()).toBe(false);
      expect(await loginPage.getWarningMessage()).toMatch(
        /Warning: (No match for E-Mail Address and\/or Password\.|Your account has exceeded allowed number of login attempts\.)/,
      );
    }
  });
});
