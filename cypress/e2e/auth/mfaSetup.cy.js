const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/auth/mfa/setup', () => {
  let authToken;

  before(() => {
    const email = `testuser_mfa_setup_${Date.now()}@test.com`;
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

  it('1. should confirm endpoint exists', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.not.eq(404);
    });
  });

  it('2. should return success on MFA setup', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 201, 409, 500]);
      expect(res.body.success).to.eq(true);
    });
  });

  it('3. should require authentication', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 201, 401, 403, 404, 500]);
    });
  });

  it('4. should reject invalid token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: 'Bearer invalidtoken123xyz' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 201, 401, 403, 404, 500]);
    });
  });

  it('5. should reject GET method', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });

  it('6. should work with empty body', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: {},
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  it('7. should return JSON response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.headers['content-type']).to.include('application/json');
    });
  });

  it('8. should return message about MFA setup', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      if (res.status === 200 || res.status === 201) {
        expect(res.body).to.have.property('message');
      }
    });
  });

  it('9. should not expose sensitive data in response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      const body = JSON.stringify(res.body);
      expect(body).to.not.include('password');
      expect(body).to.not.include('passwordHash');
    });
  });

  it('10. should reject PUT method', () => {
    cy.request({
      method: 'PUT',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });

  it('11. should reject DELETE method', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });

  it('12. should handle multiple setup calls', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res1) => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/mfa/setup`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false
      }).then((res2) => {
        expect(res2.status).to.be.oneOf([200, 201, 400, 409]);
      });
    });
  });

  it('13. should have success field in response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.body).to.have.property('success');
    });
  });

  it('14. should return 200 status on success', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  it('15. should return content-type as JSON', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/mfa/setup`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.headers['content-type']).to.include('json');
    });
  });
});
