import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  XCircleIcon,
  AdjustmentsHorizontalIcon,
} from '@heroicons/react/24/outline';
import { EventCard } from '@/components/events/EventCard';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { api } from '@/api/client';
import toast from 'react-hot-toast';
import type { ApiError, EventItem } from '@/types';

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'CONCERT', label: 'Concert' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'THEATRE', label: 'Theatre' },
];

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [bookingEventId, setBookingEventId] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    venue: searchParams.get('venue') || '',
    category: searchParams.get('category') || '',
    dateFrom: searchParams.get('dateFrom') || '',
    dateTo: searchParams.get('dateTo') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    includePast: false,
    page: parseInt(searchParams.get('page') || '1', 10) || 1,
    limit: 10,
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['events', filters],
    queryFn: () => api.searchEvents(filters),
    placeholderData: (previousData) => previousData,
  });

  const bookMutation = useMutation({
    mutationFn: ({ eventId, tickets }: { eventId: string; tickets: number }) =>
      api.bookTickets(eventId, tickets),
    onMutate: ({ eventId }) => {
      setBookingEventId(eventId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('Tickets booked successfully!');
    },
    onError: (err: unknown) => {
      const apiErr = err as ApiError;
      toast.error(apiErr.response?.data?.error?.message || 'Failed to book tickets');
    },
    onSettled: () => {
      setBookingEventId(null);
    },
  });

  const syncUrlParams = (nextFilters: typeof filters) => {
    const params = new URLSearchParams();
    Object.entries(nextFilters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined && key !== 'limit' && key !== 'includePast') {
        params.set(key, String(value));
      }
    });
    setSearchParams(params);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    syncUrlParams(filters);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    const next = { ...filters, page: newPage };
    setFilters(next);
    syncUrlParams(next);
  };

  const clearFilters = () => {
    const clearedFilters = {
      q: '',
      venue: '',
      category: '',
      dateFrom: '',
      dateTo: '',
      minPrice: '',
      maxPrice: '',
      includePast: false,
      page: 1,
      limit: 10,
    };
    setFilters(clearedFilters);
    setSearchParams({});
  };

  const hasActiveFilters =
    filters.q ||
    filters.venue ||
    filters.category ||
    filters.dateFrom ||
    filters.dateTo ||
    filters.minPrice ||
    filters.maxPrice;

  if (isLoading && !data) {
    return (
      <div className="space-y-8">
        <div className="h-24 rounded-2xl bg-stone-200/70 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="glass-surface rounded-2xl overflow-hidden animate-pulse">
              <div className="h-36 bg-stone-200" />
              <div className="p-6 space-y-3">
                <div className="h-5 bg-stone-200 rounded w-3/4" />
                <div className="h-4 bg-stone-200 rounded w-1/2" />
                <div className="h-10 bg-stone-200 rounded-xl w-full mt-4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto text-center py-16 glass-surface rounded-3xl p-8">
        <XCircleIcon className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-stone-900 mb-1">Unable to load events</h3>
        <p className="text-sm text-stone-500 mb-6">Failed to load events. Please try again.</p>
        <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['events'] })}>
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

  return (
    <div className="space-y-7">
      {/* Editorial Page Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-700 mb-1.5">
            Live Marketplace
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900">
            Browse Events
          </h1>
          <p className="text-stone-600 mt-1 text-sm sm:text-base">
            Find and book tickets for upcoming events
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-pill self-start md:self-auto">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="text-sm font-semibold text-stone-800">
            {pagination.total} {pagination.total === 1 ? 'event' : 'events'} available
          </span>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {CATEGORIES.map((cat) => {
          const active = filters.category === cat.value;
          return (
            <button
              key={cat.value || 'ALL'}
              type="button"
              onClick={() => handleFilterChange('category', cat.value)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                active
                  ? 'bg-stone-900 text-white shadow-sm'
                  : 'glass-pill text-stone-700 hover:bg-white hover:text-stone-900'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Frosted Glass Search & Filters Bar */}
      <form onSubmit={handleSearch} className="glass-surface rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400" />
            <input
              type="text"
              data-cy="search-input"
              value={filters.q}
              onChange={(e) => handleFilterChange('q', e.target.value)}
              placeholder="Search events by name..."
              className="w-full pl-11 pr-4 py-2.5 border border-stone-200/90 rounded-xl bg-white/90 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-600 transition-all"
            />
          </div>
          <div className="relative sm:w-60">
            <Select
              label=""
              data-cy="category-select"
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              options={CATEGORIES}
              className="appearance-none pr-10"
            />
            <FunnelIcon className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400 pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className="text-stone-600"
          >
            <AdjustmentsHorizontalIcon className="h-4 w-4 mr-1.5" />
            {showAdvancedFilters ? 'Hide' : 'Show'} Advanced Filters
          </Button>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-red-600 hover:bg-red-50"
            >
              <XCircleIcon className="h-4 w-4 mr-1" />
              Clear All Filters
            </Button>
          )}
        </div>

        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t border-stone-200/70">
            <Input
              label="Venue"
              data-cy="venue-input"
              placeholder="e.g., Madison Square Garden"
              value={filters.venue}
              onChange={(e) => handleFilterChange('venue', e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Date From"
                type="date"
                data-cy="date-from-input"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              />
              <Input
                label="Date To"
                type="date"
                data-cy="date-to-input"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Min Price ($)"
                type="number"
                min="0"
                step="0.01"
                data-cy="min-price-input"
                placeholder="0"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
              />
              <Input
                label="Max Price ($)"
                type="number"
                min="0"
                step="0.01"
                data-cy="max-price-input"
                placeholder="500"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
              />
            </div>
          </div>
        )}
      </form>

      {/* Events Grid */}
      {events.length === 0 ? (
        <div className="text-center py-16 glass-surface rounded-3xl px-6">
          <div className="h-14 w-14 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto mb-4">
            <MagnifyingGlassIcon className="h-7 w-7 text-stone-400" />
          </div>
          <h3 className="text-lg font-bold text-stone-900 mb-1">No events found</h3>
          <p className="text-stone-500 text-sm mb-6">Try adjusting your search criteria</p>
          <Button onClick={clearFilters} variant="secondary">
            Clear Filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onSelect={(eventId) => navigate(`/events/${eventId}`)}
                onBook={(eventId) => bookMutation.mutate({ eventId, tickets: 1 })}
                isBooking={bookMutation.isPending && bookingEventId === event.id}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handlePageChange(pagination.page - 1)}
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
                onClick={() => handlePageChange(pagination.page + 1)}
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
