import { test, expect } from '../../fixtures/pageFixtures';
import { RandomDataUtil } from '../../utils/dataGenerator';
import { executeQuery } from '../../utils/dbClient';
import dotenv from 'dotenv';
import path from 'path';
//code
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const storefrontUrl = process.env.DB_TEST_WEB_APP_URL?.trim();

const baseURL = storefrontUrl
  ? storefrontUrl.endsWith('/')
    ? storefrontUrl
    : `${storefrontUrl}/`
  : undefined;

if (baseURL) {
  test.use({ baseURL });
}

type CustomerRecord = {
  firstname: string;
  lastname: string;
  email: string;
  status: number;
  date_added: Date | string;
  approval: number;
};

test('Register customer and verify Admin and MySQL records @master @regression @end-to-end @web @db', async ({
  homePage,
  adminLoginPage,
}) => {
  if (!baseURL) {
    test.skip(true, 'Set DB_TEST_WEB_APP_URL to run the OpenCart DB end-to-end test.');
    return;
  }

  const customer = {
    firstName: RandomDataUtil.getFirstName(),
    lastName: RandomDataUtil.getLastName(),
    email: RandomDataUtil.getEmail().replace('@', `.${Date.now()}@`).toLowerCase(),
    telephone: RandomDataUtil.getPhoneNumber(),
    password: RandomDataUtil.getPassword(16),
  };
  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminUrl = new URL('admin/index.php', baseURL).toString();
  let adminCustomer: {
    firstName: string;
    lastName: string;
    email: string;
    enabled: boolean;
  } | undefined;

  if (!adminUsername || !adminPassword) {
    throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD must be configured for the OpenCart DB test.');
  }

  try {
    await test.step('1) Register a dynamically generated customer through the storefront', async () => {
      const registrationPage = await homePage.openRegistration();
      expect(await registrationPage.isRegistrationPageExists()).toBe(true);

      await registrationPage.register(customer);
      expect(await registrationPage.getConfirmationText()).toMatch(
        /Your Account Has Been Created!|Congratulations! Your new account has been successfully created!/,
      );
    });

    await test.step('2) Find and verify the customer in the Admin Portal', async () => {
      const customersPage = await adminLoginPage.login(adminUrl, adminUsername, adminPassword);
      await customersPage.openCustomers();
      await customersPage.searchCustomerByEmail(customer.email);
      expect(await customersPage.isCustomerVisible(customer.email)).toBe(true);
      await customersPage.openCustomerDetails(customer.email);

      adminCustomer = await customersPage.getCustomerDetails();
      expect(adminCustomer.firstName).toBe(customer.firstName);
      expect(adminCustomer.lastName).toBe(customer.lastName);
      expect(adminCustomer.email).toBe(customer.email);
    });

    await test.step('3) Verify the registered customer in MySQL', async () => {
      const [rows] = await executeQuery(
        `SELECT c.firstname, c.lastname, c.email, c.status, c.date_added, cg.approval
         FROM oc_customer AS c
         JOIN oc_customer_group AS cg ON cg.customer_group_id = c.customer_group_id
         WHERE c.email = ?`,
        [customer.email],
      );
      const records = rows as CustomerRecord[];

      expect(records).toHaveLength(1);
      const databaseCustomer = records[0];
      if (!databaseCustomer) {
        throw new Error('The registered customer was not returned by the database query.');
      }

      const expectedStatus = Number(databaseCustomer.approval) === 1 ? 0 : 1;
      expect(databaseCustomer.firstname).toBe(customer.firstName);
      expect(databaseCustomer.lastname).toBe(customer.lastName);
      expect(databaseCustomer.email).toBe(customer.email);
      expect(Number(databaseCustomer.status)).toBe(expectedStatus);
      expect(databaseCustomer.date_added).toBeTruthy();
      expect(adminCustomer?.enabled).toBe(expectedStatus === 1);
    });

    console.log('OpenCart customer registration was verified in the Admin Portal and MySQL.');
  } finally {
    await executeQuery('DELETE FROM oc_customer WHERE email = ?', [customer.email]);
  }
});
