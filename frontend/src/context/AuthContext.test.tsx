import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { api } from '@/api/client';

vi.mock('@/api/client', () => ({
  api: {
    login: vi.fn(),
    register: vi.fn(),
  },
}));

function TestConsumer() {
  const { user, isAuthenticated, isAdmin, login, register, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-state">{isAuthenticated ? 'in' : 'out'}</span>
      <span data-testid="admin-state">{isAdmin ? 'admin' : 'user'}</span>
      <span data-testid="user-email">{user?.email || 'none'}</span>
      <button onClick={() => login('a@b.com', 'pass1234')}>DoLogin</button>
      <button onClick={() => register('Jane', 'j@b.com', 'pass1234')}>DoRegister</button>
      <button onClick={logout}>DoLogout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(window.localStorage.getItem).mockReturnValue(null);
  });

  it('throws when useAuth is used outside AuthProvider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<TestConsumer />)).toThrow('useAuth must be used within an AuthProvider');
    spy.mockRestore();
  });

  it('restores valid user from localStorage and handles corrupted JSON safely', () => {
    vi.mocked(window.localStorage.getItem).mockImplementation((key) => {
      if (key === 'auth_token') return 'tok';
      if (key === 'auth_user') {
        return JSON.stringify({ id: '1', name: 'Admin', email: 'adm@x.com', role: 'ADMIN' });
      }
      return null;
    });

    const { unmount } = render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );
    expect(screen.getByTestId('auth-state')).toHaveTextContent('in');
    expect(screen.getByTestId('admin-state')).toHaveTextContent('admin');
    unmount();

    vi.mocked(window.localStorage.getItem).mockImplementation((key) => {
      if (key === 'auth_token') return 'tok';
      if (key === 'auth_user') return '{bad-json';
      return null;
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );
    expect(screen.getByTestId('auth-state')).toHaveTextContent('out');
    expect(window.localStorage.removeItem).toHaveBeenCalledWith('auth_token');
  });

  it('supports login, register, and logout flows', async () => {
    vi.mocked(api.login).mockResolvedValue({
      token: 't1',
      user: { id: '1', name: 'A', email: 'a@b.com', role: 'USER' },
    });
    vi.mocked(api.register).mockResolvedValue({
      token: 't2',
      user: { id: '2', name: 'Jane', email: 'j@b.com', role: 'USER' },
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    fireEvent.click(screen.getByText('DoLogin'));
    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('a@b.com');
    });

    fireEvent.click(screen.getByText('DoRegister'));
    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('j@b.com');
    });

    fireEvent.click(screen.getByText('DoLogout'));
    expect(screen.getByTestId('auth-state')).toHaveTextContent('out');
  });
});
