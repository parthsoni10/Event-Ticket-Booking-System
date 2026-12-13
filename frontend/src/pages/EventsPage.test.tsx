import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { EventsPage } from '@/pages/EventsPage';
import { AuthProvider } from '@/context/AuthContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/api/client';

// Mock the API client
vi.mock('@/api/client', () => ({
  api: {
    searchEvents: vi.fn(),
    bookTickets: vi.fn(),
  },
}));

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockSearchEvents = vi.mocked(api.searchEvents);
const mockBookTickets = vi.mocked(api.bookTickets);

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <AuthProvider>
          {children}
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('EventsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchEvents.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });
    mockBookTickets.mockResolvedValue({
      id: 'booking-1',
      userId: 'user-1',
      eventId: '1',
      tickets: 1,
      ticketPriceCents: 9999,
      totalPriceCents: 9999,
      status: 'CONFIRMED',
      bookedAt: '2025-01-01T00:00:00Z',
    });
  });

  it('renders page title', async () => {
    render(<EventsPage />, { wrapper: createWrapper() });
    
    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.getByText('Browse Events')).toBeInTheDocument();
    });
    
    expect(screen.getByText('Find and book tickets for upcoming events')).toBeInTheDocument();
  });

  it('displays events when loaded', async () => {
    const mockEvents = [
      {
        id: '1',
        code: 'EVT001',
        name: 'Rock Concert',
        venue: 'Madison Square Garden',
        category: 'CONCERT' as const,
        startsAt: '2025-06-15T20:00:00Z',
        price: 99.99,
        seatsAvailable: 50,
        totalSeats: 100,
      },
    ];

    mockSearchEvents.mockResolvedValue({
      data: mockEvents,
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText('Rock Concert')).toBeInTheDocument();
    });
    expect(screen.getByText('Madison Square Garden')).toBeInTheDocument();
    expect(screen.getByText('$99.99')).toBeInTheDocument();
  });

  it('shows empty state when no events', async () => {
    mockSearchEvents.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText('No events found')).toBeInTheDocument();
    });
    expect(screen.getByText('Try adjusting your search criteria')).toBeInTheDocument();
  });

  it('searches by name', async () => {
    mockSearchEvents.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    const searchInput = await screen.findByPlaceholderText('Search events by name...');
    fireEvent.change(searchInput, { target: { value: 'rock' } });

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ q: 'rock', page: 1 })
      );
    });
  });

  it('filters by category', async () => {
    mockSearchEvents.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    const categorySelect = await screen.findByRole('combobox');
    fireEvent.change(categorySelect, { target: { value: 'CONCERT' } });

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'CONCERT', page: 1 })
      );
    });
  });

  it('toggles advanced filters', async () => {
    mockSearchEvents.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText('Show Advanced Filters')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Show Advanced Filters'));

    await waitFor(() => {
      expect(screen.getByText('Hide Advanced Filters')).toBeInTheDocument();
    });
    expect(screen.getByLabelText('Venue')).toBeInTheDocument();
    expect(screen.getByLabelText('Date From')).toBeInTheDocument();
    expect(screen.getByLabelText('Date To')).toBeInTheDocument();
    expect(screen.getByLabelText('Min Price ($)')).toBeInTheDocument();
    expect(screen.getByLabelText('Max Price ($)')).toBeInTheDocument();
  });

  it('shows clear filters button when filters active', async () => {
    mockSearchEvents.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    const searchInput = await screen.findByPlaceholderText('Search events by name...');
    fireEvent.change(searchInput, { target: { value: 'test' } });

    await waitFor(() => {
      expect(screen.getByText('Clear All Filters')).toBeInTheDocument();
    });
  });
});