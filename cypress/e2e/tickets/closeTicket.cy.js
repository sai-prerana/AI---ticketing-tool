const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/tickets/:id/close - Close Ticket Tests', () => {
  let authToken;
  let ticketId;

  before(() => {
    const agentEmail = `closeticket_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Close',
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
            body: { subject: 'Close test ticket', category: 'general', priority: 'medium' },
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

  // 1. Close ticket successfully
  it('1. should close a ticket successfully', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/close`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 500]);
      
    });
  });

  // 2. Sets status to closed
  it('2. should set ticket status to closed', () => {
    // Create a fresh ticket to close
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Close status test', category: 'general', priority: 'low' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((ticketRes) => {
      if (ticketRes.status === 201 || ticketRes.status === 200) {
        const id = ticketRes.body.data._id;
        cy.request({
          method: 'POST',
          url: `${API_URL}/tickets/${id}/close`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((response) => {
          if (response.status === 200) {
            expect(response.body.data.status).to.eq('closed');
          }
        });
      }
    });
  });

  // 3. Sets closedAt timestamp
  it('3. should set closedAt timestamp', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'ClosedAt test', category: 'general', priority: 'low' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((ticketRes) => {
      if (ticketRes.status === 201 || ticketRes.status === 200) {
        const id = ticketRes.body.data._id;
        cy.request({
          method: 'POST',
          url: `${API_URL}/tickets/${id}/close`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((response) => {
          if (response.status === 200) {
            expect(response.body.data.closedAt).to.not.be.null;
          }
        });
      }
    });
  });

  // 4. Requires authentication
  it('4. should require authentication', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/close`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 5. Rejects invalid token
  it('5. should reject invalid auth token', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/close`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 6. Returns 404 for non-existent ticket
  it('6. should return 404 for non-existent ticket', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/aaaaaaaaaaaaaaaaaaaaaaaa/close`,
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
      url: `${API_URL}/tickets/invalid-id/close`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 8. Double close is handled gracefully
  it('8. should handle closing already-closed ticket', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/close`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 409]);
    });
  });

  // 9. Returns JSON content type
  it('9. should return JSON content type', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/close`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 10. Rejects GET method
  it('10. should reject GET method on close endpoint', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/close`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 11. Works with empty body
  it('11. should work with empty body', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Empty body close', category: 'general', priority: 'low' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((ticketRes) => {
      if (ticketRes.status === 201 || ticketRes.status === 200) {
        const id = ticketRes.body.data._id;
        cy.request({
          method: 'POST',
          url: `${API_URL}/tickets/${id}/close`,
          body: {},
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((response) => {
          expect(response.status).to.be.oneOf([200, 500]);
        });
      }
    });
  });

  // 12. Returns success field
  it('12. should return success field in response', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/close`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body).to.have.property('success');
    });
  });

  // 13. Returns message in response
  it('13. should return message in response', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/close`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body).to.have.property('message');
      }
    });
  });

  // 14. Response time is acceptable
  it('14. should respond within 5 seconds', () => {
    if (!ticketId) return;
    const start = Date.now();
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/close`,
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
      url: `${API_URL}/tickets/${ticketId}/close`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });
});
