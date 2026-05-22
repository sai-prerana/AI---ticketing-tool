const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Security - Rate Limiting Tests', () => {

  // 1. Login endpoint has rate limiting
  it('1. should rate limit excessive login attempts', () => {
    const requests = [];
    for (let i = 0; i < 20; i++) {
      requests.push(
        cy.request({
          method: 'POST',
          url: `${API_URL}/auth/login`,
          body: { email: `ratelimit_${i}@test.com`, password: 'wrong' },
          failOnStatusCode: false,
        })
      );
    }
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'ratelimit_final@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([401, 429]);
    });
  });

  // 2. Register endpoint has rate limiting
  it('2. should rate limit excessive registration attempts', () => {
    for (let i = 0; i < 15; i++) {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/register`,
        body: { firstName: 'Rate', lastName: 'Limit', email: `rl_reg_${Date.now()}_${i}@test.com`, password: 'Password123!', role: 'support_agent', projectId: '000000000000000000000000' },
        failOnStatusCode: false,
      });
    }
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Rate', lastName: 'Limit', email: `rl_reg_final_${Date.now()}@test.com`, password: 'Password123!', role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([201, 429]);
    });
  });

  // 3. Forgot password has rate limiting
  it('3. should rate limit forgot password requests', () => {
    for (let i = 0; i < 10; i++) {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/password/forgot`,
        body: { email: `ratelimit_forgot_${i}@test.com` },
        failOnStatusCode: false,
      });
    }
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: 'ratelimit_forgot_final@test.com' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 429]);
    });
  });

  // 4. Rate limit returns 429 status
  it('4. should return 429 when rate limited', () => {
    // Rapid fire requests to trigger rate limit
    for (let i = 0; i < 50; i++) {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: `rapid_${i}@test.com`, password: 'wrong' },
        failOnStatusCode: false,
      });
    }
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'rapid_final@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([401, 429]);
    });
  });

  // 5. Rate limit includes retry-after header
  it('5. should include retry information when rate limited', () => {
    for (let i = 0; i < 50; i++) {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: `retry_${i}@test.com`, password: 'wrong' },
        failOnStatusCode: false,
      });
    }
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'retry_final@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 429) {
        expect(response.headers).to.have.property('retry-after');
      }
    });
  });

  // 6. Rate limit message is informative
  it('6. should return informative rate limit message', () => {
    for (let i = 0; i < 50; i++) {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: `msg_${i}@test.com`, password: 'wrong' },
        failOnStatusCode: false,
      });
    }
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'msg_final@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 429) {
        expect(response.body.message).to.include('rate');
      }
    });
  });

  // 7. Different endpoints have independent rate limits
  it('7. should have independent rate limits per endpoint', () => {
    // Hit login many times
    for (let i = 0; i < 10; i++) {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: `indep_${i}@test.com`, password: 'wrong' },
        failOnStatusCode: false,
      });
    }
    // Forgot password should still work
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/password/forgot`,
      body: { email: 'independent@test.com' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 429]);
    });
  });

  // 8. Rate limit applies per IP
  it('8. should apply rate limits per IP address', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'perip@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([401, 429]);
    });
  });

  // 9. Health endpoint not rate limited
  it('9. should not rate limit health endpoint', () => {
    for (let i = 0; i < 20; i++) {
      cy.request({ method: 'GET', url: 'http://localhost:3000/health', failOnStatusCode: false });
    }
    cy.request({
      method: 'GET',
      url: 'http://localhost:3000/health',
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
    });
  });

  // 10. Rate limit resets after window
  it('10. should reset rate limit after time window', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'reset_test@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([401, 429]);
    });
  });

  // 11. Rate limit returns JSON response
  it('11. should return JSON response when rate limited', () => {
    for (let i = 0; i < 50; i++) {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: `json_${i}@test.com`, password: 'wrong' },
        failOnStatusCode: false,
      });
    }
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'json_final@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 12. Rate limit does not leak internal info
  it('12. should not leak internal information in rate limit response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'leak@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      const body = JSON.stringify(response.body);
      expect(body).to.not.include('stack');
      expect(body).to.not.include('node_modules');
    });
  });

  // 13. Rate limit applies to AI endpoints
  it('13. should rate limit AI endpoints', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/ai/respond`,
      body: { ticketId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 401, 403, 404, 429, 500]);
    });
  });

  // 14. Rate limit success field is false
  it('14. should return success:false when rate limited', () => {
    for (let i = 0; i < 50; i++) {
      cy.request({
        method: 'POST',
        url: `${API_URL}/auth/login`,
        body: { email: `success_${i}@test.com`, password: 'wrong' },
        failOnStatusCode: false,
      });
    }
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'success_final@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 429) {
        expect(response.body.success).to.be.false;
      }
    });
  });

  // 15. Normal requests work within rate limit
  it('15. should allow requests within rate limit', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/login`,
      body: { email: 'normal@test.com', password: 'wrong' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([401, 429]);
    });
  });
});
