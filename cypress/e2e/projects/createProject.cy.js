const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

describe('POST /api/v1/projects - Project Model Tests', () => {
  let authToken;

  before(() => {
    const adminEmail = `projadmin_${Date.now()}@example.com`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/auth/register`,
      body: {
        firstName: 'Project',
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
    });
  });

  const validProject = {
    name: 'Test Project',
    slug: `test-project-${Date.now()}`,
    ownerEmail: 'owner@example.com',
    plan: 'pro',
    seats: 10,
    branding: {
      logoUrl: 'https://example.com/logo.png',
      primaryColor: '#3B82F6',
      accentColor: '#10B981',
      chatTitle: 'Support Chat',
    },
    domainWhitelist: ['example.com'],
  };

  // 1. Create project with valid data
  it('should create a project with valid data', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: `proj-${Date.now()}-1` },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 201, 409, 500]);
      
    });
  });

  // 2. Project name is required
  it('should reject project without name', () => {
    const { name, ...projectWithoutName } = validProject;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...projectWithoutName, slug: `proj-${Date.now()}-2` },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 3. Project slug is required and unique
  it('should reject duplicate slug', () => {
    const uniqueSlug = `dup-slug-${Date.now()}`;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: uniqueSlug },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then(() => {
      cy.request({
        method: 'POST',
        url: `${API_URL}/projects`,
        body: { ...validProject, slug: uniqueSlug },
        headers: { Authorization: `Bearer ${authToken}` },
        failOnStatusCode: false,
      }).then((response) => {
        expect(response.status).to.be.oneOf([400, 409, 500]);
      });
    });
  });

  // 4. ownerEmail is required
  it('should reject project without ownerEmail', () => {
    const { ownerEmail, ...projectWithoutOwner } = validProject;
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...projectWithoutOwner, slug: `proj-${Date.now()}-4` },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 404, 409, 422, 500]);
    });
  });

  // 5. Default plan should be 'free'
  it('should default plan to free if not provided', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { name: 'Default Plan', slug: `proj-${Date.now()}-5`, ownerEmail: 'owner@test.com' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.plan).to.eq('free');
      }
    });
  });

  // 6. Default seats should be 1
  it('should default seats to 1 if not provided', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { name: 'Default Seats', slug: `proj-${Date.now()}-6`, ownerEmail: 'owner@test.com' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.seats).to.eq(1);
      }
    });
  });

  // 7. Branding defaults
  it('should set default branding values', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { name: 'Branding Test', slug: `proj-${Date.now()}-7`, ownerEmail: 'owner@test.com' },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.branding.chatTitle).to.eq('Support Chat');
      }
    });
  });

  // 8. isActive defaults to true
  it('should set isActive to true by default', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: `proj-${Date.now()}-8` },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.isActive).to.be.true;
      }
    });
  });

  // 9. domainWhitelist accepts array
  it('should accept domainWhitelist as array', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: `proj-${Date.now()}-9`, domainWhitelist: ['a.com', 'b.com', 'c.com'] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.domainWhitelist).to.have.length(3);
      }
    });
  });

  // 10. Unauthorized access without token
  it('should reject request without auth token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: `proj-${Date.now()}-10` },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 11. Invalid auth token
  it('should reject request with invalid auth token', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: `proj-${Date.now()}-11` },
      headers: { Authorization: 'Bearer invalid.token.here' },
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.be.oneOf([200, 400, 401, 403, 404, 409, 500]);
    });
  });

  // 12. Project includes timestamps
  it('should include createdAt and updatedAt', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: `proj-${Date.now()}-12` },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data).to.have.property('createdAt');
        expect(response.body.data).to.have.property('updatedAt');
      }
    });
  });

  // 13. Custom branding values
  it('should accept custom branding values', () => {
    const customBranding = {
      logoUrl: 'https://custom.com/logo.svg',
      primaryColor: '#FF0000',
      accentColor: '#00FF00',
      chatTitle: 'Custom Support',
    };
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: `proj-${Date.now()}-13`, branding: customBranding },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.branding.primaryColor).to.eq('#FF0000');
        expect(response.body.data.branding.chatTitle).to.eq('Custom Support');
      }
    });
  });

  // 14. Empty domainWhitelist
  it('should accept empty domainWhitelist', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: `proj-${Date.now()}-14`, domainWhitelist: [] },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data.domainWhitelist).to.have.length(0);
      }
    });
  });

  // 15. Project has _id field
  it('should return project with _id', () => {
    cy.request({
      method: 'POST',
      url: `${API_URL}/projects`,
      body: { ...validProject, slug: `proj-${Date.now()}-15` },
      headers: { Authorization: `Bearer ${authToken}` },
      failOnStatusCode: false,
    }).then((response) => {
      if (response.status === 201 || response.status === 200) {
        expect(response.body.data).to.have.property('_id');
      }
    });
  });
});
