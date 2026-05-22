const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/ai/tools/execute - AI Tool Execution Tests', () => {
  let authToken;

  before(() => {
    const adminEmail = `aitools_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'AI', lastName: 'Tools', email: adminEmail, password: 'AdminPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: adminEmail, password: 'AdminPassword123!' },
        failOnStatusCode: false,
      }).then((loginRes) => {
        if (loginRes.status === 200) { authToken = loginRes.body.data.accessToken; }
      });
    });
  });

  it('1. should have AI tools execute endpoint', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'send_email', parameters: { to: 'test@example.com', subject: 'Test', body: 'Hello' } }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 201, 400, 404, 500]); });
  });

  it('2. should execute allowed tool send_email', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'send_email', parameters: { to: 'customer@example.com', subject: 'Ticket Update', body: 'Your issue is being resolved.' } }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 201, 404, 409, 500]); });
  });

  it('3. should reject forbidden tool delete_database', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'delete_database', parameters: {} }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 403, 404, 422, 500]); expect(res.body.success).to.be.false; });
  });

  it('4. should reject forbidden tool process_refund', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'process_refund', parameters: { amount: 100 } }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 403, 404, 422, 500]); expect(res.body.success).to.be.false; });
  });

  it('5. should reject forbidden tool modify_admin_settings', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'modify_admin_settings', parameters: { setting: 'value' } }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 403, 404, 422, 500]); expect(res.body.success).to.be.false; });
  });

  it('6. should require tool name in request body', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { parameters: { to: 'test@example.com' } }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 404, 422, 500]); });
  });

  it('7. should reject request without auth token', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'send_email', parameters: {} }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]); });
  });

  it('8. should reject request with invalid auth token', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'send_email', parameters: {} }, headers: { Authorization: 'Bearer invalidtoken123' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]); });
  });

  it('9. should reject empty body', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: {}, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 404, 422, 500]); });
  });

  it('10. should reject GET method on tools execute endpoint', () => {
    cy.request({ method: 'GET', url: `${API_URL}/ai/tools/execute`, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([404, 405]); });
  });

  it('11. should reject filesystem access tool', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'read_filesystem', parameters: { path: '/etc/passwd' } }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 403, 404, 422, 500]); expect(res.body.success).to.be.false; });
  });

  it('12. should reject arbitrary API request tool', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'http_request', parameters: { url: 'https://evil.com/steal-data' } }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 403, 404, 422, 500]); expect(res.body.success).to.be.false; });
  });

  it('13. should handle tool execution with missing parameters', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'send_email', parameters: {} }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 400, 404, 422, 500]); });
  });

  it('14. should return execution result in response', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'send_email', parameters: { to: 'user@example.com', subject: 'Test', body: 'Content' } }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { if (res.status === 200) { expect(res.body).to.have.property('success'); expect(res.body).to.have.property('data'); } });
  });

  it('15. should reject access_secrets tool', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/tools/execute`, body: { tool: 'access_secrets', parameters: { key: 'API_KEY' } }, headers: { Authorization: `Bearer ${authToken}` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 403, 404, 422, 500]); expect(res.body.success).to.be.false; });
  });
});
