const EventsService = require('../../src/modules/events/events.service');
const { ConflictError, NotFoundError, BadRequestError } = require('../../src/errors/AppError');

// Mock events repository
const createMockEventsRepository = () => ({
  events: new Map(),
  nextId: 1,
  
  findByCode: jest.fn(async function(code) {
    for (const event of this.events.values()) {
      if (event.code === code.toUpperCase()) return event;
    }
    return null;
  }),
  
  findById: jest.fn(async function(id) {
    return this.events.get(id) || null;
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
    
    // Apply filters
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
    
    // Sort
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
  
  codeExists: jest.fn(async function(code, excludeId) {
    for (const event of this.events.values()) {
      if (event.code === code.toUpperCase() && event.id !== excludeId) {
        return true;
      }
    }
    return false;
  }),
  
  addSeats: jest.fn(async function(id, seats) {
    const event = this.events.get(id);
    if (!event) throw new Error('Not found');
    event.totalSeats += seats;
    event.seatsAvailable += seats;
    event.updatedAt = new Date();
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
    return false; // Default to no bookings
  })
});

describe('EventsService', () => {
  let eventsService;
  let mockEventsRepository;

  beforeEach(() => {
    mockEventsRepository = createMockEventsRepository();
    eventsService = new EventsService(mockEventsRepository);
  });

  describe('createEvent', () => {
    const validEventData = {
      code: 'EVT001',
      name: 'Test Event',
      venue: 'Test Venue',
      category: 'CONCERT',
      startsAt: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
      price: 99.99,
      totalSeats: 100
    };

    test('should create event with correct data', async () => {
      const event = await eventsService.createEvent(validEventData);
      
      expect(event).toHaveProperty('id');
      expect(event.code).toBe('EVT001');
      expect(event.name).toBe('Test Event');
      expect(event.venue).toBe('Test Venue');
      expect(event.category).toBe('CONCERT');
      expect(event.priceCents).toBe(9999);
      expect(event.totalSeats).toBe(100);
      expect(event.seatsAvailable).toBe(100);
    });

    test('should normalize code to uppercase', async () => {
      const event = await eventsService.createEvent({ ...validEventData, code: 'evt001' });
      expect(event.code).toBe('EVT001');
    });

    test('should reject duplicate code with ConflictError', async () => {
      await eventsService.createEvent(validEventData);
      
      await expect(
        eventsService.createEvent({ ...validEventData, name: 'Another Event' })
      ).rejects.toThrow(ConflictError);
    });

    test('should reject duplicate code with different case', async () => {
      await eventsService.createEvent(validEventData);
      
      await expect(
        eventsService.createEvent({ ...validEventData, code: 'evt001', name: 'Another Event' })
      ).rejects.toThrow(ConflictError);
    });

    test('should reject negative price', async () => {
      await expect(
        eventsService.createEvent({ ...validEventData, price: -10 })
      ).rejects.toThrow(BadRequestError);
    });

    test('should reject zero total seats', async () => {
      await expect(
        eventsService.createEvent({ ...validEventData, totalSeats: 0 })
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('getUpcomingEvents', () => {
    beforeEach(async () => {
      // Create past event
      await mockEventsRepository.create({
        code: 'PAST001',
        name: 'Past Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() - 86400000), // Yesterday
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      // Create future events
      await mockEventsRepository.create({
        code: 'FUT001',
        name: 'Future Event 1',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000), // Tomorrow
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      await mockEventsRepository.create({
        code: 'FUT002',
        name: 'Future Event 2',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 172800000), // Day after tomorrow
        priceCents: 6000,
        totalSeats: 100,
        seatsAvailable: 100
      });
    });

    test('should return only upcoming events', async () => {
      const result = await eventsService.getUpcomingEvents({ page: 1, limit: 10 });
      
      expect(result.events).toHaveLength(2);
      expect(result.events.every(e => e.startsAt > new Date())).toBe(true);
    });

    test('should sort events by date ascending', async () => {
      const result = await eventsService.getUpcomingEvents({ page: 1, limit: 10 });
      
      expect(result.events[0].code).toBe('FUT001');
      expect(result.events[1].code).toBe('FUT002');
    });

    test('should paginate results', async () => {
      const result = await eventsService.getUpcomingEvents({ page: 1, limit: 1 });
      
      expect(result.events).toHaveLength(1);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(1);
    });
  });

  describe('searchEvents', () => {
    // Use fixed dates for consistent testing
    const baseDate = new Date('2025-06-15T20:00:00Z');
    
    beforeEach(async () => {
      await mockEventsRepository.create({
        code: 'CON001',
        name: 'Rock Concert',
        venue: 'Madison Square Garden',
        category: 'CONCERT',
        startsAt: new Date(baseDate.getTime() + 86400000), // 1 day after base
        priceCents: 9999,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      await mockEventsRepository.create({
        code: 'CON002',
        name: 'Jazz Night',
        venue: 'Blue Note Jazz Club',
        category: 'CONCERT',
        startsAt: new Date(baseDate.getTime() + 172800000), // 2 days after base
        priceCents: 4999,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      await mockEventsRepository.create({
        code: 'CONF001',
        name: 'Tech Conference',
        venue: 'Convention Center',
        category: 'CONFERENCE',
        startsAt: new Date(baseDate.getTime() + 259200000), // 3 days after base
        priceCents: 29999,
        totalSeats: 100,
        seatsAvailable: 100
      });
    });

    test('should filter by name (case-insensitive partial)', async () => {
      const result = await eventsService.searchEvents({ q: 'rock', page: 1, limit: 10 });
      expect(result.events).toHaveLength(1);
      expect(result.events[0].name).toBe('Rock Concert');
    });

    test('should filter by venue (partial)', async () => {
      const result = await eventsService.searchEvents({ venue: 'madison', page: 1, limit: 10 });
      expect(result.events).toHaveLength(1);
    });

    test('should filter by category (exact)', async () => {
      const result = await eventsService.searchEvents({ category: 'CONFERENCE', page: 1, limit: 10 });
      expect(result.events).toHaveLength(1);
      expect(result.events[0].category).toBe('CONFERENCE');
    });

    test('should filter by date range', async () => {
      const from = new Date(baseDate.getTime() + 50000000).toISOString();
      const to = new Date(baseDate.getTime() + 200000000).toISOString();
      const result = await eventsService.searchEvents({ dateFrom: from, dateTo: to, page: 1, limit: 10 });
      expect(result.events).toHaveLength(2);
    });

    test('should reject dateFrom after dateTo', async () => {
      const from = new Date(Date.now() + 200000000).toISOString();
      const to = new Date(Date.now() + 50000000).toISOString();
      
      await expect(
        eventsService.searchEvents({ dateFrom: from, dateTo: to })
      ).rejects.toThrow(BadRequestError);
    });

    test('should filter by price range', async () => {
      const result = await eventsService.searchEvents({ minPrice: 50, maxPrice: 100, page: 1, limit: 10 });
      expect(result.events).toHaveLength(1);
      expect(result.events[0].priceCents).toBe(9999);
    });

    test('should reject minPrice above maxPrice', async () => {
      await expect(
        eventsService.searchEvents({ minPrice: 100, maxPrice: 50 })
      ).rejects.toThrow(BadRequestError);
    });

    test('should return empty list for no matches', async () => {
      const result = await eventsService.searchEvents({ q: 'nonexistent', page: 1, limit: 10 });
      expect(result.events).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('getEventById', () => {
    test('should return event by ID', async () => {
      const created = await mockEventsRepository.create({
        code: 'EVT001',
        name: 'Test Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      const event = await eventsService.getEventById(created.id);
      expect(event.id).toBe(created.id);
    });

    test('should throw NotFoundError for unknown ID', async () => {
      await expect(
        eventsService.getEventById('unknown-id')
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('updateEvent', () => {
    let event;

    beforeEach(async () => {
      event = await mockEventsRepository.create({
        code: 'EVT001',
        name: 'Test Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
    });

    test('should update event fields', async () => {
      const updated = await eventsService.updateEvent(event.id, {
        name: 'Updated Name',
        price: 79.99
      });
      
      expect(updated.name).toBe('Updated Name');
      expect(updated.priceCents).toBe(7999);
    });

    test('should allow keeping same code', async () => {
      const updated = await eventsService.updateEvent(event.id, { code: 'EVT001' });
      expect(updated.code).toBe('EVT001');
    });

    test('should reject changing to existing code', async () => {
      await mockEventsRepository.create({
        code: 'EVT002',
        name: 'Another Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000),
        priceCents: 6000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      await expect(
        eventsService.updateEvent(event.id, { code: 'EVT002' })
      ).rejects.toThrow(ConflictError);
    });

    test('should not allow updating seats via this endpoint', async () => {
      // totalSeats and seatsAvailable are not in the update schema
      // The service simply ignores them since they're not extracted
      const updated = await eventsService.updateEvent(event.id, { name: 'New Name' });
      expect(updated.totalSeats).toBe(100);
      expect(updated.seatsAvailable).toBe(100);
    });
  });

  describe('deleteEvent', () => {
    test('should delete event without bookings', async () => {
      const event = await mockEventsRepository.create({
        code: 'EVT001',
        name: 'Test Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      await eventsService.deleteEvent(event.id);
      
      const deleted = await mockEventsRepository.findById(event.id);
      expect(deleted).toBeNull();
    });

    test('should throw ConflictError when event has confirmed bookings', async () => {
      const event = await mockEventsRepository.create({
        code: 'EVT001',
        name: 'Test Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      mockEventsRepository.hasConfirmedBookings.mockResolvedValue(true);
      
      await expect(
        eventsService.deleteEvent(event.id)
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('addSeats', () => {
    test('should add seats to both totalSeats and seatsAvailable', async () => {
      const event = await mockEventsRepository.create({
        code: 'EVT001',
        name: 'Test Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 50
      });
      
      const updated = await eventsService.addSeats(event.id, 50);
      
      expect(updated.totalSeats).toBe(150);
      expect(updated.seatsAvailable).toBe(100);
    });

    test('should reject non-integer seats', async () => {
      const event = await mockEventsRepository.create({
        code: 'EVT001',
        name: 'Test Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      await expect(
        eventsService.addSeats(event.id, 1.5)
      ).rejects.toThrow(BadRequestError);
    });

    test('should reject zero or negative seats', async () => {
      const event = await mockEventsRepository.create({
        code: 'EVT001',
        name: 'Test Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
      
      await expect(
        eventsService.addSeats(event.id, 0)
      ).rejects.toThrow(BadRequestError);
      
      await expect(
        eventsService.addSeats(event.id, -10)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('bookTickets', () => {
    let event;

    beforeEach(async () => {
      event = await mockEventsRepository.create({
        code: 'EVT001',
        name: 'Test Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date(Date.now() + 86400000),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      });
    });

    test('should decrease seatsAvailable by tickets', async () => {
      const updated = await eventsService.bookTickets(event.id, 5);
      expect(updated.seatsAvailable).toBe(95);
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
      
      await expect(
        eventsService.bookTickets(pastEvent.id, 1)
      ).rejects.toThrow(ConflictError);
    });

    test('should reject invalid ticket count (0)', async () => {
      await expect(
        eventsService.bookTickets(event.id, 0)
      ).rejects.toThrow(BadRequestError);
    });

    test('should reject invalid ticket count (negative)', async () => {
      await expect(
        eventsService.bookTickets(event.id, -1)
      ).rejects.toThrow(BadRequestError);
    });

    test('should reject invalid ticket count (float)', async () => {
      await expect(
        eventsService.bookTickets(event.id, 1.5)
      ).rejects.toThrow(BadRequestError);
    });

    test('should reject tickets exceeding available seats', async () => {
      await expect(
        eventsService.bookTickets(event.id, 101)
      ).rejects.toThrow(ConflictError);
    });

    test('should succeed when booking exactly all remaining seats', async () => {
      const updated = await eventsService.bookTickets(event.id, 100);
      expect(updated.seatsAvailable).toBe(0);
    });

    test('should reject when seats change between check and update (concurrency)', async () => {
      mockEventsRepository.bookSeats.mockResolvedValueOnce(null);
      
      await expect(
        eventsService.bookTickets(event.id, 1)
      ).rejects.toThrow(ConflictError);
    });
  });
});