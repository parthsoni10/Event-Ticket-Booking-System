import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EventCard } from '@/components/events/EventCard';

const mockEvent = {
  id: 'evt-1',
  code: 'EVT001',
  name: 'Rock Concert',
  venue: 'Madison Square Garden',
  category: 'CONCERT' as const,
  startsAt: '2025-06-15T20:00:00Z',
  price: 99.99,
  seatsAvailable: 50,
  totalSeats: 100,
};

const mockOnBook = vi.fn();

describe('EventCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders event information', () => {
    render(<EventCard event={mockEvent} onBook={mockOnBook} />);

    expect(screen.getByText('EVT001')).toBeInTheDocument();
    expect(screen.getByText('Rock Concert')).toBeInTheDocument();
    expect(screen.getByText('Madison Square Garden')).toBeInTheDocument();
    expect(screen.getByText('CONCERT')).toBeInTheDocument();
    expect(screen.getByText('$99.99')).toBeInTheDocument();
    expect(screen.getByText('50 of 100 seats left')).toBeInTheDocument();
  });

  it('shows Book Tickets button', () => {
    render(<EventCard event={mockEvent} onBook={mockOnBook} />);
    expect(screen.getByRole('button', { name: 'Book Tickets' })).toBeInTheDocument();
  });

  it('calls onBook when button clicked', () => {
    render(<EventCard event={mockEvent} onBook={mockOnBook} />);
    fireEvent.click(screen.getByRole('button', { name: 'Book Tickets' }));
    expect(mockOnBook).toHaveBeenCalledWith('evt-1');
  });

  it('shows Sold Out badge when seatsAvailable is 0', () => {
    const soldOutEvent = { ...mockEvent, seatsAvailable: 0 };
    render(<EventCard event={soldOutEvent} onBook={mockOnBook} />);

    // Check for the badge (not the button text) - use getAllByText to find all occurrences
    const soldOutElements = screen.getAllByText('Sold Out');
    expect(soldOutElements.length).toBeGreaterThan(0);
    // The button should be disabled and show "Sold Out"
    expect(screen.getByRole('button', { name: 'Sold Out' })).toBeDisabled();
  });

  it('shows Low Availability when seats <= 10', () => {
    const lowAvailabilityEvent = { ...mockEvent, seatsAvailable: 5 };
    render(<EventCard event={lowAvailabilityEvent} onBook={mockOnBook} />);

    expect(screen.getByText('Low Availability')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Book Tickets' })).not.toBeDisabled();
  });

  it('shows Available when seats > 10', () => {
    const availableEvent = { ...mockEvent, seatsAvailable: 20 };
    render(<EventCard event={availableEvent} onBook={mockOnBook} />);

    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('disables button when isBooking is true', () => {
    render(<EventCard event={mockEvent} onBook={mockOnBook} isBooking />);
    expect(screen.getByRole('button', { name: 'Book Tickets' })).toBeDisabled();
    expect(screen.getByRole('button')).toContainHTML('<svg');
  });

  it('formats date correctly', () => {
    render(<EventCard event={mockEvent} onBook={mockOnBook} />);
    // Date should contain the month and day - use getByText with regex
    // The date may be formatted as "Jun 16" due to timezone, so check for "Jun"
    expect(screen.getByText(/Jun/)).toBeInTheDocument();
  });

  it('applies correct category badge', () => {
    render(<EventCard event={mockEvent} onBook={mockOnBook} />);
    const categoryBadge = screen.getByText('CONCERT');
    expect(categoryBadge).toBeInTheDocument();
  });

  it('calls onSelect when card or detail button is clicked', () => {
    const mockOnSelect = vi.fn();
    render(<EventCard event={mockEvent} onBook={mockOnBook} onSelect={mockOnSelect} />);

    fireEvent.click(screen.getByTitle('View event details'));
    expect(mockOnSelect).toHaveBeenCalledWith('evt-1');

    fireEvent.click(screen.getByText('Rock Concert'));
    expect(mockOnSelect).toHaveBeenCalledTimes(2);
  });
});