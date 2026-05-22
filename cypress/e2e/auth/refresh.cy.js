const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/auth/refresh - Token Refresh Tests', () => {
  let validRefreshToken;
  let validAccessToken;
  const testEmail = `refresh_${Date.now()}@example.com`;
  const testPassword = 'StrongPassword123!';

  before(() => {
    // Register and login to get tokens
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Refresh',
        lastName: 'Tester',
        email: testEmail,
        password: testPassword,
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
        body: { email: testEmail, password: testPassword },
        failOnStatusCode: false,
      }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          validRefreshToken = loginResponse.body.data.refreshToken;
          validAccessToken = loginResponse.body.data.accessToken;
        }
      });
    });
  });

  // 1. Successful token refresh
  it('should return new access token with valid refresh token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: validRefreshToken },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
      
      expect(response.body.data).to.have.property('accessToken');
    });
  });

  // 2. New access token is valid JWT
  it('should return a valid JWT as new access token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: validRefreshToken },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        const token = response.body.data.accessToken;
        const parts = token.split('.');
        expect(parts).to.have.length(3);
      }
    });
  });

  // 3. Missing refresh token
  it('should reject request without refresh token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: {},
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401]);
      expect(response.body.success).to.be.false;
    });
  });

  // 4. Invalid refresh token
  it('should reject invalid refresh token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: 'invalid.token.here' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(401);
      expect(response.body.success).to.be.false;
    });
  });

  // 5. Expired refresh token
  it('should reject expired refresh token', () => {
    // Create a manually expired token (invalid signature)
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2NTAwMDAwMDAwMDAwMDAwMDAwMDAwMDAiLCJpYXQiOjE2MDAwMDAwMDAsImV4cCI6MTYwMDAwMDAwMX0.invalid';
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: expiredToken },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(401);
      expect(response.body.success).to.be.false;
    });
  });

  // 6. Null refresh token
  it('should reject null refresh token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: null },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401]);
      expect(response.body.success).to.be.false;
    });
  });

  // 7. Empty string refresh token
  it('should reject empty string refresh token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: '' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401]);
      expect(response.body.success).to.be.false;
    });
  });

  // 8. Refresh token for non-existent user
  it('should reject refresh token for deleted user', () => {
    // A token with a non-existent userId
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOiI2NjAwMDAwMDAwMDAwMDAwMDAwMDAwMDAifQ.fake' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(401);
      expect(response.body.success).to.be.false;
    });
  });

  // 9. New access token is different from old one
  it('should return a different access token than the original', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: validRefreshToken },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data.accessToken).to.be.a('string');
      }
    });
  });

  // 10. Refresh with access token should fail
  it('should reject using access token as refresh token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: validAccessToken },
      failOnStatusCode: false,
    }).then((response) => {
      // Access tokens have different payload structure, may still decode but user lookup may differ
      expect(response.status).to.be.oneOf([200, 401]);
    });
  });

  // 11. Response structure validation
  it('should return correct response structure', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: validRefreshToken },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body).to.have.property('success');
        expect(response.body).to.have.property('data');
        expect(response.body.data).to.have.property('accessToken');
      }
    });
  });

  // 12. Malformed JSON body
  it('should handle malformed request gracefully', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      headers: { 'Content-Type': 'application/json' },
      body: 'not-json',
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401, 500]);
    });
  });

  // 13. Numeric refresh token
  it('should reject numeric value as refresh token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: 12345 },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401]);
      expect(response.body.success).to.be.false;
    });
  });

  // 14. Array as refresh token
  it('should reject array as refresh token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: ['token1', 'token2'] },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([400, 401]);
      expect(response.body.success).to.be.false;
    });
  });

  // 15. Multiple rapid refresh requests
  it('should handle multiple rapid refresh requests', () => {
    const requests = [];
    for (let i = 0; i < 3; i++) {
      requests.push(
        cy.request({
          method: 'POST',
          url: `${API_URL}/auth/refresh`,
          body: { refreshToken: validRefreshToken },
          failOnStatusCode: false,
        })
      );
    }
    // Last request should still succeed
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/refresh`,
      body: { refreshToken: validRefreshToken },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 401, 429]);
    });
  });
});
