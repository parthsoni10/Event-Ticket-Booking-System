import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MyBookingsPage } from './MyBookingsPage';
import { api } from '@/api/client';
import toast from 'react-hot-toast';

vi.mock('@/api/client', () => ({
  api: {
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

const renderBookings = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/bookings']} future={routerFuture}>
        <Routes>
          <Route path="/bookings" element={<MyBookingsPage />} />
          <Route path="/events" element={<div>Browse Events Destination</div>} />
          <Route path="/events/:id" element={<div>Event Detail</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders bookings, filters by status, and cancels a booking', async () => {
    vi.mocked(api.getMyBookings).mockResolvedValue({
      data: [
        {
          id: 'b-1',
          userId: 'u-1',
          eventId: 'e-1',
          tickets: 2,
          ticketPriceCents: 5000,
          totalPriceCents: 10000,
          status: 'CONFIRMED',
          bookedAt: '2026-12-13T00:00:00Z',
          event: {
            id: 'e-1',
            name: 'Jazz Night',
            venue: 'Blue Note',
            startsAt: '2027-07-21T01:00:00Z',
            category: 'CONCERT',
          },
        },
        {
          id: 'b-2',
          userId: 'u-1',
          eventId: 'e-2',
          tickets: 1,
          ticketPriceCents: 3000,
          totalPriceCents: 3000,
          status: 'CANCELLED',
          bookedAt: '2026-12-12T00:00:00Z',
          event: {
            id: 'e-2',
            name: 'Cancelled Show',
            venue: 'Town Hall',
            startsAt: '2027-08-01T01:00:00Z',
            category: 'THEATRE',
          },
        },
      ],
      pagination: { page: 1, limit: 10, total: 2, totalPages: 1, hasNext: false, hasPrev: false },
    });
    vi.mocked(api.cancelBooking).mockResolvedValue({
      id: 'b-1',
      userId: 'u-1',
      eventId: 'e-1',
      tickets: 2,
      ticketPriceCents: 5000,
      totalPriceCents: 10000,
      status: 'CANCELLED',
      bookedAt: '2026-12-13T00:00:00Z',
    });

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    renderBookings();

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('$100.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelled' }));
    expect(screen.queryByText('Jazz Night')).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled Show')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All Bookings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Booking cancelled successfully');
    });
    confirmSpy.mockRestore();
  });

  it('renders empty state and error retry state', async () => {
    vi.mocked(api.getMyBookings).mockResolvedValueOnce({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });

    const { unmount } = renderBookings();
    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Browse Events' }));
    expect(screen.getByText('Browse Events Destination')).toBeInTheDocument();
    unmount();

    vi.mocked(api.getMyBookings).mockRejectedValueOnce(new Error('Network error'));
    renderBookings();
    expect(await screen.findByText('Unable to load bookings')).toBeInTheDocument();
  });
});
