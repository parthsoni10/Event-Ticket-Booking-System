const BookingsService = require('../../src/modules/bookings/bookings.service');
const { ConflictError, NotFoundError, ForbiddenError, BadRequestError } = require('../../src/errors/AppError');

// Mock repositories
const createMockEventsRepository = () => ({
  events: new Map(),
  nextId: 1,
  
  findById: jest.fn(async function(id) {
    return this.events.get(id) || null;
  }),
  
  findByCode: jest.fn(async function(code) {
    for (const event of this.events.values()) {
      if (event.code === code.toUpperCase()) return event;
    }
    return null;
  }),
  
  create: jest.fn(async function(data) {
    const event = { 
      id: `event-${this.nextId++}`, 
      ...data, 
      seatsAvailable: data.seatsAvailable !== undefined ? data.seatsAvailable : data.totalSeats,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.events.set(event.id, event);
    return event;
  }),
  
  findMany: jest.fn(async function({ where = {}, orderBy, skip = 0, take = 10 }) {
    let events = Array.from(this.events.values());
    
    if (where.startsAt?.gte) {
      events = events.filter(e => e.startsAt >= where.startsAt.gte);
    }
    if (where.startsAt?.lte) {
      events = events.filter(e => e.startsAt <= where.startsAt.lte);
    }
    if (where.name?.contains) {
      const search = where.name.contains.toLowerCase();
      events = events.filter(e => e.name.toLowerCase().includes(search));
    }
    if (where.venue?.contains) {
      const search = where.venue.contains.toLowerCase();
      events = events.filter(e => e.venue.toLowerCase().includes(search));
    }
    if (where.category) {
      events = events.filter(e => e.category === where.category);
    }
    if (where.priceCents?.gte) {
      events = events.filter(e => e.priceCents >= where.priceCents.gte);
    }
    if (where.priceCents?.lte) {
      events = events.filter(e => e.priceCents <= where.priceCents.lte);
    }
    
    if (orderBy?.startsAt === 'asc') {
      events.sort((a, b) => a.startsAt - b.startsAt);
    }
    
    const total = events.length;
    events = events.slice(skip, skip + take);
    
    return { events, total };
  }),
  
  update: jest.fn(async function(id, data) {
    const event = this.events.get(id);
    if (!event) throw new Error('Not found');
    Object.assign(event, data, { updatedAt: new Date() });
    return event;
  }),
  
  delete: jest.fn(async function(id) {
    const event = this.events.get(id);
    if (!event) throw new Error('Not found');
    this.events.delete(id);
    return event;
  }),
  
  bookSeats: jest.fn(async function(id, tickets) {
    const event = this.events.get(id);
    if (!event) return null;
    if (event.seatsAvailable < tickets) return null;
    event.seatsAvailable -= tickets;
    event.updatedAt = new Date();
    return event;
  }),
  
  returnSeats: jest.fn(async function(id, tickets) {
    const event = this.events.get(id);
    if (!event) throw new Error('Not found');
    event.seatsAvailable += tickets;
    event.updatedAt = new Date();
    return event;
  }),
  
  hasConfirmedBookings: jest.fn(async function(_id) {
    return false;
  })
});

const createMockBookingsRepository = (mockEventsRepository) => ({
  bookings: new Map(),
  nextId: 1,
  
  create: jest.fn(async function(data) {
    const booking = { 
      id: `booking-${this.nextId++}`, 
      ...data, 
      bookedAt: new Date(),
      cancelledAt: null
    };
    this.bookings.set(booking.id, booking);
    return booking;
  }),
  
  findById: jest.fn(async function(id) {
    const booking = this.bookings.get(id);
    if (!booking) return null;
    // Include event relation
    const event = mockEventsRepository.events.get(booking.eventId);
    return { ...booking, event };
  }),
  
  findByUserId: jest.fn(async function(userId, { page = 1, limit = 10 } = {}) {
    const bookings = Array.from(this.bookings.values())
      .filter(b => b.userId === userId)
      .sort((a, b) => b.bookedAt - a.bookedAt);
    
    const total = bookings.length;
    const skip = (page - 1) * limit;
    const paginated = bookings.slice(skip, skip + limit);
    
    // Include event relation
    const withEvents = paginated.map(booking => ({
      ...booking,
      event: mockEventsRepository.events.get(booking.eventId)
    }));
    
    return { bookings: withEvents, total };
  }),
  
  update: jest.fn(async function(id, data) {
    const booking = this.bookings.get(id);
    if (!booking) throw new Error('Not found');
    Object.assign(booking, data);
    return booking;
  }),
  
  // Mirrors BookingsRepository.createWithSeatReservation (one transaction in production)
  createWithSeatReservation: jest.fn(async function({ userId, eventId, tickets, ticketPriceCents }) {
    const event = mockEventsRepository.events.get(eventId);
    if (!event || event.seatsAvailable < tickets) return null;
    event.seatsAvailable -= tickets;
    const booking = {
      id: `booking-${this.nextId++}`,
      userId,
      eventId,
      tickets,
      ticketPriceCents,
      totalPriceCents: ticketPriceCents * tickets,
      status: 'CONFIRMED',
      bookedAt: new Date(),
      cancelledAt: null
    };
    this.bookings.set(booking.id, booking);
    return booking;
  }),

  // Mirrors BookingsRepository.cancelWithSeatReturn (one transaction in production)
  cancelWithSeatReturn: jest.fn(async function(id, userId) {
    const booking = this.bookings.get(id);
    if (!booking || booking.userId !== userId || booking.status !== 'CONFIRMED') return null;
    booking.status = 'CANCELLED';
    booking.cancelledAt = new Date();
    mockEventsRepository.events.get(booking.eventId).seatsAvailable += booking.tickets;
    return booking;
  })
});

describe('BookingsService', () => {
  let bookingsService;
  let mockBookingsRepository;
  let mockEventsRepository;

  beforeEach(() => {
    mockEventsRepository = createMockEventsRepository();
    mockBookingsRepository = createMockBookingsRepository(mockEventsRepository);
    bookingsService = new BookingsService(mockBookingsRepository, mockEventsRepository);
  });

  const userId = 'user-1';
  let event;

  beforeEach(async () => {
    event = await mockEventsRepository.create({
      code: 'EVT001',
      name: 'Test Event',
      venue: 'Test Venue',
      category: 'CONCERT',
      startsAt: new Date(Date.now() + 86400000), // Tomorrow
      priceCents: 5000,
      totalSeats: 100,
      seatsAvailable: 100
    });
  });

  describe('bookTickets', () => {
    test('should book tickets successfully with price snapshot', async () => {
      const booking = await bookingsService.bookTickets(userId, event.id, 2);
      
      expect(booking).toHaveProperty('id');
      expect(booking.userId).toBe(userId);
      expect(booking.eventId).toBe(event.id);
      expect(booking.tickets).toBe(2);
      expect(booking.ticketPriceCents).toBe(5000); // Price snapshot
      expect(booking.totalPriceCents).toBe(10000); // 5000 * 2
      expect(booking.status).toBe('CONFIRMED');
    });

    test('should reject when event not found', async () => {
      await expect(
        bookingsService.bookTickets(userId, 'unknown-event', 1)
      ).rejects.toThrow(NotFoundError);
    });

    test('should reject when event already started', async () => {
      const pastEvent = await mockEventsRepository.create({
        code: 'PAST001',
        name: 'Past Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() - 86400000), // Yesterday
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      await expect(
        bookingsService.bookTickets(userId, pastEvent.id, 1)
      ).rejects.toThrow(ConflictError);
    });

    test('should reject invalid ticket count (0)', async () => {
      await expect(
        bookingsService.bookTickets(userId, event.id, 0)
      ).rejects.toThrow(BadRequestError);
    });

    test('should reject invalid ticket count (negative)', async () => {
      await expect(
        bookingsService.bookTickets(userId, event.id, -1)
      ).rejects.toThrow(BadRequestError);
    });

    test('should reject invalid ticket count (float)', async () => {
      await expect(
        bookingsService.bookTickets(userId, event.id, 1.5)
      ).rejects.toThrow(BadRequestError);
    });

    test('should reject when tickets exceed available seats', async () => {
      await expect(
        bookingsService.bookTickets(userId, event.id, 101)
      ).rejects.toThrow(ConflictError);
    });

    test('should succeed when booking exactly all remaining seats', async () => {
      const booking = await bookingsService.bookTickets(userId, event.id, 100);
      expect(booking.tickets).toBe(100);
      expect(booking.totalPriceCents).toBe(500000);
    });

    test('should reject when seats change between check and update (concurrency)', async () => {
      mockBookingsRepository.createWithSeatReservation.mockResolvedValueOnce(null);
      
      await expect(
        bookingsService.bookTickets(userId, event.id, 1)
      ).rejects.toThrow(ConflictError);
    });

    test('should decrease event seatsAvailable', async () => {
      await bookingsService.bookTickets(userId, event.id, 5);
      
      const updatedEvent = mockEventsRepository.events.get(event.id);
      expect(updatedEvent.seatsAvailable).toBe(95);
    });
  });

  describe('getMyBookings', () => {
    test('should return user bookings with event summary', async () => {
      const booking = await mockBookingsRepository.create({
        userId,
        eventId: event.id,
        tickets: 2,
        ticketPriceCents: 5000,
        totalPriceCents: 10000,
        status: 'CONFIRMED'
      });

      const result = await bookingsService.getMyBookings(userId, { page: 1, limit: 10 });
      
      expect(result.bookings).toHaveLength(1);
      expect(result.bookings[0].id).toBe(booking.id);
      expect(result.bookings[0].tickets).toBe(2);
      expect(result.bookings[0].totalPriceCents).toBe(10000);
      expect(result.bookings[0]).toHaveProperty('event');
      expect(result.bookings[0].event.name).toBe('Test Event');
      expect(result.total).toBe(1);
    });

    test('should return empty list for user with no bookings', async () => {
      const result = await bookingsService.getMyBookings('other-user', { page: 1, limit: 10 });
      
      expect(result.bookings).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    test('should paginate results', async () => {
      // Create multiple bookings
      for (let i = 0; i < 5; i++) {
        await mockBookingsRepository.create({
          userId,
          eventId: event.id,
          tickets: 1,
          ticketPriceCents: 5000,
          totalPriceCents: 5000,
          status: 'CONFIRMED'
        });
      }
      
      const result = await bookingsService.getMyBookings(userId, { page: 1, limit: 2 });
      
      expect(result.bookings).toHaveLength(2);
      expect(result.total).toBe(5);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(2);
    });
  });

  describe('cancelBooking', () => {
    let booking;

    beforeEach(async () => {
      // Reset event seatsAvailable to initial value
      const evt = mockEventsRepository.events.get(event.id);
      if (evt) evt.seatsAvailable = 100;
      
      booking = await mockBookingsRepository.create({
        userId,
        eventId: event.id,
        tickets: 2,
        ticketPriceCents: 5000,
        totalPriceCents: 10000,
        status: 'CONFIRMED'
      });
    });

    test('should cancel booking successfully', async () => {
      const cancelled = await bookingsService.cancelBooking(booking.id, userId);
      
      expect(cancelled.status).toBe('CANCELLED');
      expect(cancelled.cancelledAt).toBeDefined();
    });

    test('should return seats to event', async () => {
      // First book tickets through the service to decrease seats
      await bookingsService.bookTickets(userId, event.id, 2);
      
      // Then cancel
      await bookingsService.cancelBooking(booking.id, userId);
      
      const updatedEvent = mockEventsRepository.events.get(event.id);
      expect(updatedEvent.seatsAvailable).toBe(100); // Was 100, booked 2, cancelled 2 back
    });

    test('should reject when booking not found', async () => {
      await expect(
        bookingsService.cancelBooking('unknown-booking', userId)
      ).rejects.toThrow(NotFoundError);
    });

    test('should reject when user is not owner', async () => {
      await expect(
        bookingsService.cancelBooking(booking.id, 'other-user')
      ).rejects.toThrow(ForbiddenError);
    });

    test('should reject when booking already cancelled', async () => {
      // First cancellation
      await bookingsService.cancelBooking(booking.id, userId);
      
      // Second attempt
      await expect(
        bookingsService.cancelBooking(booking.id, userId)
      ).rejects.toThrow(ConflictError);
    });

    test('should reject when event already started', async () => {
      const pastEvent = await mockEventsRepository.create({
        code: 'PAST001',
        name: 'Past Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() - 86400000),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      const pastBooking = await mockBookingsRepository.create({
        userId,
        eventId: pastEvent.id,
        tickets: 1,
        ticketPriceCents: 5000,
        totalPriceCents: 5000,
        status: 'CONFIRMED'
      });
      
      await expect(
        bookingsService.cancelBooking(pastBooking.id, userId)
      ).rejects.toThrow(ConflictError);
    });
  });
});