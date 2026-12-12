import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { MagnifyingGlassIcon, FunnelIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { EventCard } from '../components/events/EventCard';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { api } from '../api/client';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'CONCERT', label: 'Concert' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'THEATRE', label: 'Theatre' },
];

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    venue: searchParams.get('venue') || '',
    category: searchParams.get('category') || '',
    dateFrom: searchParams.get('dateFrom') || '',
    dateTo: searchParams.get('dateTo') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    page: parseInt(searchParams.get('page') || '1'),
    limit: 10,
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Fetch events
  const { data, isLoading, error } = useQuery({
    queryKey: ['events', filters],
    queryFn: () => api.searchEvents(filters),
    placeholderData: (previousData) => previousData,
  });

  // Book tickets mutation
  const bookMutation = useMutation({
    mutationFn: ({ eventId, tickets }: { eventId: string; tickets: number }) =>
      api.bookTickets(eventId, tickets),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('Tickets booked successfully!');
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { error?: { message: string } } } };
      toast.error(error.response?.data?.error?.message || 'Failed to book tickets');
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        params.set(key, String(value));
      }
    });
    setSearchParams(params);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-4" />
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4" />
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-4" />
            <div className="h-4 bg-gray-200 rounded w-full mb-2" />
            <div className="h-4 bg-gray-200 rounded w-full mb-2" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Failed to load events. Please try again.</p>
        <Button
          onClick={() => queryClient.invalidateQueries({ queryKey: ['events'] })}
          className="mt-4"
        >
          Retry
        </Button>
      </div>
    );
  }

  const events = data?.data || [];
  const pagination = data?.pagination || {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Browse Events</h1>
        <p className="text-gray-600 mt-1">Find and book tickets for upcoming events</p>
      </div>

      {/* Search & Filters */}
      <form onSubmit={handleSearch} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
        {/* Basic search */}
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => handleFilterChange('q', e.target.value)}
              placeholder="Search events by name..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <div className="relative flex-1 sm:w-64">
            <Select
              label=""
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              options={CATEGORIES}
              className="appearance-none"
            />
            <FunnelIcon className="absolute right-3 top-10 h-5 w-5 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Advanced filters toggle */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
          className="mb-4"
        >
          {showAdvancedFilters ? 'Hide' : 'Show'} Advanced Filters
        </Button>

        {/* Advanced filters */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
            <Input
              label="Venue"
              placeholder="e.g., Madison Square Garden"
              value={filters.venue}
              onChange={(e) => handleFilterChange('venue', e.target.value)}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Date From"
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              />
              <Input
                label="Date To"
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Min Price ($)"
                type="number"
                min="0"
                step="0.01"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
              />
              <Input
                label="Max Price ($)"
                type="number"
                min="0"
                step="0.01"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Clear filters */}
        {hasActiveFilters && (
          <div className="flex justify-end mt-4">
            <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
              <XCircleIcon className="h-4 w-4 mr-1" />
              Clear All Filters
            </Button>
          </div>
        )}
      </form>

      {/* Events Grid */}
      {events.length === 0 ? (
        <div className="text-center py-16">
          <MagnifyingGlassIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No events found</h3>
          <p className="text-gray-500 mb-6">Try adjusting your search criteria</p>
          <Button onClick={clearFilters} variant="secondary">
            Clear Filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBook={(eventId) => bookMutation.mutate({ eventId, tickets: 1 })}
                isBooking={bookMutation.isPending}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handlePageChange(pagination.page - 1)}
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