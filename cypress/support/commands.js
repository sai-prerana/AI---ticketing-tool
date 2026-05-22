// ***********************************************
// Custom Cypress Commands
// ***********************************************

import { login, register } from './authHelpers';
import { getAuthToken } from './tokenHelpers';

const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

// Authentication commands
Cypress.Commands.add('login', (email, password) => {
  return login(email, password);
});

Cypress.Commands.add('register', (userData) => {
  return register(userData);
});

Cypress.Commands.add('getAuthToken', (email, password) => {
  return getAuthToken(email, password);
});

/**
 * Reusable command: Register + Verify Email + Login in one step.
 * Returns { accessToken, refreshToken, user } via Cypress alias or .then()
 * Usage:
 *   cy.loginAs({ role: 'super_admin' }).then(({ accessToken }) => { ... })
 *   cy.loginAs({ role: 'support_agent', firstName: 'Agent', lastName: 'One' })
 */
Cypress.Commands.add('loginAs', (options = {}) => {
  const {
    role = 'super_admin',
    firstName = 'Test',
    lastName = 'User',
    projectId = '000000000000000000000000',
  } = options;

  const email = `cy_${role}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}@test.com`;
  const password = 'TestPassword123!';

  return cy
    .request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName, lastName, email, password, role, projectId },
      failOnStatusCode: false,
    })
    .then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        return cy
          .request({
            method: 'POST',
            url: `${API_URL}/auth/verify-email`,
            body: { token: regRes.body.data.emailVerificationToken },
            failOnStatusCode: false,
          })
          .then(() => regRes);
      }
      return regRes;
    })
    .then(() => {
      return cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email, password },
        failOnStatusCode: false,
      });
    })
    .then((loginRes) => {
      if (loginRes.status === 200 && loginRes.body.data) {
        return {
          accessToken: loginRes.body.data.accessToken,
          refreshToken: loginRes.body.data.refreshToken,
          user: loginRes.body.data.user,
          email,
          password,
        };
      }
      // Fallback: return null token (tests will handle gracefully)
      return { accessToken: null, refreshToken: null, user: null, email, password };
    });
});

// API request with auth
Cypress.Commands.add('apiRequest', (method, url, body = null, token = null) => {
  const options = {
    method,
    url: `${Cypress.env('apiUrl')}${url}`,
    failOnStatusCode: false,
  };

  if (body) {
    options.body = body;
  }

  if (token) {
    options.headers = {
      Authorization: `Bearer ${token}`,
    };
  }

  return cy.request(options);
});
