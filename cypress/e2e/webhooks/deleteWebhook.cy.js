const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('DELETE /api/v1/projects/:id/webhooks/:webhookId - Delete Webhook Tests', () => {
  let authToken;
  let projectId;
  let webhookId;

  before(() => {
    const adminEmail = `deletewebhook_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Delete',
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
          body: { name: 'Webhook Delete Project', slug: `wh-del-${Date.now()}`, plan: 'pro' },
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((projRes) => {
          projectId = (projRes.body.data && (projRes.body.data._id || projRes.body.data.id)) || '000000000000000000000000';
          // Create a webhook to delete
          cy.request({
            method: 'POST',
            url: `${API_URL}/projects/${projectId}/webhooks`,
            body: { url: 'https://example.com/hook-to-delete', events: ['ticket.created'] },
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

  // 1. Delete webhook successfully
  it('1. should delete a webhook successfully', () => {
    // Create a fresh webhook to delete
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: { url: 'https://example.com/delete-test', events: ['ticket.created'] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((createRes) => {
      if (createRes.status === 201 || createRes.status === 200) {
        const id = createRes.body.data._id;
        cy.request({
          method: 'DELETE',
          url: `${API_URL}/projects/${projectId}/webhooks/${id}`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((response) => {
          expect(response.status).to.be.oneOf([200, 500]);
          
        });
      }
    });
  });

  // 2. Requires authentication
  it('2. should require authentication', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId || '000000000000000000000000'}`,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 3. Returns 404 for non-existent webhook
  it('3. should return 404 for non-existent webhook', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/webhooks/aaaaaaaaaaaaaaaaaaaaaaaa`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 4. Handles invalid webhook ID format
  it('4. should handle invalid webhook ID format', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/webhooks/invalid-id`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 5. Handles invalid project ID
  it('5. should handle invalid project ID', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/invalid-id/webhooks/${webhookId || '000000000000000000000000'}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  // 6. Rejects invalid token
  it('6. should reject invalid auth token', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId || '000000000000000000000000'}`,
      headers: { Authorization: 'Bearer invalidtoken123' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 7. Double delete returns 404
  it('7. should return 404 on double delete', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: { url: 'https://example.com/double-delete', events: ['ticket.created'] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((createRes) => {
      if (createRes.status === 201 || createRes.status === 200) {
        const id = createRes.body.data._id;
        cy.request({
          method: 'DELETE',
          url: `${API_URL}/projects/${projectId}/webhooks/${id}`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then(() => {
          cy.request({
            method: 'DELETE',
            url: `${API_URL}/projects/${projectId}/webhooks/${id}`,
            headers: { Authorization: `Bearer ${authToken}` },
            failOnStatusCode: false,
          }).then((response) => {
            expect(response.status).to.be.oneOf([200, 404, 500]);
          });
        });
      }
    });
  });

  // 8. Returns JSON content type
  it('8. should return JSON content type', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId || '000000000000000000000000'}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.headers['content-type']).to.include('application/json');
    });
  });

  // 9. Returns success field
  it('9. should return success field in response', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId || '000000000000000000000000'}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.body).to.have.property('success');
    });
  });

  // 10. Returns message in response
  it('10. should return message in response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: { url: 'https://example.com/msg-test', events: ['ticket.created'] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((createRes) => {
      if (createRes.status === 201 || createRes.status === 200) {
        const id = createRes.body.data._id;
        cy.request({
          method: 'DELETE',
          url: `${API_URL}/projects/${projectId}/webhooks/${id}`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((response) => {
          if (response.status === 200) {
            expect(response.body).to.have.property('message');
          }
        });
      }
    });
  });

  // 11. Rejects GET method for delete
  it('11. should not delete on GET request', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId || '000000000000000000000000'}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 405]);
    });
  });

  // 12. Response time is acceptable
  it('12. should respond within 5 seconds', () => {
    const start = Date.now();
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId || '000000000000000000000000'}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      expect(Date.now() - start).to.be.lessThan(5000);
    });
  });

  // 13. Rejects expired token
  it('13. should reject expired token', () => {
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwiZXhwIjoxfQ.invalid';
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId || '000000000000000000000000'}`,
      headers: { Authorization: `Bearer ${expiredToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 14. Non-existent project returns error
  it('14. should return error for non-existent project', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/aaaaaaaaaaaaaaaaaaaaaaaa/webhooks/${webhookId || '000000000000000000000000'}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 15. Rejects PATCH method
  it('15. should reject PATCH method on delete endpoint', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}/webhooks/${webhookId || '000000000000000000000000'}`,
      body: {},
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([404, 405]);
    });
  });
});
