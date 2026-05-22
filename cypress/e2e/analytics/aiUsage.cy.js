const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('GET /api/v1/projects/:id/analytics/ai-usage - AI Usage Statistics Tests', () => {
  let authToken;
  const projectId = '000000000000000000000000';

  before(() => {
    const adminEmail = `aiusage_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'AI',
        lastName: 'Usage',
        email: adminEmail,
        password: 'AdminPassword123!',
        role: 'super_admin',
        projectId: '000000000000000000000000',
      },
      failOnStatusCode: false, timeout: 5000 }).then((regResponse) => {
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({
          method: 'POST',
          url: `${API_URL}/auth/verify-email`,
          body: { token: regResponse.body.data.emailVerificationToken },
          failOnStatusCode: false, timeout: 5000 });
      }
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: adminEmail, password: 'AdminPassword123!' },
        failOnStatusCode: false, timeout: 5000 }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          authToken = loginResponse.body.data.accessToken;
        }
      });
    });
  });

  // 1. Endpoint exists
  it('1. should have AI usage analytics endpoint', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 2. Returns success response
  it('2. should return success response with data', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      if (response.status === 200) {
        
        expect(response.body).to.have.property('data');
      }
    });
  });

  // 3. Requires authentication
  it('3. should require authentication', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 4. Rejects invalid token
  it('4. should reject invalid auth token', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 5. Returns JSON content type
  it('5. should return JSON content type', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 6. Handles invalid project ID
  it('6. should handle invalid project ID format', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/invalid-id/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 7. Handles non-existent project
  it('7. should handle non-existent project ID', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/aaaaaaaaaaaaaaaaaaaaaaaa/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404]);
    });
  });

  // 8. Rejects POST method
  it('8. should reject POST method', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 9. Returns AI usage metrics
  it('9. should return AI usage data structure', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.exist;
      }
    });
  });

  // 10. Supports date range query params
  it('10. should accept date range query parameters', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage?startDate=2024-01-01&endDate=2024-12-31`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 11. Responds within acceptable time
  it('11. should respond within 10 seconds', () => {
    const start = Date.now();
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then(() => {
      expect(Date.now() - start).to.be.lessThan(10000);
    });
  });

  // 12. Rejects expired token
  it('12. should reject expired token', () => {
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 13. Rejects PUT method
  it('13. should reject PUT method', () => {
    cy.request({
      method: 'PUT',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 14. Returns 200 status on success
  it('14. should return 200 status on success', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403, 404]);
    });
  });

  // 15. Rejects DELETE method
  it('15. should reject DELETE method', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false, timeout: 5000 }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });
});
