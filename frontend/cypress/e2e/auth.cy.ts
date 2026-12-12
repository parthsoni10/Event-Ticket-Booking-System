describe('Authentication Flow', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearCookies();
  });

  it('should display login page', () => {
    cy.visit('/login');
    cy.contains('Sign in to your account').should('be.visible');
    cy.get('[data-cy=email-input]').should('be.visible');
    cy.get('[data-cy=password-input]').should('be.visible');
    cy.get('[data-cy=login-button]').should('be.visible');
  });

  it('should show validation errors for empty fields', () => {
    cy.visit('/login');
    cy.get('[data-cy=login-button]').click();
    cy.contains('Invalid email address').should('be.visible');
    cy.contains('Password is required').should('be.visible');
  });

  it('should show validation error for invalid email', () => {
    cy.visit('/login');
    cy.get('[data-cy=email-input]').type('invalid-email');
    cy.get('[data-cy=password-input]').type('password123');
    cy.get('[data-cy=login-button]').click();
    cy.contains('Invalid email address').should('be.visible');
  });

  it('should register a new user', () => {
    const testEmail = `test${Date.now()}@example.com`;
    cy.register('Test User', testEmail, 'password123');
    cy.url().should('include', '/events');
    cy.contains('Browse Events').should('be.visible');
  });

  it('should login with registered user', () => {
    const testEmail = `test${Date.now()}@example.com`;
    cy.register('Test User', testEmail, 'password123');
    cy.logout();
    cy.login(testEmail, 'password123');
    cy.url().should('include', '/events');
  });

  it('should redirect to login when accessing protected route', () => {
    cy.visit('/events');
    cy.url().should('include', '/login');
  });

  it('should show register link on login page', () => {
    cy.visit('/login');
    cy.contains('create a new account').click();
    cy.url().should('include', '/register');
  });

  it('should show login link on register page', () => {
    cy.visit('/register');
    cy.contains('Sign in').click();
    cy.url().should('include', '/login');
  });
});