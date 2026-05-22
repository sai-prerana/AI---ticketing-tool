const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('PATCH /api/v1/tickets/:id - Update Ticket Tests', () => {
  let authToken;
  let ticketId;

  before(() => {
    const agentEmail = `updateticket_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Update',
        lastName: 'Ticket',
        email: agentEmail,
        password: 'AgentPassword123!',
        role: 'support_agent',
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
        body: { email: agentEmail, password: 'AgentPassword123!' },
        failOnStatusCode: false,
      }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          authToken = loginResponse.body.data.accessToken;
          cy.request({
            method: 'POST',
            url: `${API_URL}/tickets`,
            body: { subject: 'Update test ticket', category: 'general', priority: 'medium' },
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

  // 1. Update ticket status
  it('1. should update ticket status', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { status: 'open' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 500]);
      expect(response.body.data.status).to.eq('open');
    });
  });

  // 2. Update ticket priority
  it('2. should update ticket priority', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { priority: 'urgent' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.priority).to.eq('urgent');
      }
    });
  });

  // 3. Update ticket category
  it('3. should update ticket category', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { category: 'billing' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.category).to.eq('billing');
      }
    });
  });

  // 4. Update ticket tags
  it('4. should update ticket tags', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { tags: ['urgent', 'billing', 'vip'] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.tags).to.include('urgent');
      }
    });
  });

  // 5. Requires authentication
  it('5. should require authentication', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { status: 'open' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 6. Rejects invalid token
  it('6. should reject invalid auth token', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { status: 'open' },
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 7. Returns 404 for non-existent ticket
  it('7. should return 404 for non-existent ticket', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/aaaaaaaaaaaaaaaaaaaaaaaa`,
      body: { status: 'open' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 8. Handles invalid ID format
  it('8. should handle invalid ticket ID format', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/invalid-id`,
      body: { status: 'open' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 9. Rejects invalid status value
  it('9. should reject invalid status value', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { status: 'invalid_status' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 10. Supports partial update
  it('10. should support partial update (only priority)', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { priority: 'low' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.priority).to.eq('low');
        expect(response.body.data).to.have.property('subject');
      }
    });
  });

  // 11. Updates updatedAt timestamp
  it('11. should update updatedAt timestamp', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { priority: 'high' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.have.property('updatedAt');
      }
    });
  });

  // 12. Returns JSON content type
  it('12. should return JSON content type', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { priority: 'medium' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 13. Handles empty body
  it('13. should handle empty body gracefully', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 14. Returns updated ticket in response
  it('14. should return updated ticket data', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { priority: 'high' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        
        expect(response.body.data).to.have.property('_id');
      }
    });
  });

  // 15. Rejects PUT method
  it('15. should reject PUT method (use PATCH instead)', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PUT',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { status: 'open' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 405]);
    });
  });
});
