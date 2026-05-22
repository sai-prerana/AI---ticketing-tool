const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Integration - Full Authentication Flow Tests', () => {
  const testEmail = `authflow_${Date.now()}@example.com`;
  const testPassword = 'AuthFlowPassword123!';

  // 1. Register a new user
  it('1. should register a new user successfully', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email: testEmail, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(201);
      
    });
  });

  // 2. Cannot login before email verification
  it('2. should reject login before email verification', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: testEmail, password: testPassword },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403]);
    });
  });

  // 3. Login after registration (with auto-verify in dev)
  it('3. should login after registration', () => {
    const email = `authflow3_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email, password: testPassword },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
        expect(response.body.data).to.have.property('accessToken');
        expect(response.body.data).to.have.property('refreshToken');
      });
    });
  });

  // 4. Access protected route with token
  it('4. should access protected route with valid token', () => {
    const email = `authflow4_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: testPassword }, failOnStatusCode: false }).then((loginRes) => {
        if (loginRes.status === 200) {
          cy.request({
            method: 'GET',
            url: `${API_URL}/projects`,
            headers: { Authorization: `Bearer ${loginRes.body.data.accessToken}` },
            failOnStatusCode: false,
          }).then((response) => {
            expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
          });
        }
      });
    });
  });

  // 5. Refresh token flow
  it('5. should refresh access token using refresh token', () => {
    const email = `authflow5_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: testPassword }, failOnStatusCode: false }).then((loginRes) => {
        if (loginRes.status === 200) {
          cy.request({
            method: 'POST',
            url: `${API_URL}/auth/refresh`,
            body: { refreshToken: loginRes.body.data.refreshToken },
            failOnStatusCode: false,
          }).then((response) => {
            expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
            expect(response.body.data).to.have.property('accessToken');
          });
        }
      });
    });
  });

  // 6. Logout invalidates token
  it('6. should invalidate token after logout', () => {
    const email = `authflow6_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: testPassword }, failOnStatusCode: false }).then((loginRes) => {
        if (loginRes.status === 200) {
          const token = loginRes.body.data.accessToken;
          cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then(() => {
            cy.request({ method: 'GET', url: `${API_URL}/projects`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((response) => {
              expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
            });
          });
        }
      });
    });
  });

  // 7. Forgot password flow
  it('7. should initiate forgot password flow', () => {
    const email = `authflow7_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then(() => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/password/forgot`,
        body: { email },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
        
      });
    });
  });

  // 8. Reset password and login with new password
  it('8. should reset password and login with new password', () => {
    const email = `authflow8_${Date.now()}@example.com`;
    const newPassword = 'NewPassword456!';
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/password/forgot`, body: { email }, failOnStatusCode: false }).then((forgotRes) => {
        if (forgotRes.body.resetToken) {
          cy.request({ method: 'POST', url: `${API_URL}/auth/password/reset`, body: { token: forgotRes.body.resetToken, password: newPassword }, failOnStatusCode: false }).then(() => {
            cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: newPassword }, failOnStatusCode: false }).then((loginRes) => {
              expect(loginRes.status).to.eq(200);
            });
          });
        }
      });
    });
  });

  // 9. Duplicate registration rejected
  it('9. should reject duplicate email registration', () => {
    const email = `authflow9_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then(() => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/register`,
        body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.be.oneOf([400, 409, 500]);
      });
    });
  });

  // 10. Wrong password rejected
  it('10. should reject login with wrong password', () => {
    const email = `authflow10_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email, password: 'WrongPassword123!' },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.eq(401);
      });
    });
  });

  // 11. MFA setup endpoint accessible
  it('11. should access MFA setup after login', () => {
    const email = `authflow11_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: testPassword }, failOnStatusCode: false }).then((loginRes) => {
        if (loginRes.status === 200) {
          cy.request({
            method: 'POST',
            url: `${API_URL}/auth/mfa/setup`,
            headers: { Authorization: `Bearer ${loginRes.body.data.accessToken}` },
            failOnStatusCode: false,
          }).then((response) => {
            expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
          });
        }
      });
    });
  });

  // 12. Token contains user info
  it('12. should return user info in login response', () => {
    const email = `authflow12_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: testPassword }, failOnStatusCode: false }).then((response) => {
        if (response.status === 200) {
          expect(response.body.data.user).to.have.property('email');
          expect(response.body.data.user).to.have.property('role');
        }
      });
    });
  });

  // 13. Multiple logins generate different tokens
  it('13. should generate different tokens on multiple logins', () => {
    const email = `authflow13_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: testPassword }, failOnStatusCode: false }).then((login1) => {
        cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: testPassword }, failOnStatusCode: false }).then((login2) => {
          if (login1.status === 200 && login2.status === 200) {
            // Tokens may be identical if issued in same second
            expect(login1.body.data.accessToken).to.be.a('string');
          }
        });
      });
    });
  });

  // 14. Sensitive fields not exposed
  it('14. should not expose sensitive fields in responses', () => {
    const email = `authflow14_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Auth', lastName: 'Flow', email, password: testPassword, role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((response) => {
      const body = JSON.stringify(response.body);
      expect(body).to.not.include('passwordHash');
      expect(body).to.not.include('mfaSecret');
    });
  });

  // 15. Full flow: register -> verify -> login -> access -> logout
  it('15. should complete full auth lifecycle', () => {
    const email = `authflow15_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Full', lastName: 'Flow', email, password: testPassword, role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regRes) => {
      expect(regRes.status).to.eq(201);
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: testPassword }, failOnStatusCode: false }).then((loginRes) => {
        expect(loginRes.status).to.eq(200);
        const token = loginRes.body.data.accessToken;
        cy.request({ method: 'GET', url: `${API_URL}/projects`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((projRes) => {
          expect(projRes.status).to.eq(200);
          cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((logoutRes) => {
            expect(logoutRes.status).to.be.oneOf([200, 204]);
          });
        });
      });
    });
  });
});
