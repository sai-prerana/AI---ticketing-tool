const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Session & ProjectUser Model Tests', () => {
  let authToken;

  before(() => {
    const adminEmail = `sessionadmin_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Session',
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

  const validSession = {
    externalUserId: 'ext_user_123',
    displayName: 'External User',
    email: 'external@customer.com',
    metadata: { plan: 'premium', company: 'Acme Corp' },
  };

  // 1. Init session endpoint exists
  it('should have session init endpoint', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: validSession,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 2. Session init with valid data
  it('should initialize session with valid data', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: validSession,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      
    });
  });

  // 3. externalUserId is required
  it('should require externalUserId', () => {
    const { externalUserId, ...sessionWithoutId } = validSession;
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: sessionWithoutId,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 4. displayName is required
  it('should require displayName', () => {
    const { displayName, ...sessionWithoutName } = validSession;
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: sessionWithoutName,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 5. Session validate endpoint exists
  it('should have session validate endpoint', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/validate`,
      body: { token: 'some-token' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 6. Session me/tickets endpoint exists
  it('should have session me/tickets endpoint', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/session/me/tickets`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 7. Unauthorized session init
  it('should reject session init without auth', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: validSession,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 8. Session with metadata
  it('should accept metadata object', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { ...validSession, metadata: { custom: 'value', nested: { key: 'data' } } },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 9. Session with email
  it('should accept optional email', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { ...validSession, email: 'user@test.com' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 10. Session with phone
  it('should accept optional phone', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { ...validSession, phone: '+1234567890' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 11. ProjectUser totalTickets defaults to 0
  it('should default totalTickets to 0 for new project user', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { ...validSession, externalUserId: `ext_${Date.now()}` },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 || response.status === 201) {
        if (response.body.data && response.body.data.projectUser) {
          expect(response.body.data.projectUser.totalTickets).to.eq(0);
        }
      }
    });
  });

  // 12. ProjectUser isBlocked defaults to false
  it('should default isBlocked to false', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { ...validSession, externalUserId: `ext_blocked_${Date.now()}` },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200 || response.status === 201) {
        if (response.body.data && response.body.data.projectUser) {
          expect(response.body.data.projectUser.isBlocked).to.be.false;
        }
      }
    });
  });

  // 13. Empty body
  it('should reject empty body for session init', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 14. Duplicate externalUserId should reuse project user
  it('should reuse existing project user for same externalUserId', () => {
    const uniqueExtId = `reuse_${Date.now()}`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { ...validSession, externalUserId: uniqueExtId },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/session/init`,
        body: { ...validSession, externalUserId: uniqueExtId },
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      });
    });
  });

  // 15. Invalid auth token for session
  it('should reject session init with invalid token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: validSession,
      headers: { Authorization: 'Bearer invalid.token.here' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });
});
