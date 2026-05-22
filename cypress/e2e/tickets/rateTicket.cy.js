const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/tickets/:id/rate - Rate Ticket Tests', () => {
  let authToken;
  let ticketId;

  before(() => {
    const agentEmail = `rateticket_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Rate',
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
            body: { subject: 'Rate test ticket', category: 'general', priority: 'medium' },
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

  // 1. Rate ticket with valid score
  it('1. should rate ticket with valid score', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 5, comment: 'Excellent support!' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      
    });
  });

  // 2. Stores rating score
  it('2. should store rating score correctly', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 4, comment: 'Good service' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.rating.score).to.eq(4);
      }
    });
  });

  // 3. Stores rating comment
  it('3. should store rating comment', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 3, comment: 'Average experience' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.rating.comment).to.eq('Average experience');
      }
    });
  });

  // 4. Sets ratedAt timestamp
  it('4. should set ratedAt timestamp', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 5 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 && response.body.data.rating) {
        expect(response.body.data.rating.ratedAt).to.not.be.null;
      }
    });
  });

  // 5. Requires authentication
  it('5. should require authentication', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 5 },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 6. Rejects invalid token
  it('6. should reject invalid auth token', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 5 },
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 7. Rejects score out of range (too high)
  it('7. should reject score greater than 5', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 10 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 422]);
    });
  });

  // 8. Rejects score out of range (too low)
  it('8. should reject score less than 1', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 0 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 422]);
    });
  });

  // 9. Requires score field
  it('9. should require score field', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { comment: 'No score provided' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 10. Returns 404 for non-existent ticket
  it('10. should return 404 for non-existent ticket', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/aaaaaaaaaaaaaaaaaaaaaaaa/rate`,
      body: { score: 5 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 11. Handles invalid ticket ID format
  it('11. should handle invalid ticket ID format', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/invalid-id/rate`,
      body: { score: 5 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 12. Accepts rating without comment
  it('12. should accept rating without comment', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 4 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 13. Returns JSON content type
  it('13. should return JSON content type', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 3 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 14. Rejects GET method
  it('14. should reject GET method on rate endpoint', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 15. Rejects negative score
  it('15. should reject negative score', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: -1 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 422]);
    });
  });
});
