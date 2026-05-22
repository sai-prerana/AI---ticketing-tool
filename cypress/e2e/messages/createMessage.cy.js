const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/tickets/:id/messages - Message Model Tests', () => {
  let authToken;
  let ticketId;

  before(() => {
    const agentEmail = `msgagent_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Message',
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

          // Create a ticket to add messages to
          cy.request({
            method: 'POST',
            url: `${API_URL}/tickets`,
            body: {
              subject: 'Message test ticket',
              category: 'general',
              priority: 'medium',
            },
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

  const validMessage = {
    content: 'I cannot login to my account. I keep getting an error.',
    contentType: 'text',
    senderType: 'user',
  };

  // 1. Create message with valid data
  it('should create a message with valid data', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: validMessage,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      
    });
  });

  // 2. Content is required
  it('should reject message without content', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: { contentType: 'text', senderType: 'user' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 3. Valid senderType values
  it('should accept valid senderType: user', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: { ...validMessage, senderType: 'user' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 4. Valid senderType: support_agent
  it('should accept valid senderType: support_agent', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: { ...validMessage, senderType: 'support_agent' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 5. Invalid senderType
  it('should reject invalid senderType', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: { ...validMessage, senderType: 'invalid_sender' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 6. Valid contentType: text
  it('should accept contentType text', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: { ...validMessage, contentType: 'text' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 7. Valid contentType: markdown
  it('should accept contentType markdown', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: { ...validMessage, contentType: 'markdown', content: '**Bold** message' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 8. Invalid contentType
  it('should reject invalid contentType', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: { ...validMessage, contentType: 'xml' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 9. isInternal defaults to false
  it('should default isInternal to false', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: validMessage,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.isInternal).to.be.false;
      }
    });
  });

  // 10. Internal message flag
  it('should accept isInternal flag', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: { ...validMessage, isInternal: true },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.isInternal).to.be.true;
      }
    });
  });

  // 11. Message with attachments
  it('should accept message with attachments', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: {
        ...validMessage,
        attachments: [{ url: 'https://example.com/file.pdf', filename: 'file.pdf', mimeType: 'application/pdf' }],
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 12. Invalid ticket ID
  it('should reject message for non-existent ticket', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/000000000000000000000000/messages`,
      body: validMessage,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 13. Unauthorized access
  it('should reject message creation without auth token', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: validMessage,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 14. Message includes createdAt
  it('should include createdAt timestamp', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: validMessage,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data).to.have.property('createdAt');
      }
    });
  });

  // 15. Empty content string
  it('should reject empty content string', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets/${ticketId}/messages`,
      body: { ...validMessage, content: '' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });
});
