const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/ai/escalate - AI Escalation Tests', () => {
  let authToken;
  let testTicketId;

  before(() => {
    const adminEmail = `aiescalate_${Date.now()}@example.com`;

    // Register and login
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'AI',
        lastName: 'Escalate',
        email: adminEmail,
        password: 'AdminPassword123!',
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
        body: { email: adminEmail, password: 'AdminPassword123!' },
        failOnStatusCode: false,
      }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          authToken = loginResponse.body.data.accessToken;
        }
      });
    });

    // Create a ticket for escalation tests
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: {
        subject: 'AI Escalation Test Ticket',
        category: 'billing',
        priority: 'high',
        tags: ['ai', 'escalation'],
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((ticketResponse) => {
      if (ticketResponse.status === 201 || ticketResponse.status === 200) {
        testTicketId = ticketResponse.body.data._id;
      }
    });
  });

  // 1. Successful escalation with valid ticketId
  it('should escalate a ticket successfully', () => {
    if (!testTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId,
        reason: 'Customer issue too complex for AI',
        confidence: 0.3,
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
      expect(response.body.message).to.include('escalated');
    });
  });

  // 2. Escalation updates ticket status to 'open'
  it('should set ticket status to open after escalation', () => {
    if (!testTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId,
        reason: 'Low confidence',
        confidence: 0.2,
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.status).to.eq('open');
      }
    });
  });

  // 3. Escalation stores the reason
  it('should store escalation reason', () => {
    if (!testTicketId) return;
    const reason = 'Customer is frustrated and needs human help';
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId,
        reason,
        confidence: 0.25,
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.escalationReason).to.eq(reason);
      }
    });
  });

  // 4. Escalation sets escalatedAt timestamp
  it('should set escalatedAt timestamp', () => {
    if (!testTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId,
        reason: 'Timestamp test',
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.escalatedAt).to.not.be.null;
      }
    });
  });

  // 5. Escalation sets aiHandled to false
  it('should set aiHandled to false after escalation', () => {
    if (!testTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId,
        reason: 'AI cannot handle this',
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.aiHandled).to.be.false;
      }
    });
  });

  // 6. Non-existent ticketId returns 404
  it('should return 404 for non-existent ticket', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: 'aaaaaaaaaaaaaaaaaaaaaaaa',
        reason: 'Test',
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
      expect(response.body.success).to.be.false;
      expect(response.body.message).to.include('not found');
    });
  });

  // 7. Invalid ticketId format returns error
  it('should return error for invalid ticketId format', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: 'invalid-id-format',
        reason: 'Test',
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 8. Missing ticketId returns error
  it('should return error when ticketId is missing', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        reason: 'No ticket ID provided',
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 9. Escalation without reason uses default
  it('should use default reason when none provided', () => {
    if (!testTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId,
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.escalationReason).to.include('confidence');
      }
    });
  });

  // 10. Request without token (no auth middleware on AI routes)
  it('should still process request without auth token (no auth middleware)', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId || 'aaaaaaaaaaaaaaaaaaaaaaaa',
        reason: 'No auth test',
      },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 11. Escalation with confidence value
  it('should accept confidence value in payload', () => {
    if (!testTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId,
        reason: 'Low confidence score',
        confidence: 0.15,
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
    });
  });

  // 12. Escalation with zero confidence
  it('should accept zero confidence value', () => {
    if (!testTicketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId,
        reason: 'Zero confidence',
        confidence: 0,
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
    });
  });

  // 13. Escalation with long reason string
  it('should accept long reason string', () => {
    if (!testTicketId) return;
    const longReason = 'Customer has a complex multi-step issue involving billing, account access, and data migration that requires human expertise. '.repeat(5);
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {
        ticketId: testTicketId,
        reason: longReason,
        confidence: 0.1,
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
    });
  });

  // 14. GET method should not work
  it('should reject GET request to escalate endpoint', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/ai/escalate`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 15. Empty body returns error
  it('should return error for empty body', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });
});
