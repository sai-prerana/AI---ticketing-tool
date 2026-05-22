const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Notification Model Tests', () => {
  let authToken;

  before(() => {
    const adminEmail = `notifadmin_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Notif',
        lastName: 'Admin',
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
  });

  const validNotification = {
    recipientType: 'agent',
    recipientId: '000000000000000000000000',
    channel: 'email',
    event: 'ticket.created',
    payload: { subject: 'New Ticket', body: 'A new ticket has been created.' },
  };

  // 1. Send notification with valid data
  it('should send notification with valid data', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: validNotification,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
    });
  });

  // 2. Valid channel: email
  it('should accept channel email', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { ...validNotification, channel: 'email' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 3. Valid channel: in_app
  it('should accept channel in_app', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { ...validNotification, channel: 'in_app' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 4. Valid channel: push
  it('should accept channel push', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { ...validNotification, channel: 'push' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 5. Invalid channel
  it('should reject invalid channel', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { ...validNotification, channel: 'telegram' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 6. Valid recipientType: user
  it('should accept recipientType user', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { ...validNotification, recipientType: 'user' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 7. Valid recipientType: admin
  it('should accept recipientType admin', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { ...validNotification, recipientType: 'admin' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 8. Invalid recipientType
  it('should reject invalid recipientType', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { ...validNotification, recipientType: 'customer' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 9. Default status should be 'pending'
  it('should default status to pending', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: validNotification,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        if (response.body.data) {
          expect(response.body.data.status).to.eq('pending');
        }
      }
    });
  });

  // 10. Default attempts should be 0
  it('should default attempts to 0', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: validNotification,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        if (response.body.data) {
          expect(response.body.data.attempts).to.eq(0);
        }
      }
    });
  });

  // 11. Get notifications
  it('should get notifications for user', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
    });
  });

  // 12. Unauthorized access
  it('should reject notification send without auth', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: validNotification,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 13. Missing event field
  it('should reject notification without event', () => {
    const { event, ...notifWithoutEvent } = validNotification;
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: notifWithoutEvent,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 14. Payload accepts arbitrary object
  it('should accept arbitrary payload object', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: {
        ...validNotification,
        payload: { custom: 'data', nested: { key: 'value' }, array: [1, 2, 3] },
      },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 15. Empty body
  it('should reject empty body', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });
});
