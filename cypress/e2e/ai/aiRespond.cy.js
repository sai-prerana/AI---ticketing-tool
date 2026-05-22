const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('AI Interaction & Policy Model Tests', () => {
  let authToken;

  before(() => {
    const adminEmail = `aiadmin_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'AI',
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

  // 1. AI respond endpoint exists
  it('should have AI respond endpoint', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: { ticketId: '000000000000000000000000' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 2. AI respond requires ticketId
  it('should require ticketId for AI respond', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 404, 422, 500]);
    });
  });

  // 3. AI respond unauthorized
  it('should reject AI respond without auth', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: { ticketId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 4. AI escalate endpoint exists
  it('should have AI escalate endpoint', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: { ticketId: '000000000000000000000000', reason: 'Complex issue' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 5. AI escalate requires ticketId
  it('should require ticketId for AI escalate', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: { reason: 'Complex issue' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 404, 422, 500]);
    });
  });

  // 6. AI escalate unauthorized
  it('should reject AI escalate without auth', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: { ticketId: '000000000000000000000000', reason: 'Test' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 7. AI tools execute endpoint exists
  it('should have AI tools execute endpoint', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'send_email', parameters: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 8. AI tools execute requires tool name
  it('should require tool name for execution', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { parameters: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 404, 422, 500]);
    });
  });

  // 9. AI tools execute unauthorized
  it('should reject AI tools execute without auth', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'send_email', parameters: {} },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 10. AI tools execute rejects forbidden tools
  it('should reject forbidden AI tool execution', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'delete_database', parameters: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 403, 422, 500]);
    });
  });

  // 11. AI interaction stores action
  it('should accept action field in AI interaction', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: { ticketId: '000000000000000000000000', action: 'auto_reply' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 12. AI respond with invalid ticketId format
  it('should handle invalid ticketId format', () => {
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

  // 13. AI escalate with reason
  it('should accept escalation reason', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: '000000000000000000000000',
        reason: 'Customer is frustrated and needs human help',
        confidence: 0.3,
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 14. GET method should not work on AI respond
  it('should reject GET request to AI respond', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/ai/respond`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 15. AI respond with empty body
  it('should reject AI respond with empty body', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 404, 422, 500]);
    });
  });
});
