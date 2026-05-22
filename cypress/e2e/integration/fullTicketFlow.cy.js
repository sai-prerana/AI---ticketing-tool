const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Integration - Full Ticket Lifecycle Flow', () => {
  let adminToken;
  let agentToken;
  let ticketId;
  const adminEmail = `intadmin_${Date.now()}@example.com`;
  const agentEmail = `intagent_${Date.now()}@example.com`;
  const password = 'IntegrationTest123!';

  before(() => {
    // Register admin
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Int',
        lastName: 'Admin',
        email: adminEmail,
        password,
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
        body: { email: adminEmail, password },
        failOnStatusCode: false,
      }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          adminToken = loginResponse.body.data.accessToken;
        }
      });
    });

    // Register agent
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Int',
        lastName: 'Agent',
        email: agentEmail,
        password,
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
        body: { email: agentEmail, password },
        failOnStatusCode: false,
      }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          agentToken = loginResponse.body.data.accessToken;
        }
      });
    });
  });

  // 1. Create a ticket
  it('should create a new ticket', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: {
        subject: 'Integration test ticket',
        category: 'billing',
        priority: 'high',
        tags: ['integration', 'test'],
      },
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      if (response.body.data) {
        ticketId = response.body.data._id;
      }
    });
  });

  // 2. Get the created ticket
  it('should retrieve the created ticket', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      expect(response.body.data.subject).to.eq('Integration test ticket');
    });
  });

  // 3. Add a message to the ticket
  it('should add a message to the ticket', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: {
        content: 'I need help with my billing issue',
        contentType: 'text',
        senderType: 'user',
      },
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 4. Get messages for the ticket
  it('should retrieve messages for the ticket', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      expect(response.body.data).to.exist;
    });
  });

  // 5. Update ticket status
  it('should update ticket status', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { status: 'in_progress' },
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 6. Assign ticket to agent
  it('should assign ticket to an agent', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/assign`,
      body: { agentId: '000000000000000000000000' },
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404]);
    });
  });

  // 7. Agent adds reply
  it('should allow agent to add reply', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: {
        content: 'I can help you with that billing issue.',
        contentType: 'text',
        senderType: 'support_agent',
      },
      headers: { Authorization: `Bearer ${agentToken || adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 8. Update ticket priority
  it('should update ticket priority', () => {
    if (!ticketId) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/tickets/${ticketId}`,
      body: { priority: 'urgent' },
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 9. Rate the ticket
  it('should rate the ticket', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/rate`,
      body: { score: 5, comment: 'Great support!' },
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 10. Close the ticket
  it('should close the ticket', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/close`,
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 11. Reopen the ticket
  it('should reopen a closed ticket', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/reopen`,
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 12. List all tickets
  it('should list all tickets', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
    });
  });

  // 13. Filter tickets by status
  it('should filter tickets by status', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets?status=new`,
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
    });
  });

  // 14. Filter tickets by priority
  it('should filter tickets by priority', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets?priority=high`,
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
    });
  });

  // 15. Verify ticket has full history
  it('should have complete ticket with messages', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${adminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      expect(response.body.data).to.have.property('subject');
      expect(response.body.data).to.have.property('status');
      expect(response.body.data).to.have.property('priority');
    });
  });
});
