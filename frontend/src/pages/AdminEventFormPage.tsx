import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { CardHeader, CardTitle, CardFooter } from '../components/ui/Card';
import { api } from '../api/client';
import toast from 'react-hot-toast';

const eventFormSchema = z.object({
  code: z.string().min(1, 'Code is required').max(20),
  name: z.string().min(1, 'Name is required').max(200),
  venue: z.string().min(1, 'Venue is required').max(200),
  category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']),
  startsAt: z.string().min(1, 'Date is required'),
  price: z.number().min(0, 'Price must be non-negative'),
  totalSeats: z.number().int().min(1, 'Total seats must be at least 1'),
});

type EventFormData = z.infer<typeof eventFormSchema>;

interface AdminEventFormPageProps {
  onClose?: () => void;
  onSuccess?: () => void;
}

export function AdminEventFormPage({ onClose, onSuccess }: AdminEventFormPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditing = !!id;
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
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
      totalSeats: 1,
    },
  });

  // Fetch event data when editing
  const { data: event, isLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: () => api.getEvent(id!),
    enabled: isEditing,
  });

  // Initialize form with event data
  const watchedStartsAt = watch('startsAt');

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

  const createMutation = useMutation({
    mutationFn: (data: EventFormData) => api.createEvent(data),
    onSuccess: () => {
      toast.success('Event created successfully');
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      onSuccess?.();
      if (!onClose) navigate('/admin/events');
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.error?.message || 'Failed to create event');
    },
    onSettled: () => setIsSubmitting(false),
  });

  const updateMutation = useMutation({
    mutationFn: (data: EventFormData) => api.updateEvent(id!, data),
    onSuccess: () => {
      toast.success('Event updated successfully');
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      onSuccess?.();
      if (!onClose) navigate('/admin/events');
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update event');
    },
    onSettled: () => setIsSubmitting(false),
  });

  const onSubmit = async (data: EventFormData) => {
    setIsSubmitting(true);
    try {
      if (isEditing) {
        await updateMutation.mutateAsync(data);
      } else {
        await createMutation.mutateAsync(data);
      }
    } catch (error) {
      // Error handled by mutation
    }
  };

  const CATEGORIES = [
    { value: 'CONCERT', label: 'Concert' },
    { value: 'CONFERENCE', label: 'Conference' },
    { value: 'SPORTS', label: 'Sports' },
    { value: 'THEATRE', label: 'Theatre' },
  ];

  return (
    <div className={onClose ? 'p-6' : 'max-w-3xl mx-auto py-8'}>
      {!onClose && (
        <Link to="/admin/events" className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeftIcon className="h-5 w-5 mr-1" />
          Back to Events
        </Link>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <CardHeader className="border-b border-gray-200">
          <CardTitle>{isEditing ? 'Edit Event' : 'Create New Event'}</CardTitle>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Event Code"
              error={errors.code?.message}
              disabled={isEditing} // Code shouldn't be changed after creation
              {...register('code')}
            />
            <Select
              label="Category"
              error={errors.category?.message}
              options={CATEGORIES}
              {...register('category')}
            />
          </div>

          <Input
            label="Event Name"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Venue"
            error={errors.venue?.message}
            {...register('venue')}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Date & Time"
              type="datetime-local"
              error={errors.startsAt?.message}
              value={watchedStartsAt}
              onChange={(e) => setValue('startsAt', e.target.value)}
            />
            <Input
              label="Price ($)"
              type="number"
              min="0"
              step="0.01"
              error={errors.price?.message}
              value={watch('price')}
              onChange={(e) => setValue('price', parseFloat(e.target.value) || 0)}
              {...register('price')}
            />
          </div>

          <Input
            label="Total Seats"
            type="number"
            min="1"
            step="1"
            error={errors.totalSeats?.message}
            disabled={isEditing} // Can't change total seats after creation
            {...register('totalSeats')}
          />

          {isEditing && event && (
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-sm font-medium text-gray-900 mb-2">Current Availability</p>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-gray-900">{event.seatsAvailable}</p>
                  <p className="text-xs text-gray-500">Available</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{event.totalSeats}</p>
                  <p className="text-xs text-gray-500">Total Seats</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{event.totalSeats - event.seatsAvailable}</p>
                  <p className="text-xs text-gray-500">Booked</p>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Note: Total seats cannot be changed after creation. Use "Add Seats" from the events list to increase capacity.
              </p>
            </div>
          )}

          <CardFooter className="flex justify-end gap-3 border-t border-gray-200">
            {onClose && (
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
            )}
            {!onClose && (
              <Link to="/admin/events">
                <Button type="button" variant="secondary">Cancel</Button>
              </Link>
            )}
            <Button type="submit" isLoading={isSubmitting || isLoading}>
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Event' : 'Create Event'}
            </Button>
          </CardFooter>
        </form>
      </div>
    </div>
  );
}