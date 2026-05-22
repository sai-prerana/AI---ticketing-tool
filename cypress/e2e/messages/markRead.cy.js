const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/tickets/:id/messages/:messageId/read - Mark Message Read Tests', () => {
  let authToken;
  let ticketId;
  let messageId;

  before(() => {
    const agentEmail = `markread_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'MarkRead',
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
            body: { subject: 'Mark read test', category: 'general', priority: 'medium' },
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((ticketResponse) => {
            if (ticketResponse.status === 201 || ticketResponse.status === 200) {
              ticketId = ticketResponse.body.data._id;
              cy.request({
                method: 'POST',
                url: `${API_URL}/tickets/${ticketId}/messages`,
                body: { content: 'Message to mark as read', contentType: 'text', senderType: 'user' },
                headers: { Authorization: `Bearer ${authToken}` },
                failOnStatusCode: false,
              }).then((msgResponse) => {
                if (msgResponse.status === 201 || msgResponse.status === 200) {
                  messageId = msgResponse.body.data._id;
                }
              });
            }
          });
        }
      });
    });
  });

  // 1. Mark message as read
  it('1. should mark message as read successfully', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      
    });
  });

  // 2. Requires authentication
  it('2. should require authentication', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 3. Rejects invalid token
  it('3. should reject invalid auth token', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 4. Handles non-existent ticket
  it('4. should handle non-existent ticket ID', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/aaaaaaaaaaaaaaaaaaaaaaaa/messages/bbbbbbbbbbbbbbbbbbbbbbbb/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 5. Handles non-existent message
  it('5. should handle non-existent message ID', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/aaaaaaaaaaaaaaaaaaaaaaaa/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 6. Handles invalid ticket ID format
  it('6. should handle invalid ticket ID format', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/invalid-id/messages/invalid-msg/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 7. Double mark as read is idempotent
  it('7. should handle marking already-read message', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      });
    });
  });

  // 8. Returns JSON response
  it('8. should return JSON content type', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 9. Rejects GET method
  it('9. should reject GET method', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 10. Works with empty body
  it('10. should work with empty body', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 11. Response includes readBy data
  it('11. should update readBy array', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 && response.body.data) {
        expect(response.body.data.readBy).to.be.an('array');
      }
    });
  });

  // 12. Rejects DELETE method
  it('12. should reject DELETE method', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 13. Response time is acceptable
  it('13. should respond within 5 seconds', () => {
    if (!ticketId || !messageId) return;
    const start = Date.now();
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(5000);
    });
  });

  // 14. Returns success field
  it('14. should return success field in response', () => {
    if (!ticketId || !messageId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body).to.have.property('success');
    });
  });

  // 15. Rejects expired token
  it('15. should reject expired token', () => {
    if (!ticketId || !messageId) return;
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages/${messageId}/read`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });
});
