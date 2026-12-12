import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { 
  CalendarIcon, 
  MapPinIcon, 
  TicketIcon,
  ArrowLeftIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { Button } from '../components/ui/Button';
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

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tickets, setTickets] = useState(1);

  const { data: event, isLoading, error } = useQuery({
    queryKey: ['event', id],
    queryFn: () => api.getEvent(id!),
    enabled: !!id,
  });

  const bookMutation = useMutation({
    mutationFn: (tickets: number) => api.bookTickets(id!, tickets),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      toast.success('Tickets booked successfully!');
      setTickets(1);
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.error?.message || 'Failed to book tickets');
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="animate-pulse space-y-8">
          <div className="h-64 bg-gray-200 rounded-xl" />
          <div className="h-8 bg-gray-200 rounded w-3/4" />
          <div className="h-6 bg-gray-200 rounded w-1/2" />
          <div className="grid grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16">
        <XCircleIcon className="h-16 w-16 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Event Not Found</h2>
        <p className="text-gray-500 mb-6">The event you're looking for doesn't exist or has been removed.</p>
        <Button onClick={() => navigate('/events')}>Back to Events</Button>
      </div>
    );
  }

  const isSoldOut = event.seatsAvailable === 0;
  const isPastEvent = new Date(event.startsAt) < new Date();
  const canBook = !isSoldOut && !isPastEvent;

  const handleBook = () => {
    if (canBook && tickets > 0) {
      bookMutation.mutate(tickets);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back button */}
      <Link
        to="/events"
        className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeftIcon className="h-5 w-5 mr-1" />
        Back to Events
      </Link>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Event header */}
        <div className="p-6 sm:p-8 border-b border-gray-200">
          <div className="flex items-start justify-between mb-4">
            <div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-800 mb-3">
                {event.category}
              </span>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{event.name}</h1>
              <p className="text-gray-500 text-sm font-mono">Event Code: {event.code}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-gray-900">${event.price.toFixed(2)}</p>
              <p className="text-sm text-gray-500">per ticket</p>
            </div>
          </div>

          {/* Event details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start">
              <div className="p-2 rounded-lg bg-primary-100 text-primary-600">
                <CalendarIcon className="h-6 w-6" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Date & Time</p>
                <p className="text-gray-900">{format(new Date(event.startsAt), 'EEEE, MMMM d, yyyy \'at\' h:mm a')}</p>
              </div>
            </div>
            <div className="flex items-start">
              <div className="p-2 rounded-lg bg-primary-100 text-primary-600">
                <MapPinIcon className="h-6 w-6" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Venue</p>
                <p className="text-gray-900">{event.venue}</p>
              </div>
            </div>
            <div className="flex items-start">
              <div className="p-2 rounded-lg bg-primary-100 text-primary-600">
                <TicketIcon className="h-6 w-6" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Availability</p>
                <p className="text-gray-900">
                  {event.seatsAvailable} of {event.totalSeats} seats left
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Booking section */}
        <div className="p-6 sm:p-8 border-t border-gray-200 bg-gray-50">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Book Tickets</h2>
          
          {isPastEvent && (
            <div className="p-4 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-800">
              This event has already started. Booking is no longer available.
            </div>
          )}

          {isSoldOut && (
            <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-800">
              This event is sold out.
            </div>
          )}

          {canBook && (
            <div className="space-y-4">
              <div>
                <label htmlFor="tickets" className="block text-sm font-medium text-gray-700 mb-2">
                  Number of Tickets
                </label>
                <div className="flex items-center gap-4">
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => setTickets(Math.max(1, tickets - 1))}
                    disabled={tickets <= 1}
                    aria-label="Decrease tickets"
                  >
                    −
                  </Button>
                  <input
                    id="tickets"
                    type="number"
                    value={tickets}
                    onChange={(e) => setTickets(Math.max(1, Math.min(parseInt(e.target.value) || 1, event.seatsAvailable)))}
                    min={1}
                    max={event.seatsAvailable}
                    className="w-24 text-center text-lg font-medium border border-gray-300 rounded-lg py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => setTickets(Math.min(event.seatsAvailable, tickets + 1))}
                    disabled={tickets >= event.seatsAvailable}
                    aria-label="Increase tickets"
                  >
                    +
                  </Button>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  Maximum {event.seatsAvailable} ticket{event.seatsAvailable !== 1 ? 's' : ''} available
                </p>
              </div>

              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200">
                <div>
                  <p className="text-sm text-gray-500">Price per ticket</p>
                  <p className="text-lg font-semibold text-gray-900">${event.price.toFixed(2)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Total</p>
                  <p className="text-2xl font-bold text-primary-600">${(event.price * tickets).toFixed(2)}</p>
                </div>
              </div>

              <Button
                onClick={handleBook}
                disabled={bookMutation.isPending}
                isLoading={bookMutation.isPending}
                size="lg"
                className="w-full"
              >
                Book {tickets} Ticket{tickets !== 1 ? 's' : ''} for ${(event.price * tickets).toFixed(2)}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}