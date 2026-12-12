describe('My Bookings Page', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
    const testEmail = `test${Date.now()}@example.com`;
    cy.register('Test User', testEmail, 'password123');
    // Book a ticket first
    cy.visit('/events');
    cy.get('[data-cy=event-card]').first().click();
    cy.get('[data-cy=book-button]').click();
    cy.contains('Tickets booked successfully!').should('be.visible');
  });

  it('should display my bookings page', () => {
    cy.visit('/bookings');
    cy.contains('My Bookings').should('be.visible');
  });

  it('should show booked events', () => {
    cy.visit('/bookings');
    cy.get('[data-cy=booking-card]').should('have.length.at.least', 1);
  });

  it('should show booking details', () => {
    cy.visit('/bookings');
    cy.get('[data-cy=booking-card]').first().within(() => {
      cy.get('[data-cy=booking-event-name]').should('be.visible');
      cy.get('[data-cy=booking-date]').should('be.visible');
      cy.get('[data-cy=booking-venue]').should('be.visible');
      cy.get('[data-cy=booking-tickets]').should('be.visible');
      cy.get('[data-cy=booking-total]').should('be.visible');
      cy.get('[data-cy=booking-status]').should('be.visible');
    });
  });

  it('should cancel a booking', () => {
    cy.visit('/bookings');
    cy.get('[data-cy=booking-card]').first().find('[data-cy=cancel-button]').click();
    cy.on('window:confirm', () => true);
    cy.contains('Booking cancelled successfully').should('be.visible');
  });

  it('should show empty state when no bookings', () => {
    // Create a new user with no bookings
    cy.clearLocalStorage();
    cy.clearCookies();
    const testEmail = `test${Date.now()}@example.com`;
    cy.register('New User', testEmail, 'password123');
    
    cy.visit('/bookings');
    cy.contains('No bookings yet').should('be.visible');
    cy.contains('Start exploring events').should('be.visible');
    cy.contains('Browse Events').click();
    cy.url().should('include', '/events');
  });
});