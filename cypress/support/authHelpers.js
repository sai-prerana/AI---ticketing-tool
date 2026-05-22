// Authentication Helper Functions

const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

export const register = (userData) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/auth/register`,
    body: userData,
    failOnStatusCode: false,
  });
};

export const login = (email, password) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/auth/login`,
    body: { email, password },
    failOnStatusCode: false,
  });
};

export const logout = (token) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/auth/logout`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const refreshToken = (refreshToken) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/auth/refresh`,
    body: { refreshToken },
    failOnStatusCode: false,
  });
};
