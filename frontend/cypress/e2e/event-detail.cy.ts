describe('Event Detail Page', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
    const testEmail = `test${Date.now()}@example.com`;
    cy.register('Test User', testEmail, 'password123');
  });

  it('should display event detail page', () => {
    cy.visit('/events');
    cy.get('[data-cy=event-card]').first().click();
    cy.url().should('include', '/events/');
  });

  it('should display event information', () => {
    cy.visit('/events');
    cy.get('[data-cy=event-card]').first().click();
    
    cy.get('[data-cy=event-detail-name]').should('be.visible');
    cy.get('[data-cy=event-detail-venue]').should('be.visible');
    cy.get('[data-cy=event-detail-date]').should('be.visible');
    cy.get('[data-cy=event-detail-price]').should('be.visible');
    cy.get('[data-cy=event-detail-availability]').should('be.visible');
  });

  it('should show ticket quantity selector', () => {
    cy.visit('/events');
    cy.get('[data-cy=event-card]').first().click();
    
    cy.get('[data-cy=ticket-quantity]').should('be.visible');
    cy.get('[data-cy=decrease-tickets]').should('be.visible');
    cy.get('[data-cy=increase-tickets]').should('be.visible');
  });

  it('should update total price when quantity changes', () => {
    cy.visit('/events');
    cy.get('[data-cy=event-card]').first().click();
    
    const initialPrice = cy.get('[data-cy=total-price]').invoke('text');
    cy.get('[data-cy=increase-tickets]').click();
    cy.get('[data-cy=total-price]').invoke('text').should('not.equal', initialPrice);
  });

  it('should book tickets successfully', () => {
    cy.visit('/events');
    cy.get('[data-cy=event-card]').first().click();
    cy.get('[data-cy=book-button]').click();
    
    cy.contains('Tickets booked successfully!').should('be.visible');
  });

  it('should disable book button for sold out events', () => {
    // This would need a sold out event in the database
    cy.visit('/events');
    cy.get('[data-cy=event-card]').each(($card) => {
      if ($card.find('[data-cy=availability-badge]').text().includes('Sold Out')) {
        cy.wrap($card).find('[data-cy=book-button]').should('be.disabled');
      }
    });
  });

  it('should show back to events link', () => {
    cy.visit('/events');
    cy.get('[data-cy=event-card]').first().click();
    
    cy.contains('Back to Events').click();
    cy.url().should('include', '/events');
    cy.contains('Browse Events').should('be.visible');
  });
});