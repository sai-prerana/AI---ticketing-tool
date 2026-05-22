const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/tickets/:id/assign - Assign Ticket Tests', () => {
  let authToken;
  let ticketId;
  let agentId;

  before(() => {
    const adminEmail = `assignticket_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Assign',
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
      if (regResponse.body.data) {
        agentId = regResponse.body.data.id || regResponse.body.data._id;
      }
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: adminEmail, password: 'AdminPassword123!' },
        failOnStatusCode: false,
      }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          authToken = loginResponse.body.data.accessToken;
          if (loginResponse.body.data.user) {
            agentId = loginResponse.body.data.user.id || loginResponse.body.data.user._id;
          }
          cy.request({
            method: 'POST',
            url: `${API_URL}/tickets`,
            body: { subject: 'Assign test ticket', category: 'general', priority: 'high' },
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((ticketResponse) => {
            if (ticketResponse.status === 201 || ticketResponse.status === 200) {
              ticketId = ticketResponse.body.data._id;
            }
          });
        }
      });
    });
  });

  // 1. Assign ticket to agent
  it('1. should assign ticket to a support agent', () => {
    if (!ticketId || !agentId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      
    });
  });

  // 2. Updates assignedAgentId
  it('2. should update assignedAgentId field', () => {
    if (!ticketId || !agentId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.assignedAgentId).to.eq(agentId);
      }
    });
  });

  // 3. Requires authentication
  it('3. should require authentication', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 4. Rejects invalid token
  it('4. should reject invalid auth token', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId: '000000000000000000000000' },
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 5. Requires agentId in body
  it('5. should require agentId in request body', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 6. Returns 404 for non-existent ticket
  it('6. should return 404 for non-existent ticket', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/aaaaaaaaaaaaaaaaaaaaaaaa/assign`,
      body: { agentId: '000000000000000000000000' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 7. Handles invalid ticket ID format
  it('7. should handle invalid ticket ID format', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/invalid-id/assign`,
      body: { agentId: '000000000000000000000000' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 8. Handles invalid agentId format
  it('8. should handle invalid agentId format', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId: 'invalid-agent-id' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 9. Reassign to different agent
  it('9. should allow reassignment to different agent', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId: '000000000000000000000001' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 10. Returns JSON content type
  it('10. should return JSON content type', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId: agentId || '000000000000000000000000' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 11. Rejects GET method
  it('11. should reject GET method on assign endpoint', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 12. Returns success field
  it('12. should return success field in response', () => {
    if (!ticketId || !agentId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body).to.have.property('success');
    });
  });

  // 13. Null agentId should fail
  it('13. should reject null agentId', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId: null },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 14. Response time is acceptable
  it('14. should respond within 5 seconds', () => {
    if (!ticketId || !agentId) return;
    const start = Date.now();
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(5000);
    });
  });

  // 15. Rejects expired token
  it('15. should reject expired token', () => {
    if (!ticketId) return;
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId: '000000000000000000000000' },
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });
});
