import { test, expect } from '@playwright/test';
import Ajv from 'ajv';
import dotenv from 'dotenv';
import path from 'path';
import { Routes } from '../../api/endpoints/routes';
import { DataProvider } from '../../utils/DataReader';
import { RandomDataUtil } from '../../utils/dataGenerator';
//code
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

type ProductPayload = {
  title: string;
  price: number;
  description: string;
  image: string;
  category: string;
};

type Product = ProductPayload & {
  id: number;
};

type UserPayload = {
  email: string;
  username: string;
  password: string;
  name: {
    firstname: string;
    lastname: string;
  };
  address: {
    city: string;
    street: string;
    number: number;
    zipcode: string;
    geolocation: {
      lat: string;
      long: string;
    };
  };
  phone: string;
};

type User = UserPayload & {
  id: number;
};

type CartProduct = {
  productId: number;
  quantity: number;
};

type CartPayload = {
  userId: number;
  date: string;
  products: CartProduct[];
};

type Cart = CartPayload & {
  id: number;
};

test.describe('FakeStore API Tests', () => {
  // ---------------------------------------------------------
  // Configuration
  // ---------------------------------------------------------

  const BASE_URL = (process.env.API_BASE_URL || Routes.BASE_URL).replace(/\/+$/, '');
  const PRODUCT_ID = Number(process.env.PRODUCT_ID || 1);
  const USER_ID = Number(process.env.USER_ID || 1);
  const CART_ID = Number(process.env.CART_ID || 1);
  const LIMIT = Number(process.env.LIMIT || 3);
  const START_DATE = process.env.START_DATE || '2019-12-10';
  const END_DATE = process.env.END_DATE || '2020-10-10';
  const CATEGORY = 'electronics';

  // ---------------------------------------------------------
  // Authentication
  // ---------------------------------------------------------

  test('POST - Successful Login @master @sanity @api', async ({ request }) => {
    const username = process.env.USERNAME;
    const password = process.env.PASSWORD;

    if (!username || !password) {
      throw new Error('FakeStore USERNAME and PASSWORD must be configured in .env.');
    }

    const response = await request.post(`${BASE_URL}${Routes.AUTH_LOGIN}`, {
      data: { username, password },
    });

    expect(response.status(), 'Successful login should return HTTP 201').toBe(201);

    const body: { token?: unknown } = await response.json();
    expect(body.token, 'Successful login should return a token').toEqual(expect.any(String));

    if (typeof body.token !== 'string') {
      throw new Error('Successful login returned a token with an invalid type.');
    }

    expect(body.token.length, 'The authentication token should not be empty').toBeGreaterThan(0);
  });

  test('POST - Invalid Login @master @sanity @api', async ({ request }) => {
    const payload = RandomDataUtil.generateInvalidLoginPayload();
    const response = await request.post(`${BASE_URL}${Routes.AUTH_LOGIN}`, {
      data: payload,
    });

    expect(response.status(), 'Invalid login should return HTTP 401').toBe(401);

    const errorMessage = await response.text();
    expect(errorMessage).toBe('username or password is incorrect');
  });

  // ---------------------------------------------------------
  // Products - GET
  // ---------------------------------------------------------

  test('GET - All Products @master @sanity @api', async ({ request }) => {
    const response = await request.get(`${BASE_URL}${Routes.GET_ALL_PRODUCTS}`);

    expect(response.status()).toBe(200);

    const body: unknown = await response.json();
    expect(Array.isArray(body), 'Products response should be an array').toBe(true);

    const products = body as Product[];
    expect(products.length, 'At least one product should be returned').toBeGreaterThan(0);

    for (const product of products) {
      expect(typeof product.id).toBe('number');
      expect(typeof product.title).toBe('string');
      expect(typeof product.price).toBe('number');
      expect(typeof product.category).toBe('string');
      expect(typeof product.image).toBe('string');
    }
  });

  test('GET - Product by ID @master @sanity @api', async ({ request }) => {
    const route = Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const product: Product = await response.json();
    expect(product.id).toBe(PRODUCT_ID);
    expect(typeof product.title).toBe('string');
    expect(typeof product.price).toBe('number');
    expect(typeof product.category).toBe('string');
    expect(typeof product.image).toBe('string');
  });

  test('GET - Products with Limit @master @sanity @api', async ({ request }) => {
    const route = Routes.GET_PRODUCTS_WITH_LIMIT.replace('{limit}', String(LIMIT));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const body: unknown = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect((body as Product[]).length).toBe(LIMIT);
  });

  test('GET - Products Sorted Ascending @master @regression @api', async ({ request }) => {
    const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'asc');
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const products: Product[] = await response.json();
    const ids = products.map((product) => product.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toEqual([...ids].sort((left, right) => left - right));
  });

  test('GET - Products Sorted Descending @master @regression @api', async ({ request }) => {
    const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'desc');
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const products: Product[] = await response.json();
    const ids = products.map((product) => product.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toEqual([...ids].sort((left, right) => right - left));
  });

  test('GET - All Product Categories @master @sanity @api', async ({ request }) => {
    const response = await request.get(`${BASE_URL}${Routes.GET_ALL_CATEGORIES}`);

    expect(response.status()).toBe(200);

    const categories: unknown = await response.json();
    expect(Array.isArray(categories)).toBe(true);
    expect((categories as string[]).length).toBeGreaterThan(0);

    for (const category of categories as string[]) {
      expect(typeof category).toBe('string');
    }
  });

  test('GET - Products by Category @master @sanity @api', async ({ request }) => {
    const route = Routes.GET_PRODUCTS_BY_CATEGORY.replace(
      '{category}',
      encodeURIComponent(CATEGORY),
    );
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const products: Product[] = await response.json();
    expect(Array.isArray(products)).toBe(true);
    expect(products.length).toBeGreaterThan(0);

    for (const product of products) {
      expect(product.category).toBe(CATEGORY);
    }
  });

  // ---------------------------------------------------------
  // Products - CRUD
  // ---------------------------------------------------------

  test('POST - Create Product @master @regression @api', async ({ request }) => {
    const payload = RandomDataUtil.generateProductPayload();
    const createResponse = await request.post(`${BASE_URL}${Routes.CREATE_PRODUCT}`, {
      data: payload,
    });

    expect(createResponse.status()).toBe(201);

    const created: Product = await createResponse.json();
    expect(typeof created.id).toBe('number');
    expect(created.title).toBe(payload.title);
    expect(created.price).toBe(payload.price);
    expect(created.description).toBe(payload.description);
    expect(created.category).toBe(payload.category);
    expect(created.image).toBe(payload.image);

    const deleteRoute = Routes.DELETE_PRODUCT.replace('{id}', String(created.id));
    const cleanupResponse = await request.delete(`${BASE_URL}${deleteRoute}`);
    expect(cleanupResponse.status()).toBe(200);
  });

  test('PUT - Update Product @master @regression @api', async ({ request }) => {
    const payload = RandomDataUtil.generateUpdatedProductPayload();
    const route = Routes.UPDATE_PRODUCT.replace('{id}', String(PRODUCT_ID));
    const response = await request.put(`${BASE_URL}${route}`, { data: payload });

    expect(response.status()).toBe(200);

    const updated: Product = await response.json();
    expect(updated.id).toBe(PRODUCT_ID);
    expect(updated.title).toBe(payload.title);
    expect(updated.price).toBe(payload.price);
    expect(updated.description).toBe(payload.description);
    expect(updated.category).toBe(payload.category);
    expect(updated.image).toBe(payload.image);
  });

  test('DELETE - Product @master @regression @api', async ({ request }) => {
    const route = Routes.DELETE_PRODUCT.replace('{id}', String(PRODUCT_ID));
    const response = await request.delete(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const deleted: Product = await response.json();
    expect(deleted.id).toBe(PRODUCT_ID);
  });

  // ---------------------------------------------------------
  // Users - GET
  // ---------------------------------------------------------

  test('GET - All Users @master @sanity @api', async ({ request }) => {
    const response = await request.get(`${BASE_URL}${Routes.GET_ALL_USERS}`);

    expect(response.status()).toBe(200);

    const body: unknown = await response.json();
    expect(Array.isArray(body)).toBe(true);

    const users = body as User[];
    expect(users.length).toBeGreaterThan(0);

    for (const user of users) {
      expect(typeof user.id).toBe('number');
      expect(typeof user.email).toBe('string');
      expect(typeof user.username).toBe('string');
    }
  });

  test('GET - User by ID @master @sanity @api', async ({ request }) => {
    const route = Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const user: User = await response.json();
    expect(user.id).toBe(USER_ID);
    expect(typeof user.email).toBe('string');
    expect(typeof user.username).toBe('string');
  });

  test('GET - Users with Limit @master @sanity @api', async ({ request }) => {
    const route = Routes.GET_USERS_WITH_LIMIT.replace('{limit}', String(LIMIT));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const body: unknown = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect((body as User[]).length).toBe(LIMIT);
  });

  test('GET - Users Sorted Ascending @master @regression @api', async ({ request }) => {
    const route = Routes.GET_USERS_SORTED.replace('{order}', 'asc');
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const users: User[] = await response.json();
    const ids = users.map((user) => user.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toEqual([...ids].sort((left, right) => left - right));
  });

  test('GET - Users Sorted Descending @master @regression @api', async ({ request }) => {
    const route = Routes.GET_USERS_SORTED.replace('{order}', 'desc');
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const users: User[] = await response.json();
    const ids = users.map((user) => user.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toEqual([...ids].sort((left, right) => right - left));
  });

  // ---------------------------------------------------------
  // Users - CRUD
  // ---------------------------------------------------------

  test('POST - Create User @master @regression @api', async ({ request }) => {
    const payload = RandomDataUtil.generateUserPayload();
    const createResponse = await request.post(`${BASE_URL}${Routes.CREATE_USER}`, {
      data: payload,
    });

    expect(createResponse.status()).toBe(201);

    const created: { id?: unknown } = await createResponse.json();
    expect(typeof created.id, 'Create user response should include a numeric ID').toBe('number');

    if (typeof created.id !== 'number') {
      throw new Error('Create user response did not include a numeric ID.');
    }

    const deleteRoute = Routes.DELETE_USER.replace('{id}', String(created.id));
    const cleanupResponse = await request.delete(`${BASE_URL}${deleteRoute}`);
    expect(cleanupResponse.status()).toBe(200);
  });

  test('PUT - Update User @master @regression @api', async ({ request }) => {
    const payload = RandomDataUtil.generateUserUpdatePayload();
    const route = Routes.UPDATE_USER.replace('{id}', String(USER_ID));
    const response = await request.put(`${BASE_URL}${route}`, { data: payload });

    expect(response.status()).toBe(200);

    const updated: UserPayload = await response.json();
    expect(updated.email).toBe(payload.email);
    expect(updated.username).toBe(payload.username);
    expect(updated.name).toEqual(payload.name);
    expect(updated.address).toEqual(payload.address);
    expect(updated.phone).toBe(payload.phone);
  });

  test('DELETE - User @master @regression @api', async ({ request }) => {
    const route = Routes.DELETE_USER.replace('{id}', String(USER_ID));
    const response = await request.delete(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const deleted: User = await response.json();
    expect(deleted.id).toBe(USER_ID);
  });

  // ---------------------------------------------------------
  // Carts - GET
  // ---------------------------------------------------------

  test('GET - All Carts @master @sanity @api', async ({ request }) => {
    const response = await request.get(`${BASE_URL}${Routes.GET_ALL_CARTS}`);

    expect(response.status()).toBe(200);

    const body: unknown = await response.json();
    expect(Array.isArray(body)).toBe(true);

    const carts = body as Cart[];
    expect(carts.length).toBeGreaterThan(0);

    for (const cart of carts) {
      expect(typeof cart.id).toBe('number');
      expect(typeof cart.userId).toBe('number');
      expect(typeof cart.date).toBe('string');
      expect(Array.isArray(cart.products)).toBe(true);
    }
  });

  test('GET - Cart by ID @master @sanity @api', async ({ request }) => {
    const route = Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const cart: Cart = await response.json();
    expect(cart.id).toBe(CART_ID);
    expect(typeof cart.userId).toBe('number');
    expect(Array.isArray(cart.products)).toBe(true);
  });

  test('GET - Carts by Date Range @master @regression @api', async ({ request }) => {
    const route = Routes.GET_CARTS_BY_DATE_RANGE
      .replace('{startdate}', START_DATE)
      .replace('{enddate}', END_DATE);
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const carts: Cart[] = await response.json();
    expect(Array.isArray(carts)).toBe(true);

    for (const cart of carts) {
      const cartDate = cart.date.slice(0, 10);
      expect(cartDate >= START_DATE && cartDate <= END_DATE).toBe(true);
    }
  });

  test('GET - Carts by User @master @sanity @api', async ({ request }) => {
    const route = Routes.GET_USER_CART.replace('{userId}', String(USER_ID));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const carts: Cart[] = await response.json();
    expect(Array.isArray(carts)).toBe(true);

    for (const cart of carts) {
      expect(cart.userId).toBe(USER_ID);
    }
  });

  test('GET - Carts with Limit @master @sanity @api', async ({ request }) => {
    const route = Routes.GET_CARTS_WITH_LIMIT.replace('{limit}', String(LIMIT));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const body: unknown = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect((body as Cart[]).length).toBe(LIMIT);
  });

  test('GET - Carts Sorted Ascending @master @regression @api', async ({ request }) => {
    const route = Routes.GET_CARTS_SORTED.replace('{order}', 'asc');
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const carts: Cart[] = await response.json();
    const ids = carts.map((cart) => cart.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toEqual([...ids].sort((left, right) => left - right));
  });

  test('GET - Carts Sorted Descending @master @regression @api', async ({ request }) => {
    const route = Routes.GET_CARTS_SORTED.replace('{order}', 'desc');
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const carts: Cart[] = await response.json();
    const ids = carts.map((cart) => cart.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toEqual([...ids].sort((left, right) => right - left));
  });

  // ---------------------------------------------------------
  // Carts - CRUD
  // ---------------------------------------------------------

  test('POST - Create Cart @master @regression @api', async ({ request }) => {
    const payload = RandomDataUtil.generateCartPayload(USER_ID);
    payload.products[0].productId = PRODUCT_ID;
    const createResponse = await request.post(`${BASE_URL}${Routes.CREATE_CART}`, {
      data: payload,
    });

    expect(createResponse.status()).toBe(201);

    const created: Cart = await createResponse.json();
    expect(typeof created.id).toBe('number');
    expect(created.userId).toBe(payload.userId);
    expect(created.products).toEqual(payload.products);

    const deleteRoute = Routes.DELETE_CART.replace('{id}', String(created.id));
    const cleanupResponse = await request.delete(`${BASE_URL}${deleteRoute}`);
    expect(cleanupResponse.status()).toBe(200);
  });

  test('PUT - Update Cart @master @regression @api', async ({ request }) => {
    const payload = RandomDataUtil.generateCartPayload(USER_ID);
    payload.products[0].productId = PRODUCT_ID;
    payload.products[0].quantity += 1;
    const route = Routes.UPDATE_CART.replace('{id}', String(CART_ID));
    const response = await request.put(`${BASE_URL}${route}`, { data: payload });

    expect(response.status()).toBe(200);

    const updated: Cart = await response.json();
    expect(updated.id).toBe(CART_ID);
    expect(updated.userId).toBe(payload.userId);
    expect(updated.products[0].quantity).toBe(payload.products[0].quantity);
  });

  test('DELETE - Cart @master @regression @api', async ({ request }) => {
    const route = Routes.DELETE_CART.replace('{id}', String(CART_ID));
    const response = await request.delete(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const deleted: Cart = await response.json();
    expect(deleted.id).toBe(CART_ID);
  });

  // ---------------------------------------------------------
  // JSON Schema Validation
  // ---------------------------------------------------------

  test('GET - Product Response Schema @master @regression @api', async ({ request }) => {
    const route = Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const product: unknown = await response.json();
    const schema = DataProvider.readJson(
      path.resolve(__dirname, '../../api/schemas/product_api_schema.json'),
    );
    const validate = new Ajv({ allErrors: true }).compile(schema);
    const isValid = validate(product);

    if (!isValid) {
      console.error('Product schema validation errors:', validate.errors);
    }

    expect(isValid).toBe(true);
  });

  test('GET - User Response Schema @master @regression @api', async ({ request }) => {
    const route = Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const user: unknown = await response.json();
    const schema = DataProvider.readJson(
      path.resolve(__dirname, '../../api/schemas/user_api_schema.json'),
    );
    const validate = new Ajv({ allErrors: true }).compile(schema);
    const isValid = validate(user);

    if (!isValid) {
      console.error('User schema validation errors:', validate.errors);
    }

    expect(isValid).toBe(true);
  });

  test('GET - Cart Response Schema @master @regression @api', async ({ request }) => {
    const route = Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID));
    const response = await request.get(`${BASE_URL}${route}`);

    expect(response.status()).toBe(200);

    const cart: unknown = await response.json();
    const schema = DataProvider.readJson(
      path.resolve(__dirname, '../../api/schemas/cart_api_schema.json'),
    );
    const validate = new Ajv({ allErrors: true }).compile(schema);
    const isValid = validate(cart);

    if (!isValid) {
      console.error('Cart schema validation errors:', validate.errors);
    }

    expect(isValid).toBe(true);
  });

  // ---------------------------------------------------------
  // End-to-End CRUD Workflows
  // ---------------------------------------------------------

  test.describe.serial('Product CRUD Workflow', () => {
    test('POST → PUT → DELETE - Product @master @end-to-end @api', async ({ request }) => {
      const createPayload = RandomDataUtil.generateProductPayload();
      const createResponse = await request.post(`${BASE_URL}${Routes.CREATE_PRODUCT}`, {
        data: createPayload,
      });

      expect(createResponse.status()).toBe(201);

      const created: Product = await createResponse.json();
      expect(typeof created.id).toBe('number');
      expect(created.title).toBe(createPayload.title);

      const productId = created.id;
      const updatePayload = RandomDataUtil.generateUpdatedProductPayload();
      const updateRoute = Routes.UPDATE_PRODUCT.replace('{id}', String(productId));
      const updateResponse = await request.put(`${BASE_URL}${updateRoute}`, {
        data: updatePayload,
      });

      expect(updateResponse.status()).toBe(200);

      const updated: Product = await updateResponse.json();
      expect(updated.id).toBe(productId);
      expect(updated.title).toBe(updatePayload.title);
      expect(updated.price).toBe(updatePayload.price);
      expect(updated.description).toBe(updatePayload.description);
      expect(updated.category).toBe(updatePayload.category);
      expect(updated.image).toBe(updatePayload.image);

      const deleteRoute = Routes.DELETE_PRODUCT.replace('{id}', String(productId));
      const deleteResponse = await request.delete(`${BASE_URL}${deleteRoute}`);
      expect(deleteResponse.status()).toBe(200);
    });
  });

  test.describe.serial('User CRUD Workflow', () => {
    test('POST → PUT → DELETE - User @master @end-to-end @api', async ({ request }) => {
      const createPayload = RandomDataUtil.generateUserPayload();
      const createResponse = await request.post(`${BASE_URL}${Routes.CREATE_USER}`, {
        data: createPayload,
      });

      expect(createResponse.status()).toBe(201);

      const created: { id?: unknown } = await createResponse.json();
      expect(typeof created.id, 'Create user response should include a numeric ID').toBe('number');

      if (typeof created.id !== 'number') {
        throw new Error('Create user response did not include a numeric ID.');
      }

      const userId = created.id;
      const updatePayload = RandomDataUtil.generateUserUpdatePayload();
      const updateRoute = Routes.UPDATE_USER.replace('{id}', String(userId));
      const updateResponse = await request.put(`${BASE_URL}${updateRoute}`, {
        data: updatePayload,
      });

      expect(updateResponse.status()).toBe(200);

      const updated: UserPayload = await updateResponse.json();
      expect(updated.email).toBe(updatePayload.email);
      expect(updated.username).toBe(updatePayload.username);
      expect(updated.name).toEqual(updatePayload.name);
      expect(updated.address).toEqual(updatePayload.address);
      expect(updated.phone).toBe(updatePayload.phone);

      const deleteRoute = Routes.DELETE_USER.replace('{id}', String(userId));
      const deleteResponse = await request.delete(`${BASE_URL}${deleteRoute}`);
      expect(deleteResponse.status()).toBe(200);
    });
  });

  test.describe.serial('Cart CRUD Workflow', () => {
    test('POST → PUT → DELETE - Cart @master @end-to-end @api', async ({ request }) => {
      const createPayload = RandomDataUtil.generateCartPayload(USER_ID);
      createPayload.products[0].productId = PRODUCT_ID;
      const createResponse = await request.post(`${BASE_URL}${Routes.CREATE_CART}`, {
        data: createPayload,
      });

      expect(createResponse.status()).toBe(201);

      const created: Cart = await createResponse.json();
      expect(typeof created.id).toBe('number');
      expect(created.userId).toBe(createPayload.userId);
      expect(created.products).toEqual(createPayload.products);

      const cartId = created.id;
      const updatePayload = RandomDataUtil.generateUpdatedCartPayload(created.userId);
      updatePayload.products = created.products.map((product) => ({
        productId: product.productId,
        quantity: product.quantity + 1,
      }));
      const updateRoute = Routes.UPDATE_CART.replace('{id}', String(cartId));
      const updateResponse = await request.put(`${BASE_URL}${updateRoute}`, {
        data: updatePayload,
      });

      expect(updateResponse.status()).toBe(200);

      const updated: Cart = await updateResponse.json();
      expect(updated.id).toBe(cartId);
      expect(updated.userId).toBe(created.userId);
      expect(updated.products).toEqual(updatePayload.products);

      const deleteRoute = Routes.DELETE_CART.replace('{id}', String(cartId));
      const deleteResponse = await request.delete(`${BASE_URL}${deleteRoute}`);
      expect(deleteResponse.status()).toBe(200);
    });
  });
});
