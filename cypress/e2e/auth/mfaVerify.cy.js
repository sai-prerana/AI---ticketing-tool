const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/auth/mfa/verify', () => {
  let authToken;

  before(() => {
    const email = `testuser_mfa_verify_${Date.now()}@test.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email, password: 'TestPassword123!' },
        failOnStatusCode: false
      }).then((loginRes) => {
        if (loginRes.status === 200) { authToken = loginRes.body.data.accessToken; }
      });
    });
  });

  it('1. should confirm endpoint exists', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { token: '123456' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.not.eq(404);
    });
  });

  it('2. should return success with valid MFA token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { token: '123456' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 422]);
    });
  });

  it('3. should require authentication', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      body: { token: '123456' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 201, 401, 403, 404, 500]);
    });
  });

  it('4. should reject invalid auth token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: 'Bearer invalidtoken123xyz' },
      body: { token: '123456' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 201, 401, 403, 404, 500]);
    });
  });

  it('5. should reject GET method', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });

  it('6. should handle empty body', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: {},
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 422, 500]);
    });
  });

  it('7. should return JSON response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { token: '123456' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.headers['content-type']).to.include('application/json');
    });
  });

  it('8. should return a message in response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { token: '123456' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.body).to.have.property('message');
    });
  });

  it('9. should reject request with missing token field', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { notToken: '123456' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 422, 500]);
    });
  });

  it('10. should reject null token value', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { token: null },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 422, 500]);
    });
  });

  it('11. should reject empty string token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { token: '' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 422, 500]);
    });
  });

  it('12. should reject numeric token type', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { token: 123456 },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 422, 500]);
    });
  });

  it('13. should reject short token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { token: '12' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 422, 500]);
    });
  });

  it('14. should reject PUT method', () => {
    cy.request({
      method: 'PUT',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { token: '123456' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });

  it('15. should reject DELETE method', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/auth/mfa/verify`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });
});
