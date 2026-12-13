import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);

const routerFuture = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state when auth is initializing', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      token: null,
      isLoading: true,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: false,
      isAdmin: false,
    });

    render(
      <MemoryRouter future={routerFuture}>
        <ProtectedRoute>
          <div>Private Content</div>
        </ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByText('Loading your experience...')).toBeInTheDocument();
  });

  it('redirects to login when unauthenticated', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      token: null,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: false,
      isAdmin: false,
    });

    render(
      <MemoryRouter initialEntries={['/bookings']} future={routerFuture}>
        <Routes>
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <div>Private Content</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('redirects non-admin away from adminOnly routes and renders authorized children', () => {
    mockUseAuth.mockReturnValue({
      user: { id: '1', name: 'User', email: 'u@x.com', role: 'USER' },
      token: 'tok',
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: true,
      isAdmin: false,
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/events']} future={routerFuture}>
        <Routes>
          <Route
            path="/admin/events"
            element={
              <ProtectedRoute adminOnly>
                <div>Admin Console</div>
              </ProtectedRoute>
            }
          />
          <Route path="/events" element={<div>Events Home</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Events Home')).toBeInTheDocument();
    unmount();

    mockUseAuth.mockReturnValue({
      user: { id: '2', name: 'Admin', email: 'a@x.com', role: 'ADMIN' },
      token: 'tok',
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: true,
      isAdmin: true,
    });

    render(
      <MemoryRouter initialEntries={['/admin/events']} future={routerFuture}>
        <Routes>
          <Route
            path="/admin/events"
            element={
              <ProtectedRoute adminOnly>
                <div>Admin Console</div>
              </ProtectedRoute>
            }
          />
          <Route path="/events" element={<div>Events Home</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Admin Console')).toBeInTheDocument();
  });
});
