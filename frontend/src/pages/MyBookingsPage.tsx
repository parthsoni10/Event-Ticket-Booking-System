import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  CalendarIcon,
  MapPinIcon,
  TicketIcon,
  XCircleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { api } from '@/api/client';
import { getCategoryStyle } from '@/utils/categoryTheme';
import toast from 'react-hot-toast';
import type { ApiError, BookingItem } from '@/types';

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CONFIRMED' | 'CANCELLED'>('ALL');
  const limit = 10;

  const { data, isLoading, error } = useQuery({
    queryKey: ['bookings', page],
    queryFn: () => api.getMyBookings({ page, limit }),
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => api.cancelBooking(bookingId),
    onMutate: (bookingId) => {
      setCancellingId(bookingId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      toast.success('Booking cancelled successfully');
    },
    onError: (err: ApiError) => {
      toast.error(err.response?.data?.error?.message || 'Failed to cancel booking');
    },
    onSettled: () => {
      setCancellingId(null);
    },
  });

  const handleCancel = (bookingId: string) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      cancelMutation.mutate(bookingId);
    }
  };

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-20 rounded-2xl bg-stone-200/70 animate-pulse" />
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 bg-stone-200 rounded-2xl" />
                <div className="flex-1 space-y-3">
                  <div className="h-5 bg-stone-200 rounded w-1/2" />
                  <div className="h-4 bg-stone-200 rounded w-1/3" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto text-center py-14 glass-surface rounded-3xl p-8">
        <XCircleIcon className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-stone-900 mb-1">Unable to load bookings</h3>
        <p className="text-sm text-stone-500 mb-6">Failed to load bookings. Please try again.</p>
        <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['bookings'] })}>
          Retry
        </Button>
      </div>
    );
  }

  const allBookings: BookingItem[] = data?.data || [];
  const bookings =
    statusFilter === 'ALL'
      ? allBookings
      : allBookings.filter((b) => b.status === statusFilter);

  const pagination = data?.pagination || {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  };

  const confirmedCount = allBookings.filter((b) => b.status === 'CONFIRMED').length;
  const totalTickets = allBookings
    .filter((b) => b.status === 'CONFIRMED')
    .reduce((sum, b) => sum + b.tickets, 0);

  return (
    <div className="space-y-7">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-700 mb-1.5">
            Ticket Wallet
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900">
            My Bookings
          </h1>
          <p className="text-stone-600 mt-1 text-sm sm:text-base">
            Your confirmed passes, receipts, and upcoming event schedule
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-4 py-2 rounded-2xl glass-pill text-center">
            <span className="text-lg font-extrabold text-stone-900 mr-1.5">{confirmedCount}</span>
            <span className="text-xs font-medium text-stone-600">Confirmed</span>
          </div>
          <div className="px-4 py-2 rounded-2xl glass-pill text-center">
            <span className="text-lg font-extrabold text-stone-900 mr-1.5">{totalTickets}</span>
            <span className="text-xs font-medium text-stone-600">Active Tickets</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      {allBookings.length > 0 && (
        <div className="flex items-center gap-2">
          {(['ALL', 'CONFIRMED', 'CANCELLED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                statusFilter === tab
                  ? 'bg-stone-900 text-white shadow-sm'
                  : 'glass-pill text-stone-700 hover:bg-white'
              }`}
            >
              {tab === 'ALL' ? 'All Bookings' : tab === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
            </button>
          ))}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="text-center py-16 glass-surface rounded-3xl px-6">
          <div className="h-14 w-14 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto mb-4">
            <TicketIcon className="h-7 w-7 text-stone-400" />
          </div>
          <h3 className="text-lg font-bold text-stone-900 mb-1">No bookings yet</h3>
          <p className="text-stone-500 text-sm mb-6">
            Start exploring events and book your first tickets!
          </p>
          <Button onClick={() => navigate('/events')}>Browse Events</Button>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {bookings.map((booking) => {
              const event = booking.event;
              const isCancelled = booking.status === 'CANCELLED';
              const isPastEvent = event ? new Date(event.startsAt) <= new Date() : false;
              const canCancel = !isCancelled && !isPastEvent;
              const theme = getCategoryStyle(event?.category);
              const eventDate = event ? new Date(event.startsAt) : null;

              return (
                <div
                  key={booking.id}
                  data-cy="booking-card"
                  className={`relative glass-surface rounded-2xl overflow-hidden transition-all duration-200 ${
                    isCancelled ? 'opacity-65' : 'hover:shadow-glass'
                  }`}
                >
                  <div className="flex flex-col md:flex-row">
                    {/* Left Date Stub */}
                    <div
                      className={`md:w-32 p-5 flex md:flex-col items-center justify-between md:justify-center text-center border-b md:border-b-0 md:border-r border-dashed border-stone-300/80 ${
                        isCancelled ? 'bg-stone-100/70' : 'bg-stone-50/80'
                      }`}
                    >
                      {eventDate ? (
                        <>
                          <span className="text-xs font-bold uppercase tracking-widest text-primary-700">
                            {format(eventDate, 'MMM yyyy')}
                          </span>
                          <span className="text-3xl font-extrabold text-stone-900 font-display my-0.5">
                            {format(eventDate, 'd')}
                          </span>
                          <span className="text-xs font-medium text-stone-500">
                            {format(eventDate, 'h:mm a')}
                          </span>
                        </>
                      ) : (
                        <TicketIcon className="h-8 w-8 text-stone-400" />
                      )}
                    </div>

                    {/* Main Ticket Body */}
                    <div className="flex-1 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                      <div className="min-w-0 space-y-2">
                        {event ? (
                          <>
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${theme.badge}`}
                              >
                                {event.category}
                              </span>
                              <span className="text-xs text-stone-400">
                                Booked {format(new Date(booking.bookedAt), 'MMM d, yyyy')}
                              </span>
                            </div>
                            <Link
                              to={`/events/${event.id}`}
                              data-cy="booking-event-name"
                              className="block text-xl font-bold text-stone-900 hover:text-primary-700 transition-colors truncate"
                            >
                              {event.name}
                            </Link>
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-stone-600">
                              <span data-cy="booking-date" className="flex items-center">
                                <CalendarIcon className="h-4 w-4 mr-1.5 text-stone-400" />
                                {format(new Date(event.startsAt), "MMM d, yyyy 'at' h:mm a")}
                              </span>
                              <span data-cy="booking-venue" className="flex items-center">
                                <MapPinIcon className="h-4 w-4 mr-1.5 text-stone-400" />
                                {event.venue}
                              </span>
                            </div>
                          </>
                        ) : (
                          <p className="text-stone-500 font-medium">Event details unavailable</p>
                        )}
                      </div>

                      {/* Right Receipt & Status */}
                      <div className="flex flex-wrap items-center gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-stone-200/70">
                        <div>
                          <p className="text-xs font-medium text-stone-400">Tickets</p>
                          <p
                            data-cy="booking-tickets"
                            className="text-xl font-extrabold text-stone-900"
                          >
                            {booking.tickets}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-stone-400">Total</p>
                          <p
                            data-cy="booking-total"
                            className="text-xl font-extrabold text-stone-900"
                          >
                            ${(booking.totalPriceCents / 100).toFixed(2)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 ml-auto lg:ml-0">
                          {isCancelled ? (
                            <span
                              data-cy="booking-status"
                              className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 ring-1 ring-red-200/80"
                            >
                              <XCircleIcon className="h-4 w-4 mr-1" />
                              Cancelled
                            </span>
                          ) : (
                            <span
                              data-cy="booking-status"
                              className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                            >
                              <CheckCircleIcon className="h-4 w-4 mr-1" />
                              Confirmed
                            </span>
                          )}
                          {canCancel && (
                            <Button
                              variant="danger"
                              size="sm"
                              data-cy="cancel-button"
                              onClick={() => handleCancel(booking.id)}
                              isLoading={cancelMutation.isPending && cancellingId === booking.id}
                              disabled={cancelMutation.isPending}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage(pagination.page - 1)}
                disabled={!pagination.hasPrev}
              >
                Previous
              </Button>
              <span className="text-sm font-medium text-stone-600 px-2">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage(pagination.page + 1)}
                disabled={!pagination.hasNext}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
