import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { AuthProvider, useAuth } from '@/context/AuthContext';

const mockUseAuth = vi.mocked(useAuth);

vi.mock('@/context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="auth-provider">{children}</div>
  ),
  useAuth: vi.fn(),
}));

describe('Layout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { id: '1', name: 'Test User', email: 'test@example.com', role: 'USER' },
      isAdmin: false,
      logout: vi.fn(),
    });
  });

  it('renders sidebar with navigation', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <Layout />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('EventBook')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument();
  });

  it('shows user info in sidebar', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <Layout />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('calls logout when sign out clicked', () => {
    const mockLogout = vi.fn();
    mockUseAuth.mockReturnValue({
      user: { id: '1', name: 'Test', email: 'test@example.com', role: 'USER' },
      isAdmin: false,
      logout: mockLogout,
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <Layout />
        </AuthProvider>
      </BrowserRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(mockLogout).toHaveBeenCalled();
  });

  it('shows admin navigation for admin users', () => {
    mockUseAuth.mockReturnValue({
      user: { id: '1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' },
      isAdmin: true,
      logout: vi.fn(),
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <Layout />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByRole('link', { name: 'Admin Events' })).toBeInTheDocument();
  });

  it('renders outlet for child routes', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<div data-testid="child-content">Child Page</div>} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByTestId('child-content')).toBeInTheDocument();
  });

  it('shows mobile menu button', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <Layout />
        </AuthProvider>
      </BrowserRouter>
    );

    // Mobile menu button should exist - there are two buttons with no name (close sidebar and open sidebar)
    // The one we want is the one with the hamburger icon (Bars3Icon) in the fixed top-right div
    const buttons = screen.getAllByRole('button', { name: '' });
    expect(buttons.length).toBeGreaterThanOrEqual(1);
    // At least one button should have the hamburger icon
    const hasHamburger = buttons.some(btn => btn.querySelector('svg'));
    expect(hasHamburger).toBe(true);
  });
});