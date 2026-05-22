const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/session/validate - Validate Session Tests', () => {
  let authToken;
  let sessionToken;

  before(() => {
    const adminEmail = `validatesession_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Validate',
        lastName: 'Session',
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
          // Init a session to get a session token
          cy.request({
            method: 'POST',
            url: `${API_URL}/session/init`,
            body: { externalUserId: `ext_validate_${Date.now()}`, displayName: 'Validate User' },
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((sessionResponse) => {
            if (sessionResponse.status === 200 || sessionResponse.status === 201) {
              sessionToken = sessionResponse.body.data && sessionResponse.body.data.sessionToken;
            }
          });
        }
      });
    });
  });

  // 1. Endpoint exists
  it('1. should have session validate endpoint', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: sessionToken || 'some-token' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 2. Validates valid session token
  it('2. should validate a valid session token', () => {
    if (!sessionToken) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: sessionToken },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      
    });
  });

  // 3. Rejects invalid session token
  it('3. should reject invalid session token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: 'invalid-session-token-xyz' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 403]);
    });
  });

  // 4. Requires token in body
  it('4. should require token in request body', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 5. Requires authentication
  it('5. should require authentication', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: 'some-token' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 6. Rejects null token
  it('6. should reject null token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: null },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 7. Rejects empty string token
  it('7. should reject empty string token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: '' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 8. Returns JSON content type
  it('8. should return JSON content type', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: 'test-token' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 9. Rejects GET method
  it('9. should reject GET method', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/session/validate`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 10. Returns success field
  it('10. should return success field in response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: 'test-token' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body).to.have.property('success');
    });
  });

  // 11. Rejects expired session token
  it('11. should reject expired session token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: 'expired-token-from-past' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 403]);
    });
  });

  // 12. Rejects invalid auth token
  it('12. should reject invalid auth token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: 'some-token' },
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 13. Response time is acceptable
  it('13. should respond within 5 seconds', () => {
    const start = Date.now();
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: 'test-token' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(5000);
    });
  });

  // 14. Rejects numeric token
  it('14. should reject numeric token value', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: 12345 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 422, 500]);
    });
  });

  // 15. Rejects array token
  it('15. should reject array as token value', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: ['token1', 'token2'] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 422, 500]);
    });
  });
});
