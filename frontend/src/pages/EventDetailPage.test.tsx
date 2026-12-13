import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { EventDetailPage } from './EventDetailPage';
import { api } from '@/api/client';
import toast from 'react-hot-toast';

vi.mock('@/api/client', () => ({
  api: {
    getEvent: vi.fn(),
    bookTickets: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

const renderWithId = (id = 'evt-1') => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/events/${id}`]} future={routerFuture}>
        <Routes>
          <Route path="/events/:id" element={<EventDetailPage />} />
          <Route path="/events" element={<div>Events List</div>} />
          <Route path="/bookings" element={<div>My Bookings List</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('EventDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays event details, updates ticket quantity and total price, and books tickets', async () => {
    vi.mocked(api.getEvent).mockResolvedValue({
      id: 'evt-1',
      code: 'CON01',
      name: 'Jazz Night',
      venue: 'Blue Note',
      category: 'CONCERT',
      startsAt: '2027-07-21T01:00:00Z',
      price: 50,
      totalSeats: 100,
      seatsAvailable: 10,
    });
    vi.mocked(api.bookTickets).mockResolvedValue({
      id: 'b-1',
      userId: 'u-1',
      eventId: 'evt-1',
      tickets: 2,
      ticketPriceCents: 5000,
      totalPriceCents: 10000,
      status: 'CONFIRMED',
      bookedAt: '2026-12-13T00:00:00Z',
    });

    renderWithId('evt-1');

    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getAllByText('$50.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('10 of 100 seats left')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Increase tickets'));
    expect(screen.getByText('$100.00')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Decrease tickets'));
    expect(screen.getAllByText('$50.00').length).toBeGreaterThanOrEqual(1);

    fireEvent.change(screen.getByLabelText('Number of Tickets'), { target: { value: '2' } });
    expect(screen.getByText('$100.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Book 2 Tickets/i }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Tickets booked successfully!');
    });
    expect(screen.getByText('View My Bookings')).toBeInTheDocument();
  });

  it('shows sold out, past event, and error states', async () => {
    vi.mocked(api.getEvent).mockResolvedValueOnce({
      id: 'evt-past',
      code: 'PAST1',
      name: 'Old Show',
      venue: 'Old Hall',
      category: 'THEATRE',
      startsAt: '2024-01-01T10:00:00Z',
      price: 25,
      totalSeats: 50,
      seatsAvailable: 0,
    });

    const { unmount } = renderWithId('evt-past');
    expect(await screen.findByText('Old Show')).toBeInTheDocument();
    expect(screen.getByText(/This event has already started/)).toBeInTheDocument();
    unmount();

    vi.mocked(api.getEvent).mockRejectedValueOnce(new Error('Not found'));
    renderWithId('missing');
    expect(await screen.findByText('Event Not Found')).toBeInTheDocument();
  });
});
