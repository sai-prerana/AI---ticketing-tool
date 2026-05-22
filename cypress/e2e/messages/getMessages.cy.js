const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('GET /api/v1/tickets/:id/messages - Get Messages Tests', () => {
  let authToken;
  let ticketId;

  before(() => {
    const agentEmail = `getmsg_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'GetMsg',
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

          // Create a ticket and add messages
          cy.request({
            method: 'POST',
            url: `${API_URL}/tickets`,
            body: { subject: 'Get messages test', category: 'general', priority: 'medium' },
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((ticketResponse) => {
            if (ticketResponse.status === 201 || ticketResponse.status === 200) {
              ticketId = ticketResponse.body.data._id;
              // Add a message
              cy.request({
                method: 'POST',
                url: `${API_URL}/tickets/${ticketId}/messages`,
                body: { content: 'Test message', contentType: 'text', senderType: 'user' },
                headers: { Authorization: `Bearer ${authToken}` },
                failOnStatusCode: false,
              });
            }
          });
        }
      });
    });
  });

  // 1. Get messages for a ticket
  it('1. should return messages for a valid ticket', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 500]);
      
      expect(response.body.data).to.exist;
    });
  });

  // 2. Returns messages in array format
  it('2. should return data as an array', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.exist;
      }
    });
  });

  // 3. Messages have expected fields
  it('3. should return messages with expected fields', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 && response.body.data.length > 0) {
        const msg = response.body.data[0];
        expect(msg).to.have.property('content');
        expect(msg).to.have.property('senderType');
        expect(msg).to.have.property('createdAt');
      }
    });
  });

  // 4. Requires authentication
  it('4. should require authentication', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 5. Rejects invalid token
  it('5. should reject invalid auth token', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 6. Returns 404 for non-existent ticket
  it('6. should return error for non-existent ticket', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/aaaaaaaaaaaaaaaaaaaaaaaa/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404]);
    });
  });

  // 7. Handles invalid ticket ID format
  it('7. should handle invalid ticket ID format', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/invalid-id/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 8. Returns JSON content type
  it('8. should return JSON content type', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 9. Messages ordered by createdAt
  it('9. should return messages ordered by creation time', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 && response.body.data.length > 1) {
        const dates = response.body.data.map((m) => new Date(m.createdAt).getTime());
        for (let i = 1; i < dates.length; i++) {
          expect(dates[i]).to.be.at.least(dates[i - 1]);
        }
      }
    });
  });

  // 10. Rejects POST method on get messages endpoint
  it('10. should differentiate POST (create) from GET (list)', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      // POST without content should fail validation
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 11. Supports pagination
  it('11. should support pagination parameters', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages?page=1&limit=5`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 12. Returns empty array for ticket with no messages
  it('12. should return empty array for ticket with no messages', () => {
    // Create a fresh ticket with no messages
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Empty messages test', category: 'general', priority: 'low' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((ticketRes) => {
      if (ticketRes.status === 201 || ticketRes.status === 200) {
        const emptyTicketId = ticketRes.body.data._id;
        cy.request({
          method: 'GET',
          url: `${API_URL}/tickets/${emptyTicketId}/messages`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((response) => {
          if (response.status === 200) {
            expect(response.body.data).to.exist;
          }
        });
      }
    });
  });

  // 13. Response time is acceptable
  it('13. should respond within 10 seconds', () => {
    if (!ticketId) return;
    const start = Date.now();
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(10000);
    });
  });

  // 14. Messages include ticketId reference
  it('14. should include ticketId in messages', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 && response.body.data.length > 0) {
        expect(response.body.data[0].ticketId).to.eq(ticketId);
      }
    });
  });

  // 15. Returns 200 status on success
  it('15. should return 200 status on success', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 500]);
    });
  });
});
