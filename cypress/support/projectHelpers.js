// Project Helper Functions

const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

export const createProject = (projectData, token) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/projects`,
    body: projectData,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const getProject = (projectId, token) => {
  return cy.request({
    method: 'GET',
    url: `${API_URL}/projects/${projectId}`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const deleteProject = (projectId, token) => {
  return cy.request({
    method: 'DELETE',
    url: `${API_URL}/projects/${projectId}`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};
