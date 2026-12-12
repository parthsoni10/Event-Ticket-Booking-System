// Cypress e2e support file - loaded before each e2e test
import './commands';

// Global beforeEach
beforeEach(() => {
  cy.clearLocalStorage();
  cy.clearCookies();
});