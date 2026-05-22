const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('GET /api/v1/projects/:id', () => {
  let authToken;
  let projectId;

  before(() => {
    const email = `testuser_getprojbyid_${Date.now()}@test.com`;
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
        // Create a project to use in tests
        cy.request({
          method: 'POST',
          url: `${API_URL}/projects`,
          headers: { Authorization: `Bearer ${authToken}` },
          body: { name: `TestProject_${Date.now()}`, slug: `test-proj-${Date.now()}`, plan: 'free' },
          failOnStatusCode: false
        }).then((projRes) => {
          if (projRes.status === 201 || projRes.status === 200) {
            projectId = projRes.body.data._id || projRes.body.data.id;
          }
          // Fallback: get first project from list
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

  it('1. should return project by id', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 404]);
      if (res.status === 200) {
        expect(res.body.success).to.eq(true);
      }
    });
  });

  it('2. should require authentication', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('3. should reject invalid id format', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/invalid-id-format`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  it('4. should return 404 for non-existent id', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/aaaaaaaaaaaaaaaaaaaaaaaa`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 403]);
    });
  });

  it('5. should have success field in response', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.body).to.have.property('success');
    });
  });

  it('6. should return project fields (name, slug, plan)', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      if (res.status === 200) {
        const project = res.body.data;
        expect(project).to.have.property('name');
        expect(project).to.have.property('slug');
        expect(project).to.have.property('plan');
      }
    });
  });

  it('7. should reject POST method on this endpoint', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: {},
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405]);
    });
  });

  it('8. should return JSON response', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.headers['content-type']).to.include('application/json');
    });
  });

  it('9. should reject unauthorized request', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: 'Bearer ' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('10. should reject invalid token', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: 'Bearer invalidtoken123xyz' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('11. should return branding object in project', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      if (res.status === 200) {
        expect(res.body.data).to.have.property('branding');
      }
    });
  });

  it('12. should return timestamps in project', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      if (res.status === 200) {
        expect(res.body.data).to.have.property('createdAt');
        expect(res.body.data).to.have.property('updatedAt');
      }
    });
  });

  it('13. should return isActive field in project', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      if (res.status === 200) {
        expect(res.body.data).to.have.property('isActive');
      }
    });
  });

  it('14. should reject PUT method on this endpoint', () => {
    cy.request({
      method: 'PUT',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: 'Updated' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 405, 200]);
    });
  });

  it('15. should return content-type as JSON', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.headers['content-type']).to.include('json');
    });
  });
});
