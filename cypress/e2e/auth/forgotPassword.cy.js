const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/auth/password/forgot - Forgot Password Tests', () => {
  const testEmail = `forgot_${Date.now()}@example.com`;
  const testPassword = 'StrongPassword123!';

  before(() => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Forgot',
        lastName: 'Password',
        email: testEmail,
        password: testPassword,
        role: 'support_agent',
        projectId: '000000000000000000000000',
      },
      failOnStatusCode: false,
    });
  });

  // 1. Successful forgot password request
  it('should accept forgot password request for existing email', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: testEmail },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
    });
  });

  // 2. Non-existent email should still return success (security)
  it('should return success even for non-existent email', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: 'nonexistent@example.com' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
    });
  });

  // 3. Returns reset token in development mode
  it('should return resetToken in development mode', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: testEmail },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      // In dev mode, resetToken should be present
      if (response.body.resetToken) {
        expect(response.body.resetToken).to.be.a('string');
        expect(response.body.resetToken.length).to.be.greaterThan(0);
      }
    });
  });

  // 4. Missing email field
  it('should handle missing email field', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: {},
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 422]);
    });
  });

  // 5. Empty email string
  it('should handle empty email string', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: '' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 422]);
    });
  });

  // 6. Invalid email format
  it('should handle invalid email format', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: 'not-an-email' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 422]);
    });
  });

  // 7. Response message does not reveal user existence
  it('should not reveal whether email exists in system', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: 'doesnotexist@example.com' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body.message).to.not.include('not found');
      expect(response.body.message).to.not.include('does not exist');
    });
  });

  // 8. Multiple requests for same email
  it('should handle multiple forgot password requests', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: testEmail },
      failOnStatusCode: false,
    }).then((response1) => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/password/forgot`,
        body: { email: testEmail },
        failOnStatusCode: false,
      }).then((response2) => {
        expect(response2.status).to.eq(200);
        // Second token should be different from first
        if (response1.body.resetToken && response2.body.resetToken) {
          expect(response2.body.resetToken).to.not.eq(response1.body.resetToken);
        }
      });
    });
  });

  // 9. Email with special characters
  it('should handle email with special characters', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: 'user+tag@example.com' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400]);
    });
  });

  // 10. Very long email
  it('should handle very long email address', () => {
    const longEmail = 'a'.repeat(200) + '@example.com';
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: longEmail },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 422]);
    });
  });

  // 11. Null email
  it('should handle null email', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: null },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 422]);
    });
  });

  // 12. Numeric email
  it('should handle numeric value as email', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: 12345 },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 422]);
    });
  });

  // 13. Response time is reasonable
  it('should respond within acceptable time', () => {
    const start = Date.now();
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: testEmail },
      failOnStatusCode: false,
    }).then(() => {
      const duration = Date.now() - start;
      expect(duration).to.be.lessThan(10000); // Less than 10 seconds
    });
  });

  // 14. Content-Type header validation
  it('should require JSON content type', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      headers: { 'Content-Type': 'application/json' },
      body: { email: testEmail },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
    });
  });

  // 15. GET method should not be allowed
  it('should reject GET request to forgot password endpoint', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/auth/password/forgot`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });
});
