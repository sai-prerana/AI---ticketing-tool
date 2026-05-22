// Ticket Helper Functions

const API_URL = Cypress.env('apiUrl') || 'http://localhost:3000/api/v1';

export const createTicket = (ticketData, token) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/tickets`,
    body: ticketData,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const getTicket = (ticketId, token) => {
  return cy.request({
    method: 'GET',
    url: `${API_URL}/tickets/${ticketId}`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const closeTicket = (ticketId, token) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/tickets/${ticketId}/close`,
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};

export const assignTicket = (ticketId, agentId, token) => {
  return cy.request({
    method: 'POST',
    url: `${API_URL}/tickets/${ticketId}/assign`,
    body: { agentId },
    headers: {
      Authorization: `Bearer ${token}`,
    },
    failOnStatusCode: false,
  });
};
