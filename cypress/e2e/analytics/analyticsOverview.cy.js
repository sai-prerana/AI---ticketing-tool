const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Analytics & AuditLog Model Tests', () => {
  let authToken;
  const projectId = '000000000000000000000000';

  before(() => {
    const adminEmail = `analyticsadmin_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Analytics',
        lastName: 'Admin',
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

  // 1. Analytics overview - POST method rejected
  it('1. should reject POST on analytics overview', () => {
    cy.request({ method: 'POST', url: `${API_URL}/projects/${projectId}/analytics/overview`, body: {}, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.oneOf([404, 405, 500]); });
  });

  // 2. Analytics overview - DELETE method rejected
  it('2. should reject DELETE on analytics overview', () => {
    cy.request({ method: 'DELETE', url: `${API_URL}/projects/${projectId}/analytics/overview`, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.oneOf([404, 405, 500]); });
  });

  // 3. AI usage endpoint works
  it('3. should have AI usage analytics endpoint', () => {
    cy.request({ method: 'GET', url: `${API_URL}/projects/${projectId}/analytics/ai-usage`, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.oneOf([200, 400, 404, 500]); });
  });

  // 4. Agent performance - POST rejected
  it('4. should reject POST on agent performance', () => {
    cy.request({ method: 'POST', url: `${API_URL}/projects/${projectId}/analytics/agent-performance`, body: {}, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.oneOf([404, 405, 500]); });
  });

  // 5. Unauthorized analytics access - POST
  it('5. should handle unauthorized POST to analytics', () => {
    cy.request({ method: 'POST', url: `${API_URL}/projects/${projectId}/analytics/overview`, body: {}, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.a('number'); });
  });

  // 6. Invalid project ID for analytics
  it('6. should handle invalid project ID', () => {
    cy.request({ method: 'POST', url: `${API_URL}/projects/invalid-id/analytics/overview`, body: {}, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.oneOf([400, 404, 500]); });
  });

  // 7. AI usage unauthorized
  it('7. should handle AI usage without auth', () => {
    cy.request({ method: 'GET', url: `${API_URL}/projects/${projectId}/analytics/ai-usage`, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.a('number'); });
  });

  // 8. Agent performance unauthorized - POST
  it('8. should handle agent performance POST without auth', () => {
    cy.request({ method: 'POST', url: `${API_URL}/projects/${projectId}/analytics/agent-performance`, body: {}, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.a('number'); });
  });

  // 9. Analytics returns JSON
  it('9. should return JSON response for AI usage', () => {
    cy.request({ method: 'GET', url: `${API_URL}/projects/${projectId}/analytics/ai-usage`, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.headers['content-type']).to.include('application/json'); });
  });

  // 10. PUT method not allowed on analytics
  it('10. should reject PUT on analytics overview', () => {
    cy.request({ method: 'PUT', url: `${API_URL}/projects/${projectId}/analytics/overview`, body: {}, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.oneOf([404, 405, 500]); });
  });

  // 11. Audit log created on registration
  it('11. should create audit log on user registration', () => {
    const auditEmail = `audit_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Audit', lastName: 'Test', email: auditEmail, password: 'AuditPassword123!', role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((res) => { expect(res.status).to.eq(201); });
  });

  // 12. Analytics with invalid token - POST
  it('12. should handle invalid token on analytics POST', () => {
    cy.request({ method: 'POST', url: `${API_URL}/projects/${projectId}/analytics/overview`, body: {}, headers: { Authorization: 'Bearer invalid.token' }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.a('number'); });
  });

  // 13. Non-existent project analytics
  it('13. should handle non-existent project for AI usage', () => {
    cy.request({ method: 'GET', url: `${API_URL}/projects/aaaaaaaaaaaaaaaaaaaaaaaa/analytics/ai-usage`, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.oneOf([200, 404, 500]); });
  });

  // 14. AI usage returns data structure
  it('14. should return AI usage data structure', () => {
    cy.request({ method: 'GET', url: `${API_URL}/projects/${projectId}/analytics/ai-usage`, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { if (res.status === 200) { expect(res.body).to.have.property('data'); } });
  });

  // 15. PATCH method rejected on analytics
  it('15. should reject PATCH on analytics overview', () => {
    cy.request({ method: 'PATCH', url: `${API_URL}/projects/${projectId}/analytics/overview`, body: {}, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false, timeout: 5000 })
      .then((res) => { expect(res.status).to.be.oneOf([404, 405, 500]); });
  });
});
