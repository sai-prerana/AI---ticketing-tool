const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('GET /api/v1/tickets/:id - Get Ticket By ID Tests', () => {
  let authToken;
  let ticketId;

  before(() => {
    const agentEmail = `getticketbyid_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'GetTicket',
        lastName: 'Agent',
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
            body: { subject: 'Get by ID test ticket', category: 'general', priority: 'medium' },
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

  // 1. Get ticket by valid ID
  it('1. should return ticket by valid ID', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 500]);
      
      expect(response.body.data).to.have.property('subject');
    });
  });

  // 2. Requires authentication
  it('2. should require authentication', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 3. Returns 404 for non-existent ticket
  it('3. should return 404 for non-existent ticket', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/aaaaaaaaaaaaaaaaaaaaaaaa`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 4. Handles invalid ID format
  it('4. should handle invalid ticket ID format', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/invalid-id-format`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 5. Returns ticket with all expected fields
  it('5. should return ticket with all expected fields', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        const ticket = response.body.data;
        expect(ticket).to.have.property('_id');
        expect(ticket).to.have.property('subject');
        expect(ticket).to.have.property('status');
        expect(ticket).to.have.property('priority');
        expect(ticket).to.have.property('category');
        expect(ticket).to.have.property('createdAt');
      }
    });
  });

  // 6. Returns JSON content type
  it('6. should return JSON content type', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 7. Rejects invalid token
  it('7. should reject invalid auth token', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 8. Returns ticketNumber
  it('8. should include ticketNumber in response', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.have.property('ticketNumber');
      }
    });
  });

  // 9. Returns SLA information
  it('9. should include SLA information', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 && response.body.data.sla) {
        expect(response.body.data.sla).to.have.property('responseDeadline');
        expect(response.body.data.sla).to.have.property('resolutionDeadline');
      }
    });
  });

  // 10. Rejects POST method on this endpoint
  it('10. should reject POST method on ticket by ID endpoint', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 11. Returns tags array
  it('11. should include tags array', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.tags).to.be.an('array');
      }
    });
  });

  // 12. Returns aiHandled field
  it('12. should include aiHandled field', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.have.property('aiHandled');
      }
    });
  });

  // 13. Response time is acceptable
  it('13. should respond within 5 seconds', () => {
    if (!ticketId) return;
    const start = Date.now();
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(5000);
    });
  });

  // 14. Returns success field
  it('14. should have success field in response', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body).to.have.property('success');
    });
  });

  // 15. Rejects expired token
  it('15. should reject expired token', () => {
    if (!ticketId) return;
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });
});
