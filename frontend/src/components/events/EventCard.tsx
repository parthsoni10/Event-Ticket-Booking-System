import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { format } from 'date-fns';
import { CalendarIcon, MapPinIcon, CurrencyDollarIcon, UserGroupIcon } from '@heroicons/react/24/outline';

interface EventCardProps {
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    category: string;
    startsAt: string;
    price: number;
    seatsAvailable: number;
    totalSeats: number;
  };
  onBook: (eventId: string) => void;
  isBooking?: boolean;
}

export function EventCard({ event, onBook, isBooking }: EventCardProps) {
  const isSoldOut = event.seatsAvailable === 0;
  const isLowAvailability = event.seatsAvailable > 0 && event.seatsAvailable <= 10;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800 mb-2">
              {event.category}
            </span>
            <CardTitle className="text-lg">{event.name}</CardTitle>
          </div>
          <span className="text-sm font-mono text-gray-500">{event.code}</span>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        <div className="flex items-center text-sm text-gray-600">
          <CalendarIcon className="h-5 w-5 mr-2 text-gray-400" />
          <span>{format(new Date(event.startsAt), 'MMM d, yyyy \'at\' h:mm a')}</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <MapPinIcon className="h-5 w-5 mr-2 text-gray-400" />
          <span>{event.venue}</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <CurrencyDollarIcon className="h-5 w-5 mr-2 text-gray-400" />
          <span className="font-semibold text-gray-900">${event.price.toFixed(2)}</span>
          <span className="text-gray-500 ml-2">per ticket</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">
            <UserGroupIcon className="h-5 w-5 inline mr-1" />
            {event.seatsAvailable} of {event.totalSeats} seats left
          </span>
          {isSoldOut ? (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
              Sold Out
            </span>
          ) : isLowAvailability ? (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
              Low Availability
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
              Available
            </span>
          )}
        </div>
      </CardContent>
      <CardFooter className="pt-3 border-t border-gray-100">
        <Button
          onClick={() => onBook(event.id)}
          disabled={isSoldOut || isBooking}
          isLoading={isBooking}
          className="w-full"
          size="lg"
        >
          {isSoldOut ? 'Sold Out' : 'Book Tickets'}
        </Button>
      </CardFooter>
    </Card>
  );
}