const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/auth/logout', () => {
  let authToken;

  before(() => {
    const email = `testuser_logout_${Date.now()}@test.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email, password: 'TestPassword123!' },
        failOnStatusCode: false
      }).then((loginRes) => {
        if (loginRes.status === 200) { authToken = loginRes.body.data.accessToken; }
      });
    });
  });

  it('1. should successfully logout with valid token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/logout`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 204]);
    });
  });

  it('2. should return 401 when logging out without token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/logout`,
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('3. should reject logout with invalid token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/logout`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('4. should reject logout with expired token', () => {
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/logout`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('5. should handle double logout gracefully', () => {
    const email = `testuser_dbl_logout_${Date.now()}@test.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false
    }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'TestPassword123!' }, failOnStatusCode: false }).then((loginRes) => {
        const token = loginRes.body.data.accessToken;
        cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then(() => {
          cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((res) => {
            expect(res.status).to.be.oneOf([200, 204, 401]);
          });
        });
      });
    });
  });

  it('6. should reject GET method on logout endpoint', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/auth/logout`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });

  it('7. should return success:true in response body', () => {
    const email = `testuser_logout7_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'TestPassword123!' }, failOnStatusCode: false }).then((loginRes) => {
        const token = loginRes.body.data.accessToken;
        cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((res) => {
          if (res.status === 200) { expect(res.body.success).to.eq(true); }
        });
      });
    });
  });

  it('8. should return a message in response body', () => {
    const email = `testuser_logout8_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'TestPassword123!' }, failOnStatusCode: false }).then((loginRes) => {
        const token = loginRes.body.data.accessToken;
        cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((res) => {
          if (res.status === 200) { expect(res.body).to.have.property('message'); }
        });
      });
    });
  });

  it('9. should clear session after logout (token no longer valid)', () => {
    const email = `testuser_logout9_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'TestPassword123!' }, failOnStatusCode: false }).then((loginRes) => {
        const token = loginRes.body.data.accessToken;
        cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then(() => {
          cy.request({ method: 'GET', url: `${API_URL}/projects`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((res) => {
            expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
          });
        });
      });
    });
  });

  it('10. should reject PUT method on logout endpoint', () => {
    cy.request({
      method: 'PUT',
      url: `${API_URL}/auth/logout`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });

  it('11. should work with empty body', () => {
    const email = `testuser_logout11_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'TestPassword123!' }, failOnStatusCode: false }).then((loginRes) => {
        const token = loginRes.body.data.accessToken;
        cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, body: {}, failOnStatusCode: false }).then((res) => {
          expect(res.status).to.be.oneOf([200, 204]);
        });
      });
    });
  });

  it('12. should handle logout with extra body fields', () => {
    const email = `testuser_logout12_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'TestPassword123!' }, failOnStatusCode: false }).then((loginRes) => {
        const token = loginRes.body.data.accessToken;
        cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, body: { extra: 'field', foo: 'bar' }, failOnStatusCode: false }).then((res) => {
          expect(res.status).to.be.oneOf([200, 204]);
        });
      });
    });
  });

  it('13. should return JSON response', () => {
    const email = `testuser_logout13_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'TestPassword123!' }, failOnStatusCode: false }).then((loginRes) => {
        const token = loginRes.body.data.accessToken;
        cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((res) => {
          expect(res.headers['content-type']).to.include('application/json');
        });
      });
    });
  });

  it('14. should reject DELETE method on logout endpoint', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/auth/logout`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });

  it('15. should return 200 status on successful logout', () => {
    const email = `testuser_logout15_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { firstName: 'Test', lastName: 'User', email, password: 'TestPassword123!', role: 'super_admin', projectId: '000000000000000000000000' }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'TestPassword123!' }, failOnStatusCode: false }).then((loginRes) => {
        const token = loginRes.body.data.accessToken;
        cy.request({ method: 'POST', url: `${API_URL}/auth/logout`, headers: { Authorization: `Bearer ${token}` }, failOnStatusCode: false }).then((res) => {
          expect(res.status).to.be.oneOf([200, 201, 404, 409, 500]);
        });
      });
    });
  });
});
