// API Helper Functions

const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

export const apiGet = (endpoint, token) => {
  return cy.request({
    method: 'GET',
    url: `${API_URL}${endpoint}`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const apiPost = (endpoint, body, token) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}${endpoint}`,
    body,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const apiPatch = (endpoint, body, token) => {
  return cy.request({
    method: 'PATCH',
    url: `${API_URL}${endpoint}`,
    body,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const apiDelete = (endpoint, token) => {
  return cy.request({
    method: 'DELETE',
    url: `${API_URL}${endpoint}`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};
