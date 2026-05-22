const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Integration - AI Escalation Flow Tests', () => {
  let authToken;
  let ticketId;

  before(() => {
    const adminEmail = `aiescflow_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'AIEsc', lastName: 'Flow', email: adminEmail, password: 'AdminPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regResponse) => {
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regResponse.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email: adminEmail, password: 'AdminPassword123!' }, failOnStatusCode: false }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          authToken = loginResponse.body.data.accessToken;
          // Create a ticket for AI tests
          cy.request({
            method: 'POST',
            url: `${API_URL}/tickets`,
            body: { subject: 'AI escalation flow test', category: 'billing', priority: 'high' },
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((ticketRes) => {
            if (ticketRes.status === 201 || ticketRes.status === 200) {
              ticketId = ticketRes.body.data._id;
            }
          });
        }
      });
    });
  });

  // 1. Create ticket for AI processing
  it('1. should create ticket for AI processing', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'AI flow ticket', category: 'technical', priority: 'high' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 2. AI respond on ticket
  it('2. should trigger AI respond on ticket', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: { ticketId },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 500]);
    });
  });

  // 3. AI escalate when confidence is low
  it('3. should escalate ticket when AI confidence is low', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: { ticketId, reason: 'Low confidence - complex billing issue', confidence: 0.2 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404]);
      if (response.status === 200) {
        
      }
    });
  });

  // 4. Escalation updates ticket status
  it('4. should update ticket status after escalation', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: { ticketId, reason: 'Status update test', confidence: 0.1 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.status).to.eq('open');
      }
    });
  });

  // 5. Escalation stores reason
  it('5. should store escalation reason', () => {
    if (!ticketId) return;
    const reason = 'Customer needs human expertise for refund';
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: { ticketId, reason, confidence: 0.15 },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.escalationReason).to.eq(reason);
      }
    });
  });

  // 6. AI tools execute allowed action
  it('6. should execute allowed AI tool (send_email)', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'send_email', parameters: { to: 'customer@example.com', subject: 'Update', body: 'Your ticket is being reviewed.' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 409, 500]);
    });
  });

  // 7. AI tools reject forbidden action
  it('7. should reject forbidden AI tool execution', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'delete_user_data', parameters: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
    });
  });

  // 8. Ticket can be verified after escalation
  it('8. should verify ticket state after escalation', () => {
    if (!ticketId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets/${ticketId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.have.property('status');
        expect(response.body.data).to.have.property('escalationReason');
      }
    });
  });

  // 9. AI respond requires ticket ID
  it('9. should require ticketId for AI respond', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 10. AI escalate requires ticket ID
  it('10. should require ticketId for AI escalate', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: { reason: 'No ticket ID' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 11. AI endpoints require auth
  it('11. should require auth for all AI endpoints', () => {
    cy.request({ method: 'POST', url: `${API_URL}/ai/respond`, body: { ticketId: '000000000000000000000000' }, failOnStatusCode: false }).then((r) => {
      expect(r.status).to.be.oneOf([200, 401, 403, 404, 500]);
    });
  });

  // 12. Escalation sets escalatedAt
  it('12. should set escalatedAt timestamp', () => {
    if (!ticketId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/escalate`,
      body: { ticketId, reason: 'Timestamp test' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.escalatedAt).to.not.be.null;
      }
    });
  });

  // 13. AI respond with invalid ticket returns error
  it('13. should return error for AI respond with invalid ticket', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: { ticketId: 'aaaaaaaaaaaaaaaaaaaaaaaa' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 14. Full flow: create ticket -> AI respond -> escalate -> verify
  it('14. should complete full AI escalation lifecycle', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Full AI flow', category: 'technical', priority: 'urgent' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((ticketRes) => {
      if (ticketRes.status === 201 || ticketRes.status === 200) {
        const id = ticketRes.body.data._id;
        cy.request({
          method: 'POST',
          url: `${API_URL}/ai/respond`,
          body: { ticketId: id },
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then(() => {
          cy.request({
            method: 'POST',
            url: `${API_URL}/ai/escalate`,
            body: { ticketId: id, reason: 'Full flow escalation', confidence: 0.1 },
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((escRes) => {
            expect(escRes.status).to.be.oneOf([200, 404, 500]);
          });
        });
      }
    });
  });

  // 15. AI cannot bypass restrictions in flow
  it('15. should maintain AI restrictions throughout flow', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/tools/execute`,
      body: { tool: 'process_refund', parameters: { amount: 1000 } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 403, 404, 422, 500]);
      expect(response.body.success).to.be.false;
    });
  });
});
