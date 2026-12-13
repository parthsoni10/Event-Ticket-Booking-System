import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  CalendarIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  PlusCircleIcon,
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent } from '@/components/ui/Card';
import { api } from '@/api/client';
import { getCategoryStyle } from '@/utils/categoryTheme';
import toast from 'react-hot-toast';
import type { ApiError, EventItem } from '@/types';

export function AdminEventsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const limit = 10;
  const [addSeatsEvent, setAddSeatsEvent] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('10');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['adminEvents', page],
    queryFn: () => api.getEvents({ page, limit, includePast: true }),
  });

  const deleteMutation = useMutation({
    mutationFn: (eventId: string) => api.deleteEvent(eventId),
    onMutate: (eventId) => {
      setDeletingId(eventId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Event deleted successfully');
    },
    onError: (err: ApiError) => {
      toast.error(err.response?.data?.error?.message || 'Failed to delete event');
    },
    onSettled: () => {
      setDeletingId(null);
    },
  });

  const addSeatsMutation = useMutation({
    mutationFn: ({ eventId, seats }: { eventId: string; seats: number }) =>
      api.addSeats(eventId, seats),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      if (addSeatsEvent) {
        queryClient.invalidateQueries({ queryKey: ['event', addSeatsEvent.id] });
      }
      toast.success('Seats added successfully');
      setAddSeatsEvent(null);
      setSeatsToAdd('10');
    },
    onError: (err: ApiError) => {
      toast.error(err.response?.data?.error?.message || 'Failed to add seats');
    },
  });

  const handleDelete = (eventId: string, eventName: string) => {
    if (
      window.confirm(
        `Are you sure you want to delete "${eventName}"? This action cannot be undone.`
      )
    ) {
      deleteMutation.mutate(eventId);
    }
  };

  const handleConfirmAddSeats = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addSeatsEvent) return;
    const count = parseInt(seatsToAdd, 10);
    if (!Number.isInteger(count) || count < 1) {
      toast.error('Please enter at least 1 seat');
      return;
    }
    addSeatsMutation.mutate({ eventId: addSeatsEvent.id, seats: count });
  };

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl bg-stone-200/70 animate-pulse" />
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
        <p className="text-stone-700 font-medium mb-4">Failed to load events. Please try again.</p>
        <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['adminEvents'] })}>
          Retry
        </Button>
      </div>
    );
  }

  const events: EventItem[] = data?.data || [];
  const pagination = data?.pagination || {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  };

  const totalSeats = events.reduce((acc, e) => acc + e.totalSeats, 0);
  const bookedSeats = events.reduce((acc, e) => acc + (e.totalSeats - e.seatsAvailable), 0);

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 mb-1.5">
            Organizer Console
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900">
            Manage Events
          </h1>
          <p className="text-stone-600 mt-1 text-sm sm:text-base">
            Create, edit, expand seating capacity, or remove events
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-2xl glass-pill">
            <span className="text-base font-extrabold text-stone-900 mr-1.5">
              {pagination.total}
            </span>
            <span className="text-xs font-medium text-stone-600">Events</span>
          </div>
          <div className="px-4 py-2 rounded-2xl glass-pill">
            <span className="text-base font-extrabold text-stone-900 mr-1.5">
              {bookedSeats}/{totalSeats}
            </span>
            <span className="text-xs font-medium text-stone-600">Booked</span>
          </div>
          <Link to="/admin/events/new">
            <Button size="lg">
              <PlusIcon className="h-5 w-5 mr-2" />
              Create Event
            </Button>
          </Link>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-16 glass-surface rounded-3xl px-6">
          <ExclamationTriangleIcon className="h-12 w-12 text-stone-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-stone-900 mb-1">No events yet</h3>
          <p className="text-stone-500 text-sm mb-6">
            Create your first event to start selling tickets
          </p>
          <Link to="/admin/events/new">
            <Button>Create Event</Button>
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {events.map((event) => {
              const isSoldOut = event.seatsAvailable === 0;
              const isPastEvent = new Date(event.startsAt) <= new Date();
              const theme = getCategoryStyle(event.category);
              const eventDate = new Date(event.startsAt);

              return (
                <div
                  key={event.id}
                  data-cy="event-row"
                  className="glass-surface rounded-2xl p-5 sm:p-6 hover:shadow-glass transition-all"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <div className="px-3 py-2 rounded-xl bg-stone-100 border border-stone-200/80 text-center min-w-[54px] leading-none flex-shrink-0">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-primary-700">
                          {format(eventDate, 'MMM')}
                        </span>
                        <span className="block text-xl font-extrabold text-stone-900 mt-0.5 font-display">
                          {format(eventDate, 'd')}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-bold text-stone-900 truncate">
                            {event.name}
                          </h3>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${theme.badge}`}
                          >
                            {event.category}
                          </span>
                          <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-stone-100 text-stone-600">
                            {event.code}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2 text-sm text-stone-600">
                          <span className="flex items-center">
                            <CalendarIcon className="h-4 w-4 mr-1.5 text-stone-400" />
                            {format(eventDate, "MMM d, yyyy 'at' h:mm a")}
                          </span>
                          <span className="flex items-center">
                            <MapPinIcon className="h-4 w-4 mr-1.5 text-stone-400" />
                            {event.venue}
                          </span>
                          <span className="flex items-center font-semibold text-stone-900">
                            <CurrencyDollarIcon className="h-4 w-4 mr-1 text-emerald-600" />
                            ${event.price.toFixed(2)}
                          </span>
                          <span className="flex items-center font-medium">
                            <UserGroupIcon className="h-4 w-4 mr-1.5 text-stone-400" />
                            {event.seatsAvailable}/{event.totalSeats} seats left
                          </span>
                          {isSoldOut && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 ring-1 ring-red-200/80">
                              <XCircleIcon className="h-3.5 w-3.5 mr-1" />
                              Sold Out
                            </span>
                          )}
                          {isPastEvent && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-200 text-stone-700">
                              Past Event
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-stone-200/70">
                      <Button
                        variant="secondary"
                        size="sm"
                        data-cy="add-seats-button"
                        onClick={() => {
                          setAddSeatsEvent(event);
                          setSeatsToAdd('10');
                        }}
                        title="Add seats"
                      >
                        <PlusCircleIcon className="h-4 w-4 mr-1.5 text-primary-600" />
                        Add Seats
                      </Button>
                      <Link to={`/admin/events/${event.id}/edit`}>
                        <Button variant="secondary" size="sm" data-cy="edit-button" title="Edit event">
                          <PencilIcon className="h-4 w-4 mr-1.5" />
                          Edit
                        </Button>
                      </Link>
                      <Button
                        variant="danger"
                        size="sm"
                        data-cy="delete-button"
                        onClick={() => handleDelete(event.id, event.name)}
                        isLoading={deleteMutation.isPending && deletingId === event.id}
                        disabled={deleteMutation.isPending}
                        title="Delete event"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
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

      {/* Add Seats Frosted Glass Modal */}
      {addSeatsEvent && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-stone-950/40 backdrop-blur-sm transition-opacity"
              onClick={() => setAddSeatsEvent(null)}
            />
            <div className="relative glass-surface bg-white/90 rounded-3xl shadow-2xl w-full max-w-md p-6 sm:p-8 z-10">
              <h3 className="text-xl font-bold text-stone-900">Add Seats</h3>
              <p className="text-sm text-stone-600 mt-1">
                Increase ticket capacity for{' '}
                <span className="font-semibold text-stone-900">{addSeatsEvent.name}</span>.
              </p>
              <p className="text-xs text-stone-500 mt-1">
                Current capacity: {addSeatsEvent.seatsAvailable} available /{' '}
                {addSeatsEvent.totalSeats} total
              </p>

              <form onSubmit={handleConfirmAddSeats} className="mt-5 space-y-5">
                <Input
                  label="Seats to Add"
                  type="number"
                  min={1}
                  step={1}
                  data-cy="add-seats-input"
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                />
                <div className="flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setAddSeatsEvent(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    data-cy="confirm-add-seats-button"
                    isLoading={addSeatsMutation.isPending}
                  >
                    Confirm Add Seats
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
