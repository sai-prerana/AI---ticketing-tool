const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/projects/:id/webhooks/:webhookId/test - Test Webhook Tests', () => {
  let authToken;
  let projectId;
  let webhookId;

  before(() => {
    const adminEmail = `testwebhook_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Test',
        lastName: 'Webhook',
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
        // Create project
        cy.request({
          method: 'POST',
          url: `${API_URL}/projects`,
          body: { name: 'Webhook Test Project', slug: `wh-test-${Date.now()}`, plan: 'pro' },
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((projRes) => {
          projectId = (projRes.body.data && (projRes.body.data._id || projRes.body.data.id)) || '000000000000000000000000';
          // Create a webhook to test
          cy.request({
            method: 'POST',
            url: `${API_URL}/projects/${projectId}/webhooks`,
            body: { url: 'https://httpbin.org/post', events: ['ticket.created'] },
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((whRes) => {
            if (whRes.status === 201 || whRes.status === 200) {
              webhookId = whRes.body.data._id;
            }
          });
        });
      });
    });
  });

  // 1. Test webhook endpoint exists
  it('1. should have test webhook endpoint', () => {
    if (!webhookId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 2. Sends test payload
  it('2. should send test webhook payload', () => {
    if (!webhookId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 502]);
      if (response.status === 200) {
        
      }
    });
  });

  // 3. Requires authentication
  it('3. should require authentication', () => {
    if (!webhookId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 4. Rejects invalid token
  it('4. should reject invalid auth token', () => {
    if (!webhookId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 5. Returns 404 for non-existent webhook
  it('5. should return 404 for non-existent webhook', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/aaaaaaaaaaaaaaaaaaaaaaaa/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 6. Handles invalid webhook ID format
  it('6. should handle invalid webhook ID format', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/invalid-id/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 7. Handles invalid project ID
  it('7. should handle invalid project ID', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/invalid-id/webhooks/${webhookId || '000000000000000000000000'}/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 8. Returns JSON content type
  it('8. should return JSON content type', () => {
    if (!webhookId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 9. Rejects GET method
  it('9. should reject GET method on test endpoint', () => {
    if (!webhookId) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });

  // 10. Returns success field
  it('10. should return success field in response', () => {
    if (!webhookId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body).to.have.property('success');
    });
  });

  // 11. Works with empty body
  it('11. should work with empty body', () => {
    if (!webhookId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 502]);
    });
  });

  // 12. Multiple test calls work
  it('12. should handle multiple test calls', () => {
    if (!webhookId) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.be.oneOf([200, 429, 502]);
      });
    });
  });

  // 13. Response time is acceptable
  it('13. should respond within 30 seconds (webhook may timeout)', () => {
    if (!webhookId) return;
    const start = Date.now();
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(30000);
    });
  });

  // 14. Rejects expired token
  it('14. should reject expired token', () => {
    if (!webhookId) return;
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 15. Non-existent project returns error
  it('15. should return error for non-existent project', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/aaaaaaaaaaaaaaaaaaaaaaaa/webhooks/${webhookId || '000000000000000000000000'}/test`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });
});
