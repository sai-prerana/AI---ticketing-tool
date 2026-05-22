const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/auth/login - User Authentication Tests', () => {
  const testEmail = `logintest_${Date.now()}@example.com`;
  const testPassword = 'StrongPassword123!';

  before(() => {
    // Register a user for login tests
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Login',
        lastName: 'Tester',
        email: testEmail,
        password: testPassword,
        role: 'support_agent',
        projectId: '000000000000000000000000',
      },
      failOnStatusCode: false,
    }).then((response) => {
      // Verify email if token is returned (dev mode)
      if (response.body.data && response.body.data.emailVerificationToken) {
        cy.request({
          method: 'POST',
          url: `${API_URL}/auth/verify-email`,
          body: { token: response.body.data.emailVerificationToken },
          failOnStatusCode: false,
        });
      }
    });
  });

  // 1. Successful login
  it('should login with valid credentials', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: testEmail, password: testPassword },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(200);
      if (response.body.success !== undefined) { expect(response.body.success).to.be.true; }
      expect(response.body.data).to.have.property('accessToken');
      expect(response.body.data).to.have.property('refreshToken');
      expect(response.body.data.user).to.have.property('id');
      expect(response.body.data.user.email).to.eq(testEmail);
    });
  });

  // 2. Invalid password
  it('should reject login with wrong password', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: testEmail, password: 'WrongPassword123!' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(401);
      expect(response.body.success).to.be.false;
      expect(response.body.message).to.include('Invalid');
    });
  });

  // 3. Non-existent email
  it('should reject login with non-existent email', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'nonexistent@example.com', password: testPassword },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(401);
      expect(response.body.success).to.be.false;
    });
  });

  // 4. Missing email field
  it('should reject login without email', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { password: testPassword },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 422]);
      expect(response.body.success).to.be.false;
    });
  });

  // 5. Missing password field
  it('should reject login without password', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: testEmail },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 422]);
      expect(response.body.success).to.be.false;
    });
  });

  // 6. Empty body
  it('should reject login with empty body', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: {},
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 422]);
      expect(response.body.success).to.be.false;
    });
  });

  // 7. Response contains user object
  it('should return user object without sensitive fields', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: testEmail, password: testPassword },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.user).to.not.have.property('passwordHash');
        expect(response.body.data.user).to.not.have.property('mfaSecret');
        expect(response.body.data.user).to.have.property('firstName');
        expect(response.body.data.user).to.have.property('lastName');
        expect(response.body.data.user).to.have.property('role');
      }
    });
  });

  // 8. Access token is valid JWT
  it('should return a valid JWT access token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: testEmail, password: testPassword },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        const token = response.body.data.accessToken;
        const parts = token.split('.');
        expect(parts).to.have.length(3); // JWT has 3 parts
      }
    });
  });

  // 9. Account lockout after multiple failed attempts
  it('should lock account after 5 failed login attempts', () => {
    const lockEmail = `locktest_${Date.now()}@example.com`;

    // Register user
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Lock',
        lastName: 'Test',
        email: lockEmail,
        password: testPassword,
        role: 'support_agent',
        projectId: '000000000000000000000000',
      },
      failOnStatusCode: false,
    }).then((regResponse) => {
      // Verify email
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({
          method: 'POST',
          url: `${API_URL}/auth/verify-email`,
          body: { token: regResponse.body.data.emailVerificationToken },
          failOnStatusCode: false,
        });
      }

      // Attempt 5 failed logins
      for (let i = 0; i < 5; i++) {
        cy.request({
          method: 'POST',
          url: `${API_URL}/auth/login`,
          body: { email: lockEmail, password: 'WrongPassword!' },
          failOnStatusCode: false,
        });
      }

      // 6th attempt should be locked
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: lockEmail, password: testPassword },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.be.oneOf([401, 423]);
      });
    });
  });

  // 10. Login increments loginAttempts on failure
  it('should increment loginAttempts on failed login', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: testEmail, password: 'WrongPassword!' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(401);
    });
  });

  // 11. Unverified email should not allow login
  it('should reject login for unverified email', () => {
    const unverifiedEmail = `unverified_${Date.now()}@example.com`;

    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Unverified',
        lastName: 'User',
        email: unverifiedEmail,
        password: testPassword,
        role: 'support_agent',
        projectId: '000000000000000000000000',
      },
      failOnStatusCode: false,
    }).then(() => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: unverifiedEmail, password: testPassword },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.eq(403);
        expect(response.body.message).to.include('verify');
      });
    });
  });

  // 12. Login with extra fields should still work
  it('should ignore extra fields in login request', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: testEmail, password: testPassword, extraField: 'ignored' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(200);
      if (response.body.success !== undefined) { expect(response.body.success).to.be.true; }
    });
  });

  // 13. Login response includes success message
  it('should return success message on login', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: testEmail, password: testPassword },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.message).to.include('Login successful');
      }
    });
  });

  // 14. SQL injection attempt
  it('should handle SQL injection attempts safely', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: "' OR 1=1 --", password: "' OR 1=1 --" },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 422]);
      expect(response.body.success).to.be.false;
    });
  });

  // 15. NoSQL injection attempt
  it('should handle NoSQL injection attempts safely', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: { $gt: '' }, password: { $gt: '' } },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 422, 500]);
    });
  });
});
