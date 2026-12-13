-- Add database-level check constraints for seat and ticket integrity
ALTER TABLE "Event" ADD CONSTRAINT "Event_seatsAvailable_check" CHECK ("seatsAvailable" >= 0);
ALTER TABLE "Event" ADD CONSTRAINT "Event_totalSeats_check" CHECK ("totalSeats" > 0);
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_tickets_check" CHECK ("tickets" > 0);
