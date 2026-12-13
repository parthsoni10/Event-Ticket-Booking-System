import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

vi.mock('@/context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockUseAuth = vi.mocked(useAuth);
const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

describe('Auth Pages (LoginPage & RegisterPage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: null,
      token: null,
      isLoading: false,
      login: vi.fn().mockResolvedValue(undefined),
      register: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn(),
      isAuthenticated: false,
      isAdmin: false,
    });
  });

  it('submits login form, toggles password visibility, and shows API errors', async () => {
    const loginFn = vi
      .fn()
      .mockRejectedValueOnce({ response: { data: { error: { message: 'Invalid credentials' } } } })
      .mockResolvedValueOnce(undefined);

    mockUseAuth.mockReturnValue({
      user: null,
      token: null,
      isLoading: false,
      login: loginFn,
      register: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: false,
      isAdmin: false,
    });

    render(
      <MemoryRouter initialEntries={['/login']} future={routerFuture}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/events" element={<div>Events Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByLabelText('Show password'));
    expect(passwordInput).toHaveAttribute('type', 'text');

    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'u@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Invalid credentials');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(screen.getByText('Events Page')).toBeInTheDocument();
    });
  });

  it('redirects authenticated users from login and register', () => {
    mockUseAuth.mockReturnValue({
      user: { id: '1', name: 'U', email: 'u@x.com', role: 'USER' },
      token: 'tok',
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: true,
      isAdmin: false,
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/login']} future={routerFuture}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/events" element={<div>Events Destination</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Events Destination')).toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter initialEntries={['/register']} future={routerFuture}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/events" element={<div>Events Destination</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Events Destination')).toBeInTheDocument();
  });

  it('validates and submits registration form', async () => {
    const registerFn = vi.fn().mockResolvedValue(undefined);
    mockUseAuth.mockReturnValue({
      user: null,
      token: null,
      isLoading: false,
      login: vi.fn(),
      register: registerFn,
      logout: vi.fn(),
      isAuthenticated: false,
      isAdmin: false,
    });

    render(
      <MemoryRouter initialEntries={['/register']} future={routerFuture}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/events" element={<div>Registered Redirect</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'jane@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(registerFn).toHaveBeenCalledWith('Jane Doe', 'jane@example.com', 'password123');
    });
  });
});
