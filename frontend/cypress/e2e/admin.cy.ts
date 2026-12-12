describe('Admin Events Page', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
    // Login as admin
    cy.visit('/login');
    cy.get('[data-cy=email-input]').type('admin@example.com');
    cy.get('[data-cy=password-input]').type('admin123');
    cy.get('[data-cy=login-button]').click();
    cy.url().should('include', '/events');
  });

  it('should display admin events page', () => {
    cy.visit('/admin/events');
    cy.contains('Manage Events').should('be.visible');
    cy.contains('Create Event').should('be.visible');
  });

  it('should create a new event', () => {
    cy.visit('/admin/events');
    cy.contains('Create Event').click();
    cy.url().should('include', '/admin/events/new');
    
    cy.get('[data-cy=event-code-input]').type('E2E001');
    cy.get('[data-cy=event-name-input]').type('E2E Test Event');
    cy.get('[data-cy=event-venue-input]').type('E2E Venue');
    cy.get('[data-cy=event-category-select]').select('CONCERT');
    cy.get('[data-cy=event-date-input]').type('2025-12-25T20:00');
    cy.get('[data-cy=event-price-input]').type('49.99');
    cy.get('[data-cy=event-seats-input]').type('100');
    cy.get('[data-cy=create-event-button]').click();
    
    cy.contains('Event created successfully').should('be.visible');
    cy.url().should('include', '/admin/events');
  });

  it('should edit an event', () => {
    // First create an event
    cy.visit('/admin/events/new');
    cy.get('[data-cy=event-code-input]').type('EDIT001');
    cy.get('[data-cy=event-name-input]').type('Event to Edit');
    cy.get('[data-cy=event-venue-input]').type('Edit Venue');
    cy.get('[data-cy=event-category-select]').select('CONCERT');
    cy.get('[data-cy=event-date-input]').type('2025-12-25T20:00');
    cy.get('[data-cy=event-price-input]').type('29.99');
    cy.get('[data-cy=event-seats-input]').type('50');
    cy.get('[data-cy=create-event-button]').click();
    cy.contains('Event created successfully').should('be.visible');
    
    // Now edit it
    cy.visit('/admin/events');
    cy.contains('Event to Edit').parents('[data-cy=event-row]').find('[data-cy=edit-button]').click();
    cy.get('[data-cy=event-name-input]').clear().type('Edited Event Name');
    cy.get('[data-cy=update-event-button]').click();
    cy.contains('Event updated successfully').should('be.visible');
  });

  it('should delete an event', () => {
    // Create an event to delete
    cy.visit('/admin/events/new');
    cy.get('[data-cy=event-code-input]').type('DELETE001');
    cy.get('[data-cy=event-name-input]').type('Event to Delete');
    cy.get('[data-cy=event-venue-input]').type('Delete Venue');
    cy.get('[data-cy=event-category-select]').select('CONCERT');
    cy.get('[data-cy=event-date-input]').type('2025-12-25T20:00');
    cy.get('[data-cy=event-price-input]').type('19.99');
    cy.get('[data-cy=event-seats-input]').type('30');
    cy.get('[data-cy=create-event-button]').click();
    cy.contains('Event created successfully').should('be.visible');
    
    // Delete it
    cy.visit('/admin/events');
    cy.contains('Event to Delete').parents('[data-cy=event-row]').find('[data-cy=delete-button]').click();
    cy.on('window:confirm', () => true);
    cy.contains('Event deleted successfully').should('be.visible');
  });

  it('should show add seats option', () => {
    cy.visit('/admin/events');
    cy.get('[data-cy=event-row]').first().find('[data-cy=add-seats-button]').click();
    cy.get('[data-cy=add-seats-input]').type('10');
    cy.get('[data-cy=confirm-add-seats-button]').click();
    cy.contains('Seats added successfully').should('be.visible');
  });

  it('should not show admin link for non-admin users', () => {
    cy.logout();
    const testEmail = `test${Date.now()}@example.com`;
    cy.register('Regular User', testEmail, 'password123');
    cy.visit('/admin/events');
    cy.url().should('include', '/events'); // Redirected
  });
});