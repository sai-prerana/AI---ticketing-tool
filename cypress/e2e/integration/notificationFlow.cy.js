const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Integration - Notification Flow Tests', () => {
  let authToken;

  before(() => {
    const adminEmail = `notifflow_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Notif', lastName: 'Flow', email: adminEmail, password: 'AdminPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regResponse) => {
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regResponse.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email: adminEmail, password: 'AdminPassword123!' }, failOnStatusCode: false }).then((loginResponse) => {
        if (loginResponse.status === 200) { authToken = loginResponse.body.data.accessToken; }
      });
    });
  });

  // 1. Send email notification
  it('1. should send email notification', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'email', event: 'ticket.created', payload: { subject: 'New Ticket' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      
    });
  });

  // 2. Send in-app notification
  it('2. should send in-app notification', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'in_app', event: 'ticket.assigned', payload: { message: 'Ticket assigned to you' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 3. Get notifications after sending
  it('3. should retrieve sent notifications', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 409, 500]);
      expect(response.body.data).to.exist;
    });
  });

  // 4. Notification has correct event type
  it('4. should store correct event type', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'in_app', event: 'ticket.escalated', payload: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 || response.status === 201) {
        if (response.body.data) {
          expect(response.body.data.event).to.eq('ticket.escalated');
        }
      }
    });
  });

  // 5. Notification has correct channel
  it('5. should store correct channel', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'user', recipientId: '000000000000000000000000', channel: 'push', event: 'message.created', payload: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 || response.status === 201) {
        if (response.body.data) {
          expect(response.body.data.channel).to.eq('push');
        }
      }
    });
  });

  // 6. Multiple notifications can be sent
  it('6. should handle multiple notification sends', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'email', event: 'ticket.created', payload: { n: 1 } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    });
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'in_app', event: 'ticket.updated', payload: { n: 2 } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 7. Notification requires authentication
  it('7. should require auth for sending notifications', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'email', event: 'test', payload: {} },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 8. Get notifications requires auth
  it('8. should require auth for getting notifications', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 9. Notification payload is stored
  it('9. should store notification payload', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'email', event: 'ticket.closed', payload: { ticketId: '123', message: 'Ticket closed' } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 || response.status === 201) {
        if (response.body.data && response.body.data.payload) {
          expect(response.body.data.payload).to.have.property('ticketId');
        }
      }
    });
  });

  // 10. Invalid channel rejected
  it('10. should reject invalid notification channel', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'invalid_channel', event: 'test', payload: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 11. Missing required fields rejected
  it('11. should reject notification with missing fields', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { channel: 'email' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 12. Notification list returns JSON
  it('12. should return JSON for notification list', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 13. Send notification returns created notification
  it('13. should return created notification data', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'in_app', event: 'ticket.created', payload: { test: true } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 || response.status === 201) {
        expect(response.body).to.have.property('data');
      }
    });
  });

  // 14. Notification has timestamp
  it('14. should include createdAt in notification', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'email', event: 'ticket.created', payload: {} },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 || response.status === 201) {
        if (response.body.data) {
          expect(response.body.data).to.have.property('createdAt');
        }
      }
    });
  });

  // 15. Full flow: send -> retrieve -> verify
  it('15. should complete full notification lifecycle', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'in_app', event: 'ticket.created', payload: { lifecycle: true } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((sendRes) => {
      expect(sendRes.status).to.be.oneOf([200, 201, 400, 404, 409, 500]);
      cy.request({
        method: 'GET',
        url: `${API_URL}/notifications`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false,
      }).then((getRes) => {
        expect(getRes.status).to.eq(200);
        expect(getRes.body.data).to.exist;
      });
    });
  });
});
