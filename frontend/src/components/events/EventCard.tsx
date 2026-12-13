import { Card, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { format } from 'date-fns';
import {
  CalendarIcon,
  MapPinIcon,
  UserGroupIcon,
  ArrowUpRightIcon,
} from '@heroicons/react/24/outline';
import { getCategoryStyle } from '@/utils/categoryTheme';
import type { EventItem } from '@/types';

interface EventCardProps {
  event: Pick<
    EventItem,
    'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt' | 'price' | 'seatsAvailable' | 'totalSeats'
  >;
  onBook: (eventId: string) => void;
  onSelect?: (eventId: string) => void;
  isBooking?: boolean;
}

export function EventCard({ event, onBook, onSelect, isBooking }: EventCardProps) {
  const isSoldOut = event.seatsAvailable === 0;
  const isLowAvailability = event.seatsAvailable > 0 && event.seatsAvailable <= 10;
  const isPastEvent = new Date(event.startsAt) <= new Date();
  const theme = getCategoryStyle(event.category);
  const eventDate = new Date(event.startsAt);
  const percentRemaining =
    event.totalSeats > 0
      ? Math.max(4, Math.min(100, Math.round((event.seatsAvailable / event.totalSeats) * 100)))
      : 0;

  return (
    <Card
      data-cy="event-card"
      onClick={onSelect ? () => onSelect(event.id) : undefined}
      className={`h-full flex flex-col group hover:-translate-y-1 hover:shadow-glass hover:border-stone-300 transition-all duration-300 ${
        onSelect ? 'cursor-pointer' : ''
      }`}
    >
      {/* Editorial Event Cover Poster */}
      <div className={`relative h-36 ${theme.coverBg} p-4 flex flex-col justify-between overflow-hidden`}>
        {/* Subtle decorative stage rings */}
        <div
          className="absolute -right-8 -bottom-10 w-40 h-40 rounded-full border border-white/15 pointer-events-none"
          style={{ boxShadow: `0 0 50px 10px ${theme.patternAccent}` }}
        />
        <div className="absolute right-6 -bottom-14 w-28 h-28 rounded-full border border-white/10 pointer-events-none" />

        <div className="relative z-10 flex items-start justify-between gap-2">
          {/* Frosted Glass Tear-off Date Chip */}
          <div className="px-2.5 py-1.5 rounded-xl bg-white/90 backdrop-blur-md shadow-sm text-center min-w-[48px] leading-none">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-primary-700">
              {format(eventDate, 'MMM')}
            </span>
            <span className="block text-lg font-extrabold text-stone-900 mt-0.5 font-display">
              {format(eventDate, 'd')}
            </span>
          </div>

          {/* Frosted Price Pill */}
          <div className="px-3 py-1.5 rounded-full bg-black/35 backdrop-blur-md border border-white/20 text-white">
            <span data-cy="event-price" className="text-sm font-bold tracking-tight">
              ${event.price.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 backdrop-blur-sm text-white border border-white/20">
            {event.category}
          </span>
          <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-md bg-black/30 text-white/90">
            {event.code}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <CardContent className="flex-1 flex flex-col justify-between pt-5 pb-4 space-y-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3
              data-cy="event-name"
              className="text-lg font-bold text-stone-900 leading-snug group-hover:text-primary-700 transition-colors line-clamp-2"
            >
              {event.name}
            </h3>
            {isPastEvent && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 flex-shrink-0">
                Ended
              </span>
            )}
          </div>

          <div className="mt-3 space-y-2 text-sm text-stone-600">
            <div className="flex items-center">
              <CalendarIcon className="h-4 w-4 mr-2 text-stone-400 flex-shrink-0" />
              <span className="truncate">{format(eventDate, "EEEE, yyyy 'at' h:mm a")}</span>
            </div>
            <div className="flex items-center">
              <MapPinIcon className="h-4 w-4 mr-2 text-stone-400 flex-shrink-0" />
              <span data-cy="event-venue" className="truncate">
                {event.venue}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-2 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span
              data-cy="event-availability"
              className="text-stone-600 font-medium flex items-center"
            >
              <UserGroupIcon className="h-4 w-4 mr-1.5 text-stone-400" />
              {event.seatsAvailable} of {event.totalSeats} seats left
            </span>
            {isSoldOut ? (
              <span
                data-cy="availability-badge"
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 ring-1 ring-red-200/80"
              >
                Sold Out
              </span>
            ) : isLowAvailability ? (
              <span
                data-cy="availability-badge"
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 ring-1 ring-amber-200/80"
              >
                Low Availability
              </span>
            ) : (
              <span
                data-cy="availability-badge"
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
              >
                Available
              </span>
            )}
          </div>

          <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isSoldOut
                  ? 'bg-red-500'
                  : isLowAvailability
                  ? 'bg-amber-500'
                  : 'bg-primary-600'
              }`}
              style={{ width: `${isSoldOut ? 0 : percentRemaining}%` }}
            />
          </div>
        </div>
      </CardContent>

      {/* Card Footer */}
      <CardFooter className="pt-3.5 pb-4 flex items-center gap-2 bg-white/60">
        <Button
          data-cy="book-button"
          onClick={(e) => {
            e.stopPropagation();
            onBook(event.id);
          }}
          disabled={isSoldOut || isBooking}
          isLoading={isBooking}
          className="w-full"
          size="lg"
        >
          {isSoldOut ? 'Sold Out' : 'Book Tickets'}
        </Button>
        {onSelect && (
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(event.id);
            }}
            className="px-3.5"
            title="View event details"
          >
            <ArrowUpRightIcon className="h-5 w-5" />
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
