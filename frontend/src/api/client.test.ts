import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';

const { mockInstance, reqFulfilled, reqRejected, resFulfilled, resRejected } = vi.hoisted(() => {
  const instance = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  };
  return {
    mockInstance: instance,
    reqFulfilled: { fn: null as null | ((cfg: Record<string, unknown>) => unknown) },
    reqRejected: { fn: null as null | ((err: unknown) => unknown) },
    resFulfilled: { fn: null as null | ((res: unknown) => unknown) },
    resRejected: { fn: null as null | ((err: unknown) => unknown) },
  };
});

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => {
      mockInstance.interceptors.request.use.mockImplementation((ok, err) => {
        reqFulfilled.fn = ok;
        reqRejected.fn = err;
      });
      mockInstance.interceptors.response.use.mockImplementation((ok, err) => {
        resFulfilled.fn = ok;
        resRejected.fn = err;
      });
      return mockInstance;
    }),
  },
}));

import { api } from './client';

describe('ApiClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(window.localStorage.getItem).mockReturnValue(null);
  });

  it('initializes axios instance and interceptors', () => {
    expect(axios.create).toBeDefined();
    expect(reqFulfilled.fn).toBeTypeOf('function');
    expect(resRejected.fn).toBeTypeOf('function');
  });

  it('attaches Authorization header when auth_token exists', async () => {
    vi.mocked(window.localStorage.getItem).mockReturnValue('jwt-123');
    const cfg = reqFulfilled.fn!({ headers: {} }) as { headers: Record<string, string> };
    expect(cfg.headers.Authorization).toBe('Bearer jwt-123');

    const passthrough = resFulfilled.fn!({ data: 'ok' });
    expect(passthrough).toEqual({ data: 'ok' });

    await expect(reqRejected.fn!(new Error('req err'))).rejects.toThrow('req err');
  });

  it('handles 401 responses outside auth endpoints and ignores 401 on login', async () => {
    await expect(
      resRejected.fn!({ response: { status: 401 }, config: { url: '/auth/login' } })
    ).rejects.toBeDefined();
    expect(window.localStorage.removeItem).not.toHaveBeenCalled();

    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { pathname: '/events', href: '' },
    });

    await expect(
      resRejected.fn!({ response: { status: 401 }, config: { url: '/bookings/me' } })
    ).rejects.toBeDefined();
    expect(window.localStorage.removeItem).toHaveBeenCalledWith('auth_token');
    expect(window.location.href).toBe('/login');

    Object.defineProperty(window, 'location', { writable: true, value: originalLocation });
  });

  it('calls auth, events, and bookings endpoints and cleans empty search params', async () => {
    mockInstance.post.mockResolvedValue({ data: { ok: true } });
    mockInstance.get.mockResolvedValue({ data: { data: [], pagination: {} } });
    mockInstance.put.mockResolvedValue({ data: { id: 'e1' } });
    mockInstance.delete.mockResolvedValue({ data: undefined });

    await api.register({ name: 'A', email: 'a@b.com', password: 'password123' });
    expect(mockInstance.post).toHaveBeenCalledWith('/auth/register', {
      name: 'A',
      email: 'a@b.com',
      password: 'password123',
    });

    await api.login({ email: 'a@b.com', password: 'password123' });
    expect(mockInstance.post).toHaveBeenCalledWith('/auth/login', {
      email: 'a@b.com',
      password: 'password123',
    });

    await api.getEvents({ page: 1, limit: 10, includePast: true });
    expect(mockInstance.get).toHaveBeenCalledWith('/events', {
      params: { page: 1, limit: 10, includePast: true },
    });

    await api.searchEvents({ q: 'rock', venue: '', category: '', page: 1 });
    expect(mockInstance.get).toHaveBeenCalledWith('/events/search', {
      params: { q: 'rock', page: 1 },
    });

    await api.getEvent('e1');
    expect(mockInstance.get).toHaveBeenCalledWith('/events/e1');

    await api.createEvent({
      code: 'C1',
      name: 'Show',
      venue: 'Hall',
      category: 'CONCERT',
      startsAt: '2027-01-01T00:00:00Z',
      price: 20,
      totalSeats: 10,
    });
    expect(mockInstance.post).toHaveBeenCalledWith('/events', expect.objectContaining({ code: 'C1' }));

    await api.updateEvent('e1', { name: 'Updated' });
    expect(mockInstance.put).toHaveBeenCalledWith('/events/e1', { name: 'Updated' });

    await api.deleteEvent('e1');
    expect(mockInstance.delete).toHaveBeenCalledWith('/events/e1');

    await api.addSeats('e1', 25);
    expect(mockInstance.post).toHaveBeenCalledWith('/events/e1/add-seats', { seats: 25 });

    await api.bookTickets('e1', 2);
    expect(mockInstance.post).toHaveBeenCalledWith('/events/e1/book', { tickets: 2 });

    await api.getMyBookings({ page: 1, limit: 10 });
    expect(mockInstance.get).toHaveBeenCalledWith('/bookings/me', { params: { page: 1, limit: 10 } });

    await api.cancelBooking('b1');
    expect(mockInstance.post).toHaveBeenCalledWith('/bookings/b1/cancel');
  });
});
