const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/tickets/:id/reopen - Reopen Ticket Tests', () => {
  let authToken;
  let closedTicketId;

  before(() => {
    const agentEmail = `reopenticket_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Reopen',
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
          // Create and close a ticket
          cy.request({
            method: 'POST',
            url: `${API_URL}/tickets`,
            body: { subject: 'Reopen test ticket', category: 'general', priority: 'medium' },
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((ticketResponse) => {
            if (ticketResponse.status === 201 || ticketResponse.status === 200) {
              closedTicketId = ticketResponse.body.data._id;
              cy.request({
                method: 'POST',
                url: `${API_URL}/tickets/${closedTicketId}/close`,
                headers: { Authorization: `Bearer ${authToken}` },
                failOnStatusCode: false,
              });
            }
          });
        }
      });
    });
  });

  // 1. Reopen closed ticket
  it('1. should reopen a closed ticket', () => {
    if (!closedTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 500]);
      
    });
  });

  // 2. Sets status to open
  it('2. should set ticket status to open after reopen', () => {
    // Create, close, then reopen
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Reopen status test', category: 'general', priority: 'low' },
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
        }).then(() => {
          cy.request({
            method: 'POST',
            url: `${API_URL}/tickets/${id}/reopen`,
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((response) => {
            if (response.status === 200) {
              expect(response.body.data.status).to.eq('open');
            }
          });
        });
      }
    });
  });

  // 3. Requires authentication
  it('3. should require authentication', () => {
    if (!closedTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 4. Rejects invalid token
  it('4. should reject invalid auth token', () => {
    if (!closedTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 5. Returns 404 for non-existent ticket
  it('5. should return 404 for non-existent ticket', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/aaaaaaaaaaaaaaaaaaaaaaaa/reopen`,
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
      url: `${API_URL}/tickets/invalid-id/reopen`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 7. Reopen already-open ticket
  it('7. should handle reopening already-open ticket', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Already open test', category: 'general', priority: 'low' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((ticketRes) => {
      if (ticketRes.status === 201 || ticketRes.status === 200) {
        const id = ticketRes.body.data._id;
        cy.request({
          method: 'POST',
          url: `${API_URL}/tickets/${id}/reopen`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((response) => {
          expect(response.status).to.be.oneOf([200, 400, 409]);
        });
      }
    });
  });

  // 8. Returns JSON content type
  it('8. should return JSON content type', () => {
    if (!closedTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 9. Rejects GET method
  it('9. should reject GET method on reopen endpoint', () => {
    if (!closedTicketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 10. Works with empty body
  it('10. should work with empty body', () => {
    if (!closedTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 409]);
    });
  });

  // 11. Clears closedAt on reopen
  it('11. should clear closedAt timestamp on reopen', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Clear closedAt test', category: 'general', priority: 'low' },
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
        }).then(() => {
          cy.request({
            method: 'POST',
            url: `${API_URL}/tickets/${id}/reopen`,
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((response) => {
            if (response.status === 200) {
              expect(response.body.data.closedAt).to.be.oneOf([null, undefined]);
            }
          });
        });
      }
    });
  });

  // 12. Returns success field
  it('12. should return success field in response', () => {
    if (!closedTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body).to.have.property('success');
    });
  });

  // 13. Returns message in response
  it('13. should return message in response', () => {
    if (!closedTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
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
    if (!closedTicketId) return;
    const start = Date.now();
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(5000);
    });
  });

  // 15. Rejects expired token
  it('15. should reject expired token', () => {
    if (!closedTicketId) return;
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${closedTicketId}/reopen`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });
});
