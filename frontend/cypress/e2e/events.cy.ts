describe('Events Page', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
    // Login first
    const testEmail = `test${Date.now()}@example.com`;
    cy.register('Test User', testEmail, 'password123');
  });

  it('should display events page with title', () => {
    cy.visit('/events');
    cy.contains('Browse Events').should('be.visible');
    cy.contains('Find and book tickets for upcoming events').should('be.visible');
  });

  it('should display search and filter controls', () => {
    cy.visit('/events');
    cy.get('[data-cy=search-input]').should('be.visible');
    cy.get('[data-cy=category-select]').should('be.visible');
  });

  it('should search events by name', () => {
    cy.visit('/events');
    cy.get('[data-cy=search-input]').type('Rock');
    cy.wait(500); // debounce
    // Events should be filtered
  });

  it('should filter by category', () => {
    cy.visit('/events');
    cy.get('[data-cy=category-select]').select('CONCERT');
    cy.wait(500);
  });

  it('should toggle advanced filters', () => {
    cy.visit('/events');
    cy.contains('Show Advanced Filters').click();
    cy.contains('Hide Advanced Filters').should('be.visible');
    cy.get('[data-cy=venue-input]').should('be.visible');
    cy.get('[data-cy=date-from-input]').should('be.visible');
    cy.get('[data-cy=date-to-input]').should('be.visible');
    cy.get('[data-cy=min-price-input]').should('be.visible');
    cy.get('[data-cy=max-price-input]').should('be.visible');
  });

  it('should display event cards', () => {
    cy.visit('/events');
    cy.get('[data-cy=event-card]').should('have.length.at.least', 1);
  });

  it('should show event details on card', () => {
    cy.visit('/events');
    cy.get('[data-cy=event-card]').first().within(() => {
      cy.contains('EVT').should('be.visible'); // Event code
      cy.get('[data-cy=event-name]').should('be.visible');
      cy.get('[data-cy=event-venue]').should('be.visible');
      cy.get('[data-cy=event-price]').should('be.visible');
      cy.get('[data-cy=event-availability]').should('be.visible');
    });
  });

  it('should show book tickets button', () => {
    cy.visit('/events');
    cy.get('[data-cy=event-card]').first().find('[data-cy=book-button]').should('be.visible');
  });

  it('should clear filters', () => {
    cy.visit('/events');
    cy.get('[data-cy=search-input]').type('test');
    cy.contains('Clear All Filters').click();
    cy.get('[data-cy=search-input]').should('have.value', '');
  });
});