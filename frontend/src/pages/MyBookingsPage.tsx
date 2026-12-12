import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { 
  CalendarIcon, 
  MapPinIcon, 
  TicketIcon,
  XCircleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { api } from '../api/client';
import toast from 'react-hot-toast';

// Error response type
type ApiError = {
  response?: {
    data?: {
      error?: {
        message: string;
      };
    };
  };
};

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data, isLoading, error } = useQuery({
    queryKey: ['bookings', page],
    queryFn: () => api.getMyBookings({ page, limit }),
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => api.cancelBooking(bookingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Booking cancelled successfully');
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.error?.message || 'Failed to cancel booking');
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
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 bg-gray-200 rounded-lg" />
                <div className="flex-1 space-y-3">
                  <div className="h-6 bg-gray-200 rounded w-1/2" />
                  <div className="h-4 bg-gray-200 rounded w-1/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/4" />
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
      <div className="text-center py-12">
        <p className="text-red-600">Failed to load bookings. Please try again.</p>
        <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['bookings'] })} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  const bookings = data?.data || [];
  const pagination = data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false };

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Bookings</h1>

      {bookings.length === 0 ? (
        <div className="text-center py-16">
          <TicketIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No bookings yet</h3>
          <p className="text-gray-500 mb-6">Start exploring events and book your first tickets!</p>
          <Button onClick={() => window.location.href = '/events'}>Browse Events</Button>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {bookings.map((booking) => {
              const event = booking.event;
              const isCancelled = booking.status === 'CANCELLED';
              const isPastEvent = event && new Date(event.startsAt) < new Date();
              const canCancel = !isCancelled && !isPastEvent;

              return (
                <Card key={booking.id} className={isCancelled ? 'opacity-60' : ''}>
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      {/* Event info */}
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className="p-3 rounded-lg bg-primary-100 text-primary-600 flex-shrink-0">
                          <TicketIcon className="h-8 w-8" />
                        </div>
                        <div className="min-w-0">
                          {event ? (
                            <>
                              <h3 className="text-lg font-semibold text-gray-900 truncate">{event.name}</h3>
                              <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-600">
                                <span className="flex items-center">
                                  <CalendarIcon className="h-4 w-4 mr-1" />
                                  {format(new Date(event.startsAt), 'MMM d, yyyy \'at\' h:mm a')}
                                </span>
                                <span className="flex items-center">
                                  <MapPinIcon className="h-4 w-4 mr-1" />
                                  {event.venue}
                                </span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                                  {event.category}
                                </span>
                              </div>
                            </>
                          ) : (
                            <p className="text-gray-500">Event details unavailable</p>
                          )}
                        </div>
                      </div>

                      {/* Booking details */}
                      <div className="flex items-center gap-6 md:w-auto">
                        <div className="text-center md:text-left">
                          <p className="text-sm text-gray-500">Tickets</p>
                          <p className="text-2xl font-bold text-gray-900">{booking.tickets}</p>
                        </div>
                        <div className="text-center md:text-left">
                          <p className="text-sm text-gray-500">Total</p>
                          <p className="text-2xl font-bold text-gray-900">${(booking.totalPriceCents / 100).toFixed(2)}</p>
                        </div>
                        <div className="text-center md:text-left">
                          <p className="text-sm text-gray-500">Booked</p>
                          <p className="text-sm text-gray-900">{format(new Date(booking.bookedAt), 'MMM d, yyyy')}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {isCancelled ? (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                              <XCircleIcon className="h-4 w-4 mr-1" />
                              Cancelled
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                              <CheckCircleIcon className="h-4 w-4 mr-1" />
                              Confirmed
                            </span>
                          )}
                          {canCancel && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleCancel(booking.id)}
                              disabled={cancelMutation.isPending}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage(pagination.page - 1)}
                disabled={!pagination.hasPrev}
              >
                Previous
              </Button>
              <span className="text-sm text-gray-600">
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