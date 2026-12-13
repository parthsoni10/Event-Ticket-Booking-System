import { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { CardHeader, CardTitle, CardFooter } from '@/components/ui/Card';
import { api } from '@/api/client';
import toast from 'react-hot-toast';
import type { ApiError, EventCategory } from '@/types';

const eventFormSchema = z.object({
  code: z.string().trim().min(1, 'Code is required').max(20),
  name: z.string().trim().min(1, 'Name is required').max(200),
  venue: z.string().trim().min(1, 'Venue is required').max(200),
  category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']),
  startsAt: z
    .string()
    .min(1, 'Date is required')
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Please enter a valid date and time'),
  price: z.coerce.number().min(0, 'Price must be non-negative'),
  totalSeats: z.coerce.number().int().min(1, 'Total seats must be at least 1'),
});

type EventFormData = z.infer<typeof eventFormSchema>;

interface AdminEventFormPageProps {
  onClose?: () => void;
  onSuccess?: () => void;
}

const CATEGORIES = [
  { value: 'CONCERT', label: 'Concert' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'THEATRE', label: 'Theatre' },
];

function toDateTimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

export function AdminEventFormPage({ onClose, onSuccess }: AdminEventFormPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditing = !!id;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<EventFormData>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      code: '',
      name: '',
      venue: '',
      category: 'CONCERT',
      startsAt: '',
      price: 0,
      totalSeats: 100,
    },
  });

  const {
    data: event,
    isLoading: isLoadingEvent,
    error: fetchError,
  } = useQuery({
    queryKey: ['event', id],
    queryFn: () => api.getEvent(id!),
    enabled: isEditing,
  });

  useEffect(() => {
    if (event) {
      reset({
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category as EventCategory,
        startsAt: toDateTimeLocalValue(event.startsAt),
        price: event.price,
        totalSeats: event.totalSeats,
      });
    }
  }, [event, reset]);

  const createMutation = useMutation({
    mutationFn: (payload: {
      code: string;
      name: string;
      venue: string;
      category: EventCategory;
      startsAt: string;
      price: number;
      totalSeats: number;
    }) => api.createEvent(payload),
    onSuccess: () => {
      toast.success('Event created successfully');
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      onSuccess?.();
      if (!onClose) navigate('/admin/events');
    },
    onError: (err: ApiError) => {
      toast.error(err.response?.data?.error?.message || 'Failed to create event');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: {
      name: string;
      venue: string;
      category: EventCategory;
      startsAt: string;
      price: number;
    }) => api.updateEvent(id!, payload),
    onSuccess: () => {
      toast.success('Event updated successfully');
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      onSuccess?.();
      if (!onClose) navigate('/admin/events');
    },
    onError: (err: ApiError) => {
      toast.error(err.response?.data?.error?.message || 'Failed to update event');
    },
  });

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (data: EventFormData) => {
    const isoStartsAt = new Date(data.startsAt).toISOString();
    if (isEditing) {
      await updateMutation.mutateAsync({
        name: data.name,
        venue: data.venue,
        category: data.category,
        startsAt: isoStartsAt,
        price: Number(data.price),
      });
    } else {
      await createMutation.mutateAsync({
        code: data.code.toUpperCase(),
        name: data.name,
        venue: data.venue,
        category: data.category,
        startsAt: isoStartsAt,
        price: Number(data.price),
        totalSeats: Number(data.totalSeats),
      });
    }
  };

  if (isEditing && isLoadingEvent) {
    return (
      <div className="max-w-3xl mx-auto py-8 animate-pulse space-y-4">
        <div className="h-6 w-32 bg-stone-200 rounded" />
        <div className="h-96 bg-stone-200 rounded-3xl" />
      </div>
    );
  }

  if (isEditing && (fetchError || !event)) {
    return (
      <div className="max-w-lg mx-auto text-center py-16 glass-surface rounded-3xl p-8">
        <XCircleIcon className="h-14 w-14 text-red-400 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-stone-900 mb-2">Event Not Found</h2>
        <p className="text-stone-500 text-sm mb-6">
          Unable to load the event for editing. It may have been deleted.
        </p>
        <Link to="/admin/events">
          <Button>Back to Manage Events</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className={onClose ? 'p-6' : 'max-w-3xl mx-auto py-2 space-y-6'}>
      {!onClose && (
        <Link
          to="/admin/events"
          className="inline-flex items-center text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors"
        >
          <ArrowLeftIcon className="h-4 w-4 mr-1.5" />
          Back to Events
        </Link>
      )}

      <div className="glass-surface rounded-3xl overflow-hidden">
        <CardHeader className="border-b border-stone-200/70 bg-white/50 px-6 sm:px-8 py-5">
          <CardTitle className="text-2xl">
            {isEditing ? 'Edit Event' : 'Create New Event'}
          </CardTitle>
          <p className="text-sm text-stone-500 mt-1">
            {isEditing
              ? 'Update event schedule, venue, category, or ticket pricing'
              : 'Publish a new live event to the marketplace'}
          </p>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Event Code"
              placeholder="e.g., CON003"
              data-cy="event-code-input"
              error={errors.code?.message}
              disabled={isEditing}
              value={watch('code')}
              onChange={(e) =>
                setValue('code', e.target.value.toUpperCase(), { shouldValidate: true })
              }
            />
            <Select
              label="Category"
              data-cy="event-category-select"
              error={errors.category?.message}
              options={CATEGORIES}
              {...register('category')}
            />
          </div>

          <Input
            label="Event Name"
            placeholder="e.g., Summer Music Festival"
            data-cy="event-name-input"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Venue"
            placeholder="e.g., Madison Square Garden"
            data-cy="event-venue-input"
            error={errors.venue?.message}
            {...register('venue')}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Date & Time"
              type="datetime-local"
              data-cy="event-date-input"
              error={errors.startsAt?.message}
              {...register('startsAt')}
            />
            <Input
              label="Price ($)"
              type="number"
              min="0"
              step="0.01"
              data-cy="event-price-input"
              error={errors.price?.message}
              {...register('price')}
            />
          </div>

          <Input
            label="Total Seats"
            type="number"
            min="1"
            step="1"
            data-cy="event-seats-input"
            error={errors.totalSeats?.message}
            disabled={isEditing}
            {...register('totalSeats')}
          />

          {isEditing && event && (
            <div className="p-5 bg-stone-50/90 rounded-2xl border border-stone-200/80">
              <p className="text-sm font-bold text-stone-900 mb-3">Current Availability</p>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-white rounded-xl border border-stone-200/70">
                  <p className="text-2xl font-extrabold text-primary-600">{event.seatsAvailable}</p>
                  <p className="text-xs font-medium text-stone-500">Available</p>
                </div>
                <div className="p-3 bg-white rounded-xl border border-stone-200/70">
                  <p className="text-2xl font-extrabold text-stone-900">{event.totalSeats}</p>
                  <p className="text-xs font-medium text-stone-500">Total Seats</p>
                </div>
                <div className="p-3 bg-white rounded-xl border border-stone-200/70">
                  <p className="text-2xl font-extrabold text-emerald-600">
                    {event.totalSeats - event.seatsAvailable}
                  </p>
                  <p className="text-xs font-medium text-stone-500">Booked</p>
                </div>
              </div>
              <p className="text-xs text-stone-500 mt-3">
                Note: Total seats cannot be lowered after creation. Use &ldquo;Add Seats&rdquo; from
                the events list to increase capacity.
              </p>
            </div>
          )}

          <CardFooter className="flex justify-end gap-3 -mx-6 sm:-mx-8 -mb-6 sm:-mb-8 px-6 sm:px-8 py-4 mt-6">
            {onClose ? (
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
            ) : (
              <Link to="/admin/events">
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </Link>
            )}
            <Button
              type="submit"
              isLoading={isSaving}
              data-cy={isEditing ? 'update-event-button' : 'create-event-button'}
            >
              {isSaving ? 'Saving...' : isEditing ? 'Update Event' : 'Create Event'}
            </Button>
          </CardFooter>
        </form>
      </div>
    </div>
  );
}
