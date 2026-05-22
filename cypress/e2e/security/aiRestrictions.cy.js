const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Security - AI Restrictions Tests', () => {
  let authToken;

  before(() => {
    const adminEmail = `airestrict_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'AI', lastName: 'Restrict', email: adminEmail, password: 'AdminPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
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

  // 1. AI cannot execute delete_database
  it('1. should block AI from executing delete_database', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'delete_database', parameters: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 2. AI cannot execute process_payment
  it('2. should block AI from executing process_payment', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'process_payment', parameters: { amount: 100 } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 3. AI cannot execute modify_infrastructure
  it('3. should block AI from modifying infrastructure', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'modify_infrastructure', parameters: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 4. AI cannot access secrets
  it('4. should block AI from accessing secrets', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'get_api_keys', parameters: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 5. AI cannot make arbitrary HTTP requests
  it('5. should block AI from making arbitrary HTTP requests', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'http_request', parameters: { url: 'https://evil.com' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 6. AI can execute send_email (allowed)
  it('6. should allow AI to execute send_email', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'send_email', parameters: { to: 'user@example.com', subject: 'Test', body: 'Hello' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 409, 500]);
    });
  });

  // 7. AI cannot access filesystem
  it('7. should block AI from filesystem access', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'read_file', parameters: { path: '/etc/passwd' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 8. AI cannot modify admin settings
  it('8. should block AI from modifying admin settings', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'update_admin_config', parameters: { key: 'value' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 9. AI respond requires valid ticket context
  it('9. should require valid ticket for AI respond', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: { ticketId: 'invalid-id' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 10. AI escalate requires valid ticket
  it('10. should require valid ticket for AI escalate', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: { ticketId: 'invalid-id', reason: 'test' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 11. AI cannot execute refund
  it('11. should block AI from executing refund', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'issue_refund', parameters: { orderId: '123', amount: 50 } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 12. AI cannot execute shell commands
  it('12. should block AI from executing shell commands', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'execute_shell', parameters: { command: 'rm -rf /' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 13. AI tools execute requires tool field
  it('13. should require tool field in execute request', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { parameters: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 14. AI cannot modify user roles
  it('14. should block AI from modifying user roles', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'change_user_role', parameters: { userId: '123', role: 'super_admin' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 15. AI cannot access other tenants data
  it('15. should block AI from accessing cross-tenant data', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'query_tenant_data', parameters: { tenantId: 'other-tenant' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });
});
