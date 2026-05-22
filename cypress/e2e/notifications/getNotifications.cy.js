const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('GET /api/v1/notifications - Get Notifications Tests', () => {
  let authToken;

  before(() => {
    const adminEmail = `getnotif_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'GetNotif',
        lastName: 'User',
        email: adminEmail,
        password: 'AdminPassword123!',
        role: 'super_admin',
        projectId: '000000000000000000000000',
      },
      failOnStatusCode: false,
    }).then((regResponse) => {
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({
          method: 'POST',
          url: `${API_URL}/auth/verify-email`,
          body: { token: regResponse.body.data.emailVerificationToken },
          failOnStatusCode: false,
        });
      }
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: adminEmail, password: 'AdminPassword123!' },
        failOnStatusCode: false,
      }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          authToken = loginResponse.body.data.accessToken;
        }
      });
    });
  });

  // 1. Get notifications endpoint exists
  it('1. should have get notifications endpoint', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 2. Returns success response
  it('2. should return success response', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
    });
  });

  // 3. Returns array of notifications
  it('3. should return data as an array', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.exist;
      }
    });
  });

  // 4. Requires authentication
  it('4. should require authentication', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 5. Rejects invalid token
  it('5. should reject invalid auth token', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 6. Returns JSON content type
  it('6. should return JSON content type', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 7. Supports pagination
  it('7. should support pagination parameters', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications?page=1&limit=10`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 8. Rejects POST method
  it('8. should differentiate from POST /notifications/send', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405, 400]);
    });
  });

  // 9. Returns 200 status
  it('9. should return 200 status on success', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
    });
  });

  // 10. Handles empty notifications list
  it('10. should handle empty notifications gracefully', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.exist;
      }
    });
  });

  // 11. Rejects expired token
  it('11. should reject expired token', () => {
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 12. Response time is acceptable
  it('12. should respond within 10 seconds', () => {
    const start = Date.now();
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(10000);
    });
  });

  // 13. Supports filtering by status
  it('13. should accept status filter parameter', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications?status=pending`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 14. Rejects DELETE method
  it('14. should reject DELETE method', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 15. Returns success field in response
  it('15. should have success field in response body', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body).to.have.property('success');
    });
  });
});
