import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  CalendarIcon,
  MapPinIcon,
  TicketIcon,
  ArrowLeftIcon,
  XCircleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/Button';
import { api } from '@/api/client';
import { getCategoryStyle } from '@/utils/categoryTheme';
import toast from 'react-hot-toast';
import type { ApiError } from '@/types';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tickets, setTickets] = useState(1);
  const [justBooked, setJustBooked] = useState(false);

  const { data: event, isLoading, error } = useQuery({
    queryKey: ['event', id],
    queryFn: () => api.getEvent(id!),
    enabled: !!id,
  });

  const bookMutation = useMutation({
    mutationFn: (count: number) => api.bookTickets(id!, count),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      toast.success('Tickets booked successfully!');
      setTickets(1);
      setJustBooked(true);
    },
    onError: (err: ApiError) => {
      toast.error(err.response?.data?.error?.message || 'Failed to book tickets');
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto animate-pulse space-y-6">
        <div className="h-5 w-32 bg-stone-200 rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 bg-stone-200 rounded-3xl" />
          <div className="h-80 bg-stone-200 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 glass-surface rounded-3xl p-8">
        <XCircleIcon className="h-14 w-14 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-stone-900 mb-2">Event Not Found</h2>
        <p className="text-stone-500 text-sm mb-6">
          The event you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <Button onClick={() => navigate('/events')}>Back to Events</Button>
      </div>
    );
  }

  const isSoldOut = event.seatsAvailable === 0;
  const isPastEvent = new Date(event.startsAt) <= new Date();
  const canBook = !isSoldOut && !isPastEvent;
  const theme = getCategoryStyle(event.category);
  const eventDate = new Date(event.startsAt);
  const seatsTaken = Math.max(0, event.totalSeats - event.seatsAvailable);
  const percentRemaining =
    event.totalSeats > 0 ? Math.round((event.seatsAvailable / event.totalSeats) * 100) : 0;

  const handleBook = () => {
    if (canBook && tickets > 0) {
      bookMutation.mutate(tickets);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors"
      >
        <ArrowLeftIcon className="h-4 w-4 mr-1.5" />
        Back to Events
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Event Cover & Venue Details */}
        <div className="lg:col-span-2 glass-surface rounded-3xl overflow-hidden">
          <div className={`relative ${theme.coverBg} p-7 sm:p-9 text-white overflow-hidden`}>
            <div
              className="absolute -right-10 -bottom-14 w-56 h-56 rounded-full border border-white/15 pointer-events-none"
              style={{ boxShadow: `0 0 70px 15px ${theme.patternAccent}` }}
            />
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-sm border border-white/20">
                    {event.category}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg text-xs font-mono bg-black/30 text-white/90">
                    {event.code}
                  </span>
                </div>
                <h1
                  data-cy="event-detail-name"
                  className="text-3xl sm:text-4xl font-extrabold tracking-tight"
                >
                  {event.name}
                </h1>
              </div>

              <div className="px-3.5 py-2 rounded-2xl bg-white/90 text-center min-w-[60px] leading-none shadow-sm flex-shrink-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-primary-700">
                  {format(eventDate, 'MMM')}
                </span>
                <span className="block text-2xl font-extrabold text-stone-900 mt-0.5 font-display">
                  {format(eventDate, 'd')}
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-stone-50/90 border border-stone-200/70">
                <div className={`p-2.5 rounded-xl ${theme.iconBg}`}>
                  <CalendarIcon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                    Date & Time
                  </p>
                  <p data-cy="event-detail-date" className="text-sm font-semibold text-stone-900 mt-0.5">
                    {format(eventDate, "EEEE, MMMM d, yyyy 'at' h:mm a")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-stone-50/90 border border-stone-200/70">
                <div className={`p-2.5 rounded-xl ${theme.iconBg}`}>
                  <MapPinIcon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                    Venue
                  </p>
                  <p data-cy="event-detail-venue" className="text-sm font-semibold text-stone-900 mt-0.5">
                    {event.venue}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50/90 border border-stone-200/70">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <TicketIcon className="h-5 w-5 text-stone-500" />
                  <span className="text-sm font-semibold text-stone-800">Seat Availability</span>
                </div>
                <span data-cy="event-detail-availability" className="text-sm font-bold text-stone-900">
                  {event.seatsAvailable} of {event.totalSeats} seats left
                </span>
              </div>
              <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-600 rounded-full transition-all duration-500"
                  style={{ width: `${isSoldOut ? 0 : Math.max(4, percentRemaining)}%` }}
                />
              </div>
              <p className="text-xs text-stone-500 mt-2">{seatsTaken} tickets already reserved</p>
            </div>
          </div>
        </div>

        {/* Right: Sticky Frosted-Glass Checkout Card */}
        <div className="glass-surface rounded-3xl p-6 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between border-b border-stone-200/70 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                Price per ticket
              </p>
              <p data-cy="event-detail-price" className="text-3xl font-extrabold text-stone-900 mt-0.5">
                ${event.price.toFixed(2)}
              </p>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${theme.badge}`}>
              {canBook ? 'On Sale' : isSoldOut ? 'Sold Out' : 'Ended'}
            </span>
          </div>

          {justBooked && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
              <div className="flex items-start gap-2 text-emerald-800">
                <CheckCircleIcon className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm font-semibold">
                  Booking confirmed! Your tickets are ready.
                </span>
              </div>
              <Link to="/bookings" className="block">
                <Button size="sm" variant="secondary" className="w-full">
                  View My Bookings
                </Button>
              </Link>
            </div>
          )}

          {isPastEvent && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-medium">
              This event has already started. Booking is no longer available.
            </div>
          )}

          {isSoldOut && !isPastEvent && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
              This event is sold out.
            </div>
          )}

          {canBook && (
            <div className="space-y-4">
              <div>
                <label htmlFor="tickets" className="block text-sm font-medium text-stone-700 mb-2">
                  Number of Tickets
                </label>
                <div className="flex items-center justify-between gap-2 bg-white/80 border border-stone-200 rounded-2xl p-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    data-cy="decrease-tickets"
                    onClick={() => setTickets(Math.max(1, tickets - 1))}
                    disabled={tickets <= 1}
                    aria-label="Decrease tickets"
                  >
                    −
                  </Button>
                  <input
                    id="tickets"
                    type="number"
                    data-cy="ticket-quantity"
                    value={tickets}
                    onChange={(e) =>
                      setTickets(
                        Math.max(1, Math.min(parseInt(e.target.value, 10) || 1, event.seatsAvailable))
                      )
                    }
                    min={1}
                    max={event.seatsAvailable}
                    className="w-20 text-center text-lg font-bold bg-transparent focus:outline-none"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    data-cy="increase-tickets"
                    onClick={() => setTickets(Math.min(event.seatsAvailable, tickets + 1))}
                    disabled={tickets >= event.seatsAvailable}
                    aria-label="Increase tickets"
                  >
                    +
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200/70">
                <span className="text-sm font-medium text-stone-600">
                  Total ({tickets} × ${event.price.toFixed(2)})
                </span>
                <span
                  data-cy="total-price"
                  className="text-2xl font-extrabold text-stone-900"
                >
                  ${(event.price * tickets).toFixed(2)}
                </span>
              </div>

              <Button
                data-cy="book-button"
                onClick={handleBook}
                disabled={bookMutation.isPending}
                isLoading={bookMutation.isPending}
                size="lg"
                className="w-full"
              >
                Book {tickets} Ticket{tickets !== 1 ? 's' : ''}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
