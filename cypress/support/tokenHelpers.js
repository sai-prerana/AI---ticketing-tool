// Token Helper Functions

const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

export const getAuthToken = (email, password) => {
  return cy
    .request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email, password },
      failOnStatusCode: false,
    })
    .then((response) => {
      if (response.status === 200 && response.body.data) {
        return response.body.data.accessToken;
      }
      return null;
    });
};

export const getAdminToken = () => {
  return getAuthToken('admin@example.com', 'AdminPassword123!');
};

export const getAgentToken = () => {
  return getAuthToken('john@example.com', 'StrongPassword123!');
};
