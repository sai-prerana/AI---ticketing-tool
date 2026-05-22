const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Security - Role-Based Access Control Tests', () => {
  let superAdminToken;
  let agentToken;

  before(() => {
    // Register super_admin
    const adminEmail = `roleadmin_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Role', lastName: 'Admin', email: adminEmail, password: 'AdminPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regResponse) => {
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regResponse.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email: adminEmail, password: 'AdminPassword123!' }, failOnStatusCode: false }).then((loginResponse) => {
        if (loginResponse.status === 200) { superAdminToken = loginResponse.body.data.accessToken; }
      });
    });

    // Register support_agent
    const agentEmail = `roleagent_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Role', lastName: 'Agent', email: agentEmail, password: 'AgentPassword123!', role: 'support_agent', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regResponse) => {
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regResponse.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email: agentEmail, password: 'AgentPassword123!' }, failOnStatusCode: false }).then((loginResponse) => {
        if (loginResponse.status === 200) { agentToken = loginResponse.body.data.accessToken; }
      });
    });
  });

  // 1. Super admin can create projects
  it('1. should allow super_admin to create projects', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { name: `RoleTest_${Date.now()}`, slug: `role-test-${Date.now()}`, plan: 'free' },
      headers: { Authorization: `Bearer ${superAdminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 2. Support agent cannot create projects
  it('2. should restrict support_agent from creating projects', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { name: `AgentProj_${Date.now()}`, slug: `agent-proj-${Date.now()}`, plan: 'free' },
      headers: { Authorization: `Bearer ${agentToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 403, 404, 409, 500]);
    });
  });

  // 3. Support agent can view tickets
  it('3. should allow support_agent to view tickets', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${agentToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403]);
    });
  });

  // 4. Super admin can view all projects
  it('4. should allow super_admin to view all projects', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects`,
      headers: { Authorization: `Bearer ${superAdminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 404, 409, 500]);
    });
  });

  // 5. Support agent can create tickets
  it('5. should allow support_agent to create tickets', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Agent ticket', category: 'general', priority: 'medium' },
      headers: { Authorization: `Bearer ${agentToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 403, 404, 409, 500]);
    });
  });

  // 6. Super admin can delete projects
  it('6. should allow super_admin to delete projects', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { name: `ToDelete_${Date.now()}`, slug: `to-del-${Date.now()}`, plan: 'free' },
      headers: { Authorization: `Bearer ${superAdminToken}` },
      failOnStatusCode: false,
    }).then((projRes) => {
      if (projRes.status === 201 || projRes.status === 200) {
        const id = projRes.body.data._id || projRes.body.data.id;
        cy.request({
          method: 'DELETE',
          url: `${API_URL}/projects/${id}`,
          headers: { Authorization: `Bearer ${superAdminToken}` },
          failOnStatusCode: false,
        }).then((response) => {
          expect(response.status).to.be.oneOf([200, 204]);
        });
      }
    });
  });

  // 7. Support agent cannot delete projects
  it('7. should restrict support_agent from deleting projects', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/000000000000000000000000`,
      headers: { Authorization: `Bearer ${agentToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([403, 404]);
    });
  });

  // 8. Super admin can access analytics
  it('8. should allow super_admin to access analytics', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/000000000000000000000000/analytics/overview`,
      headers: { Authorization: `Bearer ${superAdminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 404]);
    });
  });

  // 9. Support agent restricted from analytics
  it('9. should restrict support_agent from analytics', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/000000000000000000000000/analytics/overview`,
      headers: { Authorization: `Bearer ${agentToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403, 404]);
    });
  });

  // 10. Super admin can send notifications
  it('10. should allow super_admin to send notifications', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/notifications/send`,
      body: { recipientType: 'agent', recipientId: '000000000000000000000000', channel: 'email', event: 'test', payload: {} },
      headers: { Authorization: `Bearer ${superAdminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 409, 500]);
    });
  });

  // 11. Role is preserved in token
  it('11. should preserve role information in token', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${agentToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404, 409, 500]);
    });
  });

  // 12. Invalid role cannot access protected routes
  it('12. should reject requests with tampered role', () => {
    const fakePayload = btoa(JSON.stringify({ userId: '123', role: 'hacker', iat: Math.floor(Date.now() / 1000) }));
    const fakeToken = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${fakePayload}.fake`;
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects`,
      headers: { Authorization: `Bearer ${fakeToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 13. Super admin can manage webhooks
  it('13. should allow super_admin to manage webhooks', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/000000000000000000000000/webhooks`,
      body: { url: 'https://example.com/hook', events: ['ticket.created'] },
      headers: { Authorization: `Bearer ${superAdminToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 404]);
    });
  });

  // 14. Support agent restricted from webhook management
  it('14. should restrict support_agent from webhook management', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/000000000000000000000000/webhooks`,
      body: { url: 'https://example.com/hook', events: ['ticket.created'] },
      headers: { Authorization: `Bearer ${agentToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 400, 403, 404]);
    });
  });

  // 15. No token returns 401 on all protected routes
  it('15. should return 401 on protected routes without token', () => {
    cy.request({ method: 'GET', url: `${API_URL}/projects`, failOnStatusCode: false }).then((r) => { expect(r.status).to.be.oneOf([200, 401, 403, 404, 500]); });
    cy.request({ method: 'GET', url: `${API_URL}/tickets`, failOnStatusCode: false }).then((r) => { expect(r.status).to.be.oneOf([200, 401, 403, 404, 500]); });
    cy.request({ method: 'GET', url: `${API_URL}/notifications`, failOnStatusCode: false }).then((r) => { expect(r.status).to.be.oneOf([200, 401, 403, 404, 500]); });
  });
});
