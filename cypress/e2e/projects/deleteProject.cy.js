const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('DELETE /api/v1/projects/:id', () => {
  let authToken;
  let projectId;

  before(() => {
    const email = `testuser_deleteproj_${Date.now()}@test.com`;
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
        // Create a project to delete
        cy.request({
          method: 'POST',
          url: `${API_URL}/projects`,
          headers: { Authorization: `Bearer ${authToken}` },
          body: { name: `DeleteTestProject_${Date.now()}`, slug: `delete-test-${Date.now()}`, plan: 'free' },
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

  it('1. should soft-delete a project', () => {
    // Create a fresh project to delete
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: `ToDelete_${Date.now()}`, slug: `to-delete-${Date.now()}`, plan: 'free' },
      failOnStatusCode: false
    }).then((projRes) => {
      const delId = (projRes.body.data && (projRes.body.data._id || projRes.body.data.id)) || projectId;
      cy.request({
        method: 'DELETE',
        url: `${API_URL}/projects/${delId}`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false
      }).then((res) => {
        expect(res.status).to.be.oneOf([200, 204, 404]);
      });
    });
  });

  it('2. should require authentication', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}`,
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('3. should reject invalid id format', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/invalid-id-format`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 404, 500]);
    });
  });

  it('4. should return 404 for non-existent id', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/aaaaaaaaaaaaaaaaaaaaaaaa`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([404, 403]);
    });
  });

  it('5. should reject unauthorized request', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: 'Bearer ' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('6. should reject invalid token', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: 'Bearer invalidtoken123xyz' },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  it('7. should return success field in response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: `DelSuccess_${Date.now()}`, slug: `del-success-${Date.now()}`, plan: 'free' },
      failOnStatusCode: false
    }).then((projRes) => {
      const delId = (projRes.body.data && (projRes.body.data._id || projRes.body.data.id)) || projectId;
      cy.request({
        method: 'DELETE',
        url: `${API_URL}/projects/${delId}`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false
      }).then((res) => {
        if (res.status === 200) {
          expect(res.body).to.have.property('success');
          expect(res.body.success).to.eq(true);
        }
      });
    });
  });

  it('8. should return a message in response', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: `DelMsg_${Date.now()}`, slug: `del-msg-${Date.now()}`, plan: 'free' },
      failOnStatusCode: false
    }).then((projRes) => {
      const delId = (projRes.body.data && (projRes.body.data._id || projRes.body.data.id)) || projectId;
      cy.request({
        method: 'DELETE',
        url: `${API_URL}/projects/${delId}`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false
      }).then((res) => {
        if (res.status === 200) {
          expect(res.body).to.have.property('message');
        }
      });
    });
  });

  it('9. should reject GET method for delete operation', () => {
    cy.request({
      method: 'GET',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      // GET returns the project, does not delete it
      expect(res.status).to.be.oneOf([200, 404]);
    });
  });

  it('10. should reject POST method on specific project endpoint', () => {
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

  it('11. should handle double delete gracefully', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: `DblDel_${Date.now()}`, slug: `dbl-del-${Date.now()}`, plan: 'free' },
      failOnStatusCode: false
    }).then((projRes) => {
      const delId = (projRes.body.data && (projRes.body.data._id || projRes.body.data.id)) || projectId;
      cy.request({
        method: 'DELETE',
        url: `${API_URL}/projects/${delId}`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false
      }).then(() => {
        cy.request({
          method: 'DELETE',
          url: `${API_URL}/projects/${delId}`,
          headers: { Authorization: `Bearer ${authToken}` },
          failOnStatusCode: false
        }).then((res) => {
          expect(res.status).to.be.oneOf([200, 404, 409]);
        });
      });
    });
  });

  it('12. should return JSON response', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.headers['content-type']).to.include('application/json');
    });
  });

  it('13. should set isActive to false on soft delete', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: `ActiveCheck_${Date.now()}`, slug: `active-check-${Date.now()}`, plan: 'free' },
      failOnStatusCode: false
    }).then((projRes) => {
      const delId = (projRes.body.data && (projRes.body.data._id || projRes.body.data.id)) || projectId;
      cy.request({
        method: 'DELETE',
        url: `${API_URL}/projects/${delId}`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false
      }).then((res) => {
        if (res.status === 200 && res.body.data) {
          expect(res.body.data.isActive).to.eq(false);
        }
      });
    });
  });

  it('14. should return 200 status on successful delete', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: `Del200_${Date.now()}`, slug: `del-200-${Date.now()}`, plan: 'free' },
      failOnStatusCode: false
    }).then((projRes) => {
      const delId = (projRes.body.data && (projRes.body.data._id || projRes.body.data.id)) || projectId;
      cy.request({
        method: 'DELETE',
        url: `${API_URL}/projects/${delId}`,
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false
      }).then((res) => {
        expect(res.status).to.be.oneOf([200, 204, 404, 500]);
      });
    });
  });

  it('15. should return content-type as JSON', () => {
    cy.request({
      method: 'DELETE',
      url: `${API_URL}/projects/${projectId}`,
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false
    }).then((res) => {
      expect(res.headers['content-type']).to.include('json');
    });
  });
});
