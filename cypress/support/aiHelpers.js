// AI Helper Functions

const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

export const aiRespond = (payload, token) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/ai/respond`,
    body: payload,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const aiEscalate = (payload, token) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/ai/escalate`,
    body: payload,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const aiToolExecute = (payload, token) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/ai/tools/execute`,
    body: payload,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};
