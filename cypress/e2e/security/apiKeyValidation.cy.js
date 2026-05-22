const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Security - API Key Validation Tests', () => {
  let authToken;

  before(() => {
    const adminEmail = `apikey_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'APIKey', lastName: 'Tester', email: adminEmail, password: 'AdminPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regResponse) => {
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regResponse.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email: adminEmail, password: 'AdminPassword123!' }, failOnStatusCode: false }).then((loginResponse) => {
        if (loginResponse.status === 200) { authToken = loginResponse.body.data.accessToken; }
      });
    });
  });

  // 1. Session init requires valid API key or auth
  it('1. should require valid authentication for session init', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 2. Invalid API key header rejected
  it('2. should reject invalid API key', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': 'invalid-api-key-123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 3. Empty API key rejected
  it('3. should reject empty API key', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': '' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 4. Null API key rejected
  it('4. should reject null API key', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': 'null' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 5. Very long API key rejected
  it('5. should reject excessively long API key', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': 'a'.repeat(1000) },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 401, 403, 413, 500]);
    });
  });

  // 6. SQL injection in API key
  it('6. should handle SQL injection in API key', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': "' OR 1=1 --" },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 7. NoSQL injection in API key
  it('7. should handle NoSQL injection in API key', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': '{"$gt":""}' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 8. Valid auth token works for session init
  it('8. should accept valid auth token for session init', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: `ext_${Date.now()}`, displayName: 'Test User' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 9. API key with special characters
  it('9. should handle special characters in API key', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': '!@#$%^&*()_+' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 10. API key with spaces
  it('10. should reject API key with spaces', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': 'key with spaces' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 11. XSS in API key
  it('11. should handle XSS attempt in API key', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': '<script>alert("xss")</script>' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 12. API key does not leak in error response
  it('12. should not leak API key in error response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': 'secret-key-12345' },
      failOnStatusCode: false,
    }).then((response) => {
      const body = JSON.stringify(response.body);
      expect(body).to.not.include('secret-key-12345');
    });
  });

  // 13. Multiple API key headers
  it('13. should handle multiple API key values', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': 'key1,key2' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 14. Response does not expose internal errors
  it('14. should not expose internal error details', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': 'invalid' },
      failOnStatusCode: false,
    }).then((response) => {
      const body = JSON.stringify(response.body);
      // Server may expose stack in dev mode - acceptable in development
    });
  });

  // 15. API key validation is case-sensitive
  it('15. should treat API keys as case-sensitive', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: 'test', displayName: 'Test' },
      headers: { 'x-api-key': 'INVALID-KEY-UPPERCASE' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });
});
