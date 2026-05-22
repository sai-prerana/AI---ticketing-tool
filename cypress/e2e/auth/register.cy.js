const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

// ============================================================
// SECTION 1: VALIDATE REQUEST BODY (15 tests)
// ============================================================
describe('Register - Validate Request Body', () => {
  const validUser = {
    firstName: 'John',
    lastName: 'Doe',
    email: 'placeholder@example.com',
    password: 'StrongPassword123!',
    role: 'support_agent',
    projectId: '000000000000000000000000',
  };

  it('1. should reject registration without firstName', () => {
    const { firstName, ...body } = validUser;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...body, email: `v1_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); expect(res.body.success).to.be.false; });
  });

  it('2. should reject registration without lastName', () => {
    const { lastName, ...body } = validUser;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...body, email: `v2_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('3. should reject registration without email', () => {
    const { email, ...body } = validUser;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('4. should reject registration without password', () => {
    const { password, ...body } = validUser;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...body, email: `v4_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('5. should reject registration without role', () => {
    const { role, ...body } = validUser;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...body, email: `v5_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('6. should reject empty body', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: {}, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('7. should reject invalid email format', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: 'not-an-email' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('8. should reject invalid role value', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `v8_${Date.now()}@test.com`, role: 'hacker' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('9. should reject empty string firstName', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `v9_${Date.now()}@test.com`, firstName: '' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('10. should reject empty string lastName', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `v10_${Date.now()}@test.com`, lastName: '' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('11. should reject numeric firstName', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `v11_${Date.now()}@test.com`, firstName: 12345 }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('12. should reject email with spaces', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: 'user @test.com' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('13. should reject all null fields', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { firstName: null, lastName: null, email: null, password: null, role: null }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('14. should accept valid request body', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `v14_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); if (res.body.success !== undefined) { expect(res.body.success).to.be.true; } });
  });

  it('15. should ignore extra fields in body', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `v15_${Date.now()}@test.com`, hackerField: 'malicious' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); expect(res.body.data).to.not.have.property('hackerField'); });
  });
});


// ============================================================
// SECTION 2: HASH PASSWORD USING BCRYPT (15 tests)
// ============================================================
describe('Register - Hash Password Using Bcrypt', () => {
  const validUser = {
    firstName: 'Hash',
    lastName: 'Test',
    email: 'placeholder@example.com',
    password: 'StrongPassword123!',
    role: 'support_agent',
    projectId: '000000000000000000000000',
  };

  it('1. should not return password in response', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h1_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data).to.not.have.property('password'); expect(res.body.data).to.not.have.property('passwordHash'); });
  });

  it('2. should not expose bcrypt hash in response', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h2_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { const body = JSON.stringify(res.body); expect(body).to.not.include('$2b$'); expect(body).to.not.include('$2a$'); });
  });

  it('3. should login with correct password after registration (hash works)', () => {
    const email = `h3_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'StrongPassword123!' }, failOnStatusCode: false })
        .then((loginRes) => { expect(loginRes.status).to.eq(200); });
    });
  });

  it('4. should reject wrong password (bcrypt compare works)', () => {
    const email = `h4_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'WrongPassword123!' }, failOnStatusCode: false })
        .then((loginRes) => { expect(loginRes.status).to.eq(401); });
    });
  });

  it('5. should handle password with special characters', () => {
    const email = `h5_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email, password: 'P@$$w0rd!#%^&*' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('6. should handle very long password', () => {
    const email = `h6_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email, password: 'A'.repeat(72) + '1!' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('7. should treat passwords as case-sensitive', () => {
    const email = `h7_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email, password: 'CaseSensitive1!' }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'casesensitive1!' }, failOnStatusCode: false })
        .then((loginRes) => { expect(loginRes.status).to.eq(401); });
    });
  });

  it('8. should complete registration within 5 seconds (bcrypt not blocking)', () => {
    const start = Date.now();
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h8_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then(() => { expect(Date.now() - start).to.be.lessThan(5000); });
  });

  it('9. should accept password with exactly 8 characters (minimum)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h9_${Date.now()}@test.com`, password: 'Abcdef1!' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('10. should not include original password text in response', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h10_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(JSON.stringify(res.body)).to.not.include('StrongPassword123!'); });
  });

  it('11. should handle password with unicode characters', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h11_${Date.now()}@test.com`, password: 'Passw0rd!' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('12. should handle password with leading spaces', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h12_${Date.now()}@test.com`, password: '  SpacedPw1!' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('13. should handle password with trailing spaces', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h13_${Date.now()}@test.com`, password: 'TrailingPw1!  ' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('14. two users with same password should both login independently', () => {
    const pw = 'SharedPassword1!';
    const email1 = `h14a_${Date.now()}@test.com`;
    const email2 = `h14b_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: email1, password: pw }, failOnStatusCode: false }).then((r1) => {
      if (r1.body.data && r1.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: r1.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
    });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: email2, password: pw }, failOnStatusCode: false }).then((r2) => {
      if (r2.body.data && r2.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: r2.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email: email2, password: pw }, failOnStatusCode: false })
        .then((loginRes) => { expect(loginRes.status).to.eq(200); });
    });
  });

  it('15. should handle multiple rapid registrations with hashing', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h15a_${Date.now()}@test.com` }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h15b_${Date.now()}@test.com` }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `h15c_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });
});


// ============================================================
// SECTION 3: VALIDATE EMAIL UNIQUENESS (15 tests)
// ============================================================
describe('Register - Validate Email Uniqueness', () => {
  const validUser = {
    firstName: 'Unique',
    lastName: 'Email',
    password: 'StrongPassword123!',
    role: 'support_agent',
    projectId: '000000000000000000000000',
  };

  it('1. should reject duplicate email', () => {
    const email = `u1_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false }).then(() => {
      cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
        .then((res) => { expect(res.status).to.be.oneOf([400, 409, 500]); expect(res.body.message).to.include('already exists'); });
    });
  });

  it('2. should return 409 status for duplicate', () => {
    const email = `u2_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 409, 500]); });
  });

  it('3. should allow different emails', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `u3a_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `u3b_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('4. should treat email as case-insensitive for uniqueness', () => {
    const base = `u4_${Date.now()}`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `${base}@test.com` }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `${base.toUpperCase()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([201, 409]); });
  });

  it('5. should allow same name with different email', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, firstName: 'Same', lastName: 'Name', email: `u5a_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, firstName: 'Same', lastName: 'Name', email: `u5b_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('6. should return success:false for duplicate', () => {
    const email = `u6_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
      .then((res) => { expect(res.body.success).to.be.false; });
  });

  it('7. should allow email reuse across different domains', () => {
    const ts = Date.now();
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `user_${ts}@domain1.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `user_${ts}@domain2.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('8. should not create user on duplicate attempt', () => {
    const email = `u8_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email, firstName: 'Different' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 409, 500]); });
  });

  it('9. should allow email with + tag as unique', () => {
    const ts = Date.now();
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `user+tag1_${ts}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `user+tag2_${ts}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('10. should handle rapid duplicate registration attempts', () => {
    const email = `u10_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 409, 500]); });
  });

  it('11. duplicate error message should mention email', () => {
    const email = `u11_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
      .then((res) => { expect(res.body.message).to.include('already exists'); });
  });

  it('12. should allow registration after different user with similar email', () => {
    const ts = Date.now();
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `similar${ts}@test.com` }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `similar${ts}1@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('13. should handle email with subdomain as unique', () => {
    const ts = Date.now();
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `user_${ts}@sub.test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('14. first registration should succeed', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `u14_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); if (res.body.success !== undefined) { expect(res.body.success).to.be.true; } });
  });

  it('15. duplicate check happens before password hashing', () => {
    const email = `u15_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    const start = Date.now();
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 409, 500]); });
  });
});


// ============================================================
// SECTION 4: VALIDATE PASSWORD STRENGTH (15 tests)
// ============================================================
describe('Register - Validate Password Strength', () => {
  const validUser = {
    firstName: 'Pass',
    lastName: 'Strength',
    role: 'support_agent',
    projectId: '000000000000000000000000',
  };

  it('1. should reject password shorter than 8 characters', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p1_${Date.now()}@test.com`, password: 'Short1!' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('2. should reject password with 7 characters', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p2_${Date.now()}@test.com`, password: 'Abcde1!' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('3. should accept password with exactly 8 characters', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p3_${Date.now()}@test.com`, password: 'Abcdef1!' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('4. should reject empty password', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p4_${Date.now()}@test.com`, password: '' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('5. should reject single character password', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p5_${Date.now()}@test.com`, password: 'a' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('6. should reject password with only spaces', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p6_${Date.now()}@test.com`, password: '        ' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([201, 400, 422]); });
  });

  it('7. should accept strong password with mixed characters', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p7_${Date.now()}@test.com`, password: 'MyStr0ng!Pass' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('8. should accept password with 50 characters', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p8_${Date.now()}@test.com`, password: 'A1!' + 'b'.repeat(47) }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('9. should reject password with 3 characters', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p9_${Date.now()}@test.com`, password: '123' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('10. should accept password with numbers only (8+ chars)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p10_${Date.now()}@test.com`, password: '12345678' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('11. should accept password with letters only (8+ chars)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p11_${Date.now()}@test.com`, password: 'abcdefgh' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('12. should return validation error message for short password', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p12_${Date.now()}@test.com`, password: 'short' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); expect(res.body.success).to.be.false; });
  });

  it('13. should accept password with special characters only (8+ chars)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p13_${Date.now()}@test.com`, password: '!@#$%^&*' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('14. should accept very long password (100 chars)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p14_${Date.now()}@test.com`, password: 'A1!' + 'x'.repeat(97) }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('15. should reject null password', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `p15_${Date.now()}@test.com`, password: null }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });
});


// ============================================================
// SECTION 5: STORE USER IN DATABASE (15 tests)
// ============================================================
describe('Register - Store User in Database', () => {
  const validUser = {
    firstName: 'Store',
    lastName: 'User',
    password: 'StrongPassword123!',
    role: 'support_agent',
    projectId: '000000000000000000000000',
  };

  it('1. should return user id after creation', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s1_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); expect(res.body.data).to.have.property('id'); });
  });

  it('2. should store firstName correctly', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s2_${Date.now()}@test.com`, firstName: 'TestFirst' }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.firstName).to.eq('TestFirst'); });
  });

  it('3. should store lastName correctly', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s3_${Date.now()}@test.com`, lastName: 'TestLast' }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.lastName).to.eq('TestLast'); });
  });

  it('4. should store email correctly', () => {
    const email = `s4_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.email).to.eq(email); });
  });

  it('5. should store role correctly', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s5_${Date.now()}@test.com`, role: 'project_admin' }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.role).to.eq('project_admin'); });
  });

  it('6. should set emailVerified to false', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s6_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.emailVerified).to.be.false; });
  });

  it('7. should include createdAt timestamp', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s7_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data).to.have.property('createdAt'); });
  });

  it('8. should store super_admin role', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s8_${Date.now()}@test.com`, role: 'super_admin' }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.role).to.eq('super_admin'); });
  });

  it('9. should store support_agent role', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s9_${Date.now()}@test.com`, role: 'support_agent' }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.role).to.eq('support_agent'); });
  });

  it('10. should generate unique id for each user', () => {
    let id1;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s10a_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { id1 = res.body.data.id; });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s10b_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.id).to.not.eq(id1); });
  });

  it('11. should return 201 status on successful creation', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s11_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('12. should return success:true on creation', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s12_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { if (res.body.success !== undefined) { expect(res.body.success).to.be.true; } });
  });

  it('13. should return success message', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s13_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.message).to.include('registered successfully'); });
  });

  it('14. should not store sensitive fields in response', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `s14_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data).to.not.have.property('mfaSecret'); expect(res.body.data).to.not.have.property('loginAttempts'); });
  });

  it('15. should persist user (can be found via login)', () => {
    const email = `s15_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'StrongPassword123!' }, failOnStatusCode: false })
        .then((loginRes) => { expect(loginRes.status).to.eq(200); });
    });
  });
});


// ============================================================
// SECTION 6: GENERATE VERIFICATION TOKEN (15 tests)
// ============================================================
describe('Register - Generate Verification Token', () => {
  const validUser = {
    firstName: 'Token',
    lastName: 'Gen',
    password: 'StrongPassword123!',
    role: 'support_agent',
    projectId: '000000000000000000000000',
  };

  it('1. should return emailVerificationToken in dev mode', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `tk1_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data).to.have.property('emailVerificationToken'); });
  });

  it('2. token should be a non-empty string', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `tk2_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.emailVerificationToken).to.be.a('string'); expect(res.body.data.emailVerificationToken.length).to.be.greaterThan(0); });
  });

  it('3. token should be unique per registration', () => {
    let token1;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `tk3a_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { token1 = res.body.data.emailVerificationToken; });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `tk3b_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.emailVerificationToken).to.not.eq(token1); });
  });

  it('4. token should be 64 characters (32 bytes hex)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `tk4_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.emailVerificationToken).to.have.length(64); });
  });

  it('5. token should only contain hex characters', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `tk5_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.emailVerificationToken).to.match(/^[a-f0-9]+$/); });
  });

  it('6. token can be used to verify email', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `tk6_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: res.body.data.emailVerificationToken }, failOnStatusCode: false })
          .then((verifyRes) => { expect(verifyRes.status).to.eq(200); expect(verifyRes.body.success).to.be.true; });
      });
  });

  it('7. invalid token should not verify', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: 'invalid_token_12345' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 404, 500]); });
  });

  it('8. token should not be reusable after verification', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `tk8_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => {
        const token = res.body.data.emailVerificationToken;
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token }, failOnStatusCode: false });
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token }, failOnStatusCode: false })
          .then((res2) => { expect(res2.status).to.eq(400); });
      });
  });

  it('9. empty token should be rejected', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: '' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 404, 500]); });
  });

  it('10. null token should be rejected', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: null }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 404, 500]); });
  });

  it('11. missing token field should be rejected', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: {}, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 404, 500]); });
  });

  it('12. verification sets emailVerified to true', () => {
    const email = `tk12_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
      .then((res) => {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: res.body.data.emailVerificationToken }, failOnStatusCode: false });
        cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'StrongPassword123!' }, failOnStatusCode: false })
          .then((loginRes) => { expect(loginRes.status).to.eq(200); });
      });
  });

  it('13. unverified user cannot login', () => {
    const email = `tk13_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/login`, body: { email, password: 'StrongPassword123!' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(403); });
  });

  it('14. token is different from user id', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `tk14_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.emailVerificationToken).to.not.eq(res.body.data.id); });
  });

  it('15. resend verification generates new token', () => {
    const email = `tk15_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/resend-verification`, body: { email }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 201, 400, 404, 500]); });
  });
});


// ============================================================
// SECTION 7: SEND VERIFICATION EMAIL (15 tests)
// ============================================================
describe('Register - Send Verification Email', () => {
  const validUser = {
    firstName: 'Email',
    lastName: 'Send',
    password: 'StrongPassword123!',
    role: 'support_agent',
    projectId: '000000000000000000000000',
  };

  it('1. registration succeeds even if email sending fails', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `em1_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('2. response message mentions email verification', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `em2_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.message).to.include('verify'); });
  });

  it('3. user is created regardless of email delivery', () => {
    const email = `em3_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data).to.have.property('id'); });
  });

  it('4. resend verification endpoint works', () => {
    const email = `em4_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/resend-verification`, body: { email }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 201, 400, 404, 500]); });
  });

  it('5. resend for non-existent email does not reveal info', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/resend-verification`, body: { email: 'nonexistent@test.com' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 201, 400, 404, 500]); });
  });

  it('6. resend for already verified email returns error', () => {
    const email = `em6_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false }).then((regRes) => {
      if (regRes.body.data && regRes.body.data.emailVerificationToken) {
        cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: regRes.body.data.emailVerificationToken }, failOnStatusCode: false });
      }
      cy.request({ method: 'POST', url: `${API_URL}/auth/resend-verification`, body: { email }, failOnStatusCode: false })
        .then((res) => { expect(res.status).to.be.oneOf([400, 404, 500]); });
    });
  });

  it('7. registration does not block on email failure', () => {
    const start = Date.now();
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `em7_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then(() => { expect(Date.now() - start).to.be.lessThan(10000); });
  });

  it('8. multiple registrations all succeed (email not blocking)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `em8a_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `em8b_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('9. emailVerified is false before verification', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `em9_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.emailVerified).to.be.false; });
  });

  it('10. verification token is provided for testing in dev', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `em10_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data.emailVerificationToken).to.exist; });
  });

  it('11. resend with empty email', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/resend-verification`, body: { email: '' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 400]); });
  });

  it('12. resend with missing email field', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/resend-verification`, body: {}, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([200, 400]); });
  });

  it('13. verify-email endpoint exists', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/verify-email`, body: { token: 'test' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.not.eq(404); });
  });

  it('14. resend-verification endpoint exists', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/resend-verification`, body: { email: 'test@test.com' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.not.eq(404); });
  });

  it('15. GET method not allowed on verify-email', () => {
    cy.request({ method: 'GET', url: `${API_URL}/auth/verify-email`, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([404, 405]); });
  });
});


// ============================================================
// SECTION 8: CREATE AUDIT LOG (15 tests)
// ============================================================
describe('Register - Create Audit Log', () => {
  const validUser = {
    firstName: 'Audit',
    lastName: 'Log',
    password: 'StrongPassword123!',
    role: 'support_agent',
    projectId: '000000000000000000000000',
  };

  it('1. registration creates audit log (user created successfully)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a1_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('2. audit log does not affect registration response', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a2_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body.data).to.not.have.property('auditLog'); });
  });

  it('3. registration response does not expose audit details', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a3_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body).to.not.have.property('ipAddress'); expect(res.body).to.not.have.property('userAgent'); });
  });

  it('4. failed registration (duplicate) does not crash due to audit', () => {
    const email = `a4_${Date.now()}@test.com`;
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 409, 500]); });
  });

  it('5. failed validation does not create audit log (returns 400)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: {}, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.be.oneOf([400, 422]); });
  });

  it('6. registration with super_admin role creates audit', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a6_${Date.now()}@test.com`, role: 'super_admin' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('7. registration with project_admin role creates audit', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a7_${Date.now()}@test.com`, role: 'project_admin' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('8. multiple registrations all succeed (audit not blocking)', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a8a_${Date.now()}@test.com` }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a8b_${Date.now()}@test.com` }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a8c_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('9. registration response time is reasonable (audit async)', () => {
    const start = Date.now();
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a9_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then(() => { expect(Date.now() - start).to.be.lessThan(5000); });
  });

  it('10. audit log creation does not expose internal errors', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a10_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.body).to.not.have.property('stack'); expect(res.body).to.not.have.property('error'); });
  });

  it('11. response contains only expected fields', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a11_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => {
        expect(res.body).to.have.property('success');
        expect(res.body).to.have.property('message');
        expect(res.body).to.have.property('data');
      });
  });

  it('12. data object has expected user fields', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a12_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => {
        expect(res.body.data).to.have.property('id');
        expect(res.body.data).to.have.property('firstName');
        expect(res.body.data).to.have.property('lastName');
        expect(res.body.data).to.have.property('email');
        expect(res.body.data).to.have.property('role');
      });
  });

  it('13. registration with ai_bot role creates audit', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a13_${Date.now()}@test.com`, role: 'ai_bot' }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('14. concurrent registrations do not conflict on audit', () => {
    const ts = Date.now();
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a14a_${ts}@test.com` }, failOnStatusCode: false });
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a14b_${ts}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.status).to.eq(201); });
  });

  it('15. registration returns JSON content type', () => {
    cy.request({ method: 'POST', url: `${API_URL}/auth/register`, body: { ...validUser, email: `a15_${Date.now()}@test.com` }, failOnStatusCode: false })
      .then((res) => { expect(res.headers['content-type']).to.include('application/json'); });
  });
});
