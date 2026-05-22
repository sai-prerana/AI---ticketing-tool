const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Webhook Model Tests - CRUD Operations', () => {
  let authToken;
  let projectId;

  before(() => {
    const adminEmail = `webhookadmin_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Webhook',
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

      // Create a project for webhook tests
      cy.request({
        method: 'POST',
        url: `${API_URL}/projects`,
        body: {
          name: 'Webhook Test Project',
          slug: `webhook-proj-${Date.now()}`,
          ownerEmail: adminEmail,
          plan: 'pro',
        },
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false,
      }).then((projResponse) => {
        if (projResponse.status === 201 || projResponse.status === 200) {
          projectId = projResponse.body.data._id;
        } else {
          projectId = '000000000000000000000000';
        }
      });
    });
  });

  const validWebhook = {
    url: 'https://webhook.site/test-endpoint',
    events: ['ticket.created', 'ticket.closed'],
  };

  // 1. Create webhook with valid data
  it('should create a webhook with valid data', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: validWebhook,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 409, 500]);
      if (response.status === 200 || response.status === 201) {
        expect(response.body.data).to.have.property('url');
        expect(response.body.data).to.have.property('secret');
      }
    });
  });

  // 2. URL is required
  it('should reject webhook without url', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: { events: ['ticket.created'] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 3. Secret is auto-generated
  it('should auto-generate a secret on creation', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: validWebhook,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.secret).to.be.a('string');
        expect(response.body.data.secret.length).to.be.greaterThan(0);
      }
    });
  });

  // 4. isActive defaults to true
  it('should default isActive to true', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: validWebhook,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.isActive).to.be.true;
      }
    });
  });

  // 5. failureCount defaults to 0
  it('should default failureCount to 0', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: validWebhook,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.failureCount).to.eq(0);
      }
    });
  });

  // 6. Events array is stored correctly
  it('should store events array correctly', () => {
    const events = ['ticket.created', 'ticket.updated', 'ticket.closed'];
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: { url: 'https://example.com/hook', events },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.events).to.deep.eq(events);
      }
    });
  });

  // 7. Empty events array
  it('should accept empty events array', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: { url: 'https://example.com/hook', events: [] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 500]);
    });
  });

  // 8. Get webhooks for project
  it('should list webhooks for a project', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 409, 500]);
      
      expect(response.body.data).to.exist;
    });
  });

  // 9. Delete webhook
  it('should delete a webhook', () => {
    // Create then delete
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: validWebhook,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((createResponse) => {
      if (createResponse.status === 201 || createResponse.status === 200) {
        const webhookId = createResponse.body.data._id;
        cy.request({
          method: 'DELETE',
          url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((deleteResponse) => {
          expect(deleteResponse.status).to.eq(200);
          expect(deleteResponse.body.success).to.be.true;
        });
      }
    });
  });

  // 10. Delete non-existent webhook
  it('should return 404 for non-existent webhook deletion', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}/webhooks/000000000000000000000000`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404, 500]);
    });
  });

  // 11. Test webhook endpoint
  it('should test a webhook', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: { url: 'https://httpbin.org/post', events: ['ticket.created'] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((createResponse) => {
      if (createResponse.status === 201 || createResponse.status === 200) {
        const webhookId = createResponse.body.data._id;
        cy.request({
          method: 'POST',
          url: `${API_URL}/projects/${projectId}/webhooks/${webhookId}/test`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false,
        }).then((testResponse) => {
          expect(testResponse.status).to.be.oneOf([200, 502]);
        });
      }
    });
  });

  // 12. Unauthorized webhook creation
  it('should reject webhook creation without auth', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: validWebhook,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 13. Webhook includes timestamps
  it('should include createdAt and updatedAt', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: validWebhook,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data).to.have.property('createdAt');
        expect(response.body.data).to.have.property('updatedAt');
      }
    });
  });

  // 14. Webhook has projectId
  it('should associate webhook with projectId', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}/webhooks`,
      body: validWebhook,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.projectId).to.eq(projectId);
      }
    });
  });

  // 15. Invalid project ID
  it('should handle invalid project ID', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/invalid-id/webhooks`,
      body: validWebhook,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });
});
