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

const baseAuth = {
  token: 'test-token',
  isLoading: false,
  login: vi.fn(),
  register: vi.fn(),
  isAuthenticated: true,
};

const routerFuture = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
};

describe('Layout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      ...baseAuth,
      user: { id: '1', name: 'Test User', email: 'test@example.com', role: 'USER' },
      isAdmin: false,
      logout: vi.fn(),
    });
  });

  it('renders sidebar with navigation', () => {
    render(
      <BrowserRouter future={routerFuture}>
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
      <BrowserRouter future={routerFuture}>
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
      ...baseAuth,
      user: { id: '1', name: 'Test', email: 'test@example.com', role: 'USER' },
      isAdmin: false,
      logout: mockLogout,
    });

    render(
      <BrowserRouter future={routerFuture}>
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
      ...baseAuth,
      user: { id: '1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' },
      isAdmin: true,
      logout: vi.fn(),
    });

    render(
      <BrowserRouter future={routerFuture}>
        <AuthProvider>
          <Layout />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByRole('link', { name: 'Admin Events' })).toBeInTheDocument();
  });

  it('renders outlet for child routes', () => {
    render(
      <BrowserRouter future={routerFuture}>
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
      <BrowserRouter future={routerFuture}>
        <AuthProvider>
          <Layout />
        </AuthProvider>
      </BrowserRouter>
    );

    const buttons = screen.getAllByRole('button', { name: '' });
    expect(buttons.length).toBeGreaterThanOrEqual(1);
    expect(buttons[0]).not.toBeEmptyDOMElement();

    fireEvent.click(buttons[0]);
    expect(screen.getAllByRole('link', { name: 'Events' }).length).toBeGreaterThanOrEqual(2);
  });
});