// ***********************************************************
// This file is processed and loaded automatically before your test files.
//
// You can read more here:
// https://on.cypress.io/configuration
// ***********************************************************

import './commands';

// Prevent Cypress from failing tests on uncaught exceptions
Cypress.on('uncaught:exception', () => false);
