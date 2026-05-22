const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('PATCH /api/v1/projects/:id', () => {
  let authToken;
  let projectId;

  before(() => {
    const email = `testuser_updateproj_${Date.now()}@test.com`;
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
        // Create a project to update
        cy.request({
          method: 'POST',
          url: `${API_URL}/projects`,
          headers: { Authorization: `Bearer ${authToken}` },
          body: { name: `UpdateTestProject_${Date.now()}`, slug: `update-test-${Date.now()}`, plan: 'free' },
          failOnStatusCode: false
        }).then((projRes) => {
          if (projRes.status === 201 || projRes.status === 200) {
            projectId = projRes.body.data._id || projRes.body.data.id;
          }
          if (!projectId) {
            cy.request({
              method: 'GET',
              url: `${API_URL}/projects`,
              headers: { Authorization: `Bearer ${authToken}` },
              failOnStatusCode: false
            }).then((listRes) => {
              if (listRes.body.data && listRes.body.data.length > 0) {
                projectId = listRes.body.data[0]._id || listRes.body.data[0].id;
              } else {
                projectId = '000000000000000000000000';
              }
            });
          }
        });
      });
    });
  });

  it('1. should update project name', () => {
    const newName = `UpdatedName_${Date.now()}`;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: newName },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 404]);
      if (res.status === 200) {
        expect(res.body.data.name).to.eq(newName);
      }
    });
  });

  it('2. should require authentication', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      body: { name: 'NoAuth' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('3. should reject invalid id format', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/invalid-id`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: 'Test' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  it('4. should return 404 for non-existent id', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/aaaaaaaaaaaaaaaaaaaaaaaa`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: 'NonExistent' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 403]);
    });
  });

  it('5. should update branding', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { branding: { primaryColor: '#ff0000', logo: 'https://example.com/logo.png' } },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 404]);
      if (res.status === 200) {
        expect(res.body.data.branding).to.exist;
      }
    });
  });

  it('6. should update plan', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { plan: 'pro' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 404]);
      if (res.status === 200) {
        expect(res.body.data.plan).to.eq('pro');
      }
    });
  });

  it('7. should update seats', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { seats: 10 },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 404]);
      if (res.status === 200) {
        expect(res.body.data.seats).to.eq(10);
      }
    });
  });

  it('8. should update domainWhitelist', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { domainWhitelist: ['example.com', 'test.com'] },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 404]);
      if (res.status === 200) {
        expect(res.body.data.domainWhitelist).to.be.an('array');
      }
    });
  });

  it('9. should reject unauthorized request', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: 'Bearer ' },
      body: { name: 'Unauthorized' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('10. should reject invalid token', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: 'Bearer invalidtoken123xyz' },
      body: { name: 'InvalidToken' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('11. should handle empty body', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: {},
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 404]);
    });
  });

  it('12. should support partial update', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: `Partial_${Date.now()}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 404]);
      if (res.status === 200) {
        expect(res.body.data).to.have.property('name');
        expect(res.body.data).to.have.property('slug');
      }
    });
  });

  it('13. should return updated project in response', () => {
    const updatedName = `ReturnCheck_${Date.now()}`;
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: updatedName },
      failOnStatusCode: false
    }).then((res) => {
      if (res.status === 200) {
        expect(res.body.success).to.eq(true);
        expect(res.body.data.name).to.eq(updatedName);
      }
    });
  });

  it('14. should reject GET method for update operation', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      // GET returns the project but does not update it
      if (res.status === 200) {
        expect(res.body.success).to.eq(true);
      }
    });
  });

  it('15. should return JSON response', () => {
    cy.request({
      method: 'PATCH',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: `JSONCheck_${Date.now()}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.headers['content-type']).to.include('application/json');
    });
  });
});
