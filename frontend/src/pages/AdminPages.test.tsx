import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminEventsPage } from './AdminEventsPage';
import { AdminEventFormPage } from './AdminEventFormPage';
import { api } from '@/api/client';
import toast from 'react-hot-toast';

vi.mock('@/api/client', () => ({
  api: {
    getEvents: vi.fn(),
    getEvent: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    deleteEvent: vi.fn(),
    addSeats: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

const renderRoute = (initialEntry: string) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]} future={routerFuture}>
        <Routes>
          <Route path="/admin/events" element={<AdminEventsPage />} />
          <Route path="/admin/events/new" element={<AdminEventFormPage />} />
          <Route path="/admin/events/:id/edit" element={<AdminEventFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('Admin Pages (AdminEventsPage & AdminEventFormPage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists events, adds seats via modal, and deletes an event', async () => {
    vi.mocked(api.getEvents).mockResolvedValue({
      data: [
        {
          id: 'e-1',
          code: 'ADM01',
          name: 'Admin Concert',
          venue: 'Grand Hall',
          category: 'CONCERT',
          startsAt: '2027-06-15T20:00:00Z',
          price: 99.99,
          totalSeats: 100,
          seatsAvailable: 80,
        },
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
    });
    vi.mocked(api.addSeats).mockResolvedValue({
      id: 'e-1',
      code: 'ADM01',
      name: 'Admin Concert',
      venue: 'Grand Hall',
      category: 'CONCERT',
      startsAt: '2027-06-15T20:00:00Z',
      price: 99.99,
      totalSeats: 110,
      seatsAvailable: 90,
    });
    vi.mocked(api.deleteEvent).mockResolvedValue(undefined);
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    renderRoute('/admin/events');

    expect(await screen.findByText('Admin Concert')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add Seats' }));
    fireEvent.change(screen.getByLabelText('Seats to Add'), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Add Seats' }));

    await waitFor(() => {
      expect(api.addSeats).toHaveBeenCalledWith('e-1', 10);
    });
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Seats added successfully');
    });

    fireEvent.click(screen.getByTitle('Delete event'));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Event deleted successfully');
    });
    confirmSpy.mockRestore();
  }, 15000);

  it('creates a new event on /admin/events/new', async () => {
    vi.mocked(api.createEvent).mockResolvedValue({
      id: 'e-new',
      code: 'NEW01',
      name: 'New Event',
      venue: 'Expo',
      category: 'CONFERENCE',
      startsAt: '2027-10-01T10:00:00Z',
      price: 49.5,
      totalSeats: 200,
      seatsAvailable: 200,
    });
    vi.mocked(api.getEvents).mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });

    renderRoute('/admin/events/new');

    fireEvent.change(screen.getByLabelText('Event Code'), { target: { value: 'new01' } });
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'CONFERENCE' } });
    fireEvent.change(screen.getByLabelText('Event Name'), { target: { value: 'New Event' } });
    fireEvent.change(screen.getByLabelText('Venue'), { target: { value: 'Expo' } });
    fireEvent.change(screen.getByLabelText('Date & Time'), { target: { value: '2027-10-01T10:00' } });
    fireEvent.change(screen.getByLabelText('Price ($)'), { target: { value: '49.5' } });
    fireEvent.change(screen.getByLabelText('Total Seats'), { target: { value: '200' } });

    fireEvent.click(screen.getByRole('button', { name: 'Create Event' }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Event created successfully');
    });
  });

  it('populates and updates an existing event on /admin/events/:id/edit', async () => {
    vi.mocked(api.getEvent).mockResolvedValue({
      id: 'e-1',
      code: 'ADM01',
      name: 'Admin Concert',
      venue: 'Grand Hall',
      category: 'CONCERT',
      startsAt: '2027-06-15T20:00:00Z',
      price: 99.99,
      totalSeats: 100,
      seatsAvailable: 80,
    });
    vi.mocked(api.updateEvent).mockResolvedValue({
      id: 'e-1',
      code: 'ADM01',
      name: 'Edited Concert',
      venue: 'Grand Hall',
      category: 'CONCERT',
      startsAt: '2027-06-15T20:00:00Z',
      price: 120,
      totalSeats: 100,
      seatsAvailable: 80,
    });
    vi.mocked(api.getEvents).mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });

    renderRoute('/admin/events/e-1/edit');

    expect(await screen.findByDisplayValue('Admin Concert')).toBeInTheDocument();
    expect(screen.getByText('Current Availability')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Event Name'), { target: { value: 'Edited Concert' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Event' }));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Event updated successfully');
    });
  });
});
