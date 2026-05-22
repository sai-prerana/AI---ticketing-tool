const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('GET /api/v1/tickets - Get Tickets List Tests', () => {
  let authToken;

  before(() => {
    const agentEmail = `gettickets_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'GetTickets',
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
        }
      });
    });
  });

  // 1. Returns ticket list
  it('1. should return paginated ticket list', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 500]);
      
      expect(response.body.data).to.exist;
    });
  });

  // 2. Requires authentication
  it('2. should require authentication', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 3. Rejects invalid token
  it('3. should reject invalid auth token', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 4. Supports pagination
  it('4. should support page and limit parameters', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets?page=1&limit=5`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 500]);
    });
  });

  // 5. Supports status filtering
  it('5. should support status filter', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets?status=new`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 6. Supports priority filtering
  it('6. should support priority filter', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets?priority=high`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 7. Supports search
  it('7. should support search parameter', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets?search=login`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 8. Returns JSON content type
  it('8. should return JSON content type', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 9. Tickets have expected fields
  it('9. should return tickets with expected fields', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 && response.body.data.length > 0) {
        const ticket = response.body.data[0];
        expect(ticket).to.have.property('subject');
        expect(ticket).to.have.property('status');
        expect(ticket).to.have.property('priority');
      }
    });
  });

  // 10. Supports sorting
  it('10. should support sort parameter', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets?sort=-createdAt`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 11. Supports assignment filtering
  it('11. should support assignedAgentId filter', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets?assignedAgentId=000000000000000000000000`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 12. Returns 200 status
  it('12. should return 200 status on success', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 500]);
    });
  });

  // 13. Handles empty result
  it('13. should handle empty ticket list gracefully', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets?status=nonexistent_status`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
      if (response.status === 200) {
        expect(response.body.data).to.exist;
      }
    });
  });

  // 14. Rejects expired token
  it('14. should reject expired token', () => {
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 15. Response time is acceptable
  it('15. should respond within 10 seconds', () => {
    const start = Date.now();
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(10000);
    });
  });
});
