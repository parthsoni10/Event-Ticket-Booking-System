const request = require('supertest');
const { createApp } = require('../../src/app');
const { getTestDb, truncateTables, closeTestDb } = require('../setup/testDb');
const { createUser, createEvent, createBooking } = require('../setup/factories');
const { generateToken } = require('../../src/utils/jwt');
const UserRepository = require('../../src/modules/auth/user.repository');
const EventsRepository = require('../../src/modules/events/events.repository');
const BookingsRepository = require('../../src/modules/bookings/bookings.repository');

describe('Repositories & API Edge Cases (real PostgreSQL)', () => {
  let app;
  let db;
  let userRepo;
  let eventsRepo;
  let bookingsRepo;

  beforeAll(() => {
    app = createApp();
    db = getTestDb();
    userRepo = new UserRepository(db);
    eventsRepo = new EventsRepository(db);
    bookingsRepo = new BookingsRepository(db);
  });

  afterAll(async () => {
    await closeTestDb();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  describe('Repository direct DB operations', () => {
    test('UserRepository findById and update', async () => {
      const created = await createUser({ email: 'repo@test.com', name: 'Original' });
      const found = await userRepo.findById(created.id);
      expect(found.email).toBe('repo@test.com');

      const updated = await userRepo.update(created.id, { name: 'Updated Name' });
      expect(updated.name).toBe('Updated Name');
    });

    test('EventsRepository codeExists, bookSeats P2025, returnSeats, hasConfirmedBookings', async () => {
      const event = await createEvent({ code: 'REPO01', totalSeats: 5 });
      expect(await eventsRepo.codeExists('repo01')).toBe(true);
      expect(await eventsRepo.codeExists('repo01', event.id)).toBe(false);
      expect(await eventsRepo.codeExists('UNKNOWN')).toBe(false);

      // Not enough seats -> returns null (P2025 caught)
      expect(await eventsRepo.bookSeats(event.id, 10)).toBeNull();
      // Valid bookSeats & returnSeats
      const afterBook = await eventsRepo.bookSeats(event.id, 2);
      expect(afterBook.seatsAvailable).toBe(3);
      const afterReturn = await eventsRepo.returnSeats(event.id, 2);
      expect(afterReturn.seatsAvailable).toBe(5);

      expect(await eventsRepo.hasConfirmedBookings(event.id)).toBe(false);
      await createBooking({ event });
      expect(await eventsRepo.hasConfirmedBookings(event.id)).toBe(true);
    });

    test('BookingsRepository update and cancelBooking P2025', async () => {
      const user = await createUser({ email: 'b@test.com' });
      const event = await createEvent({ code: 'BK01', totalSeats: 10 });
      const booking = await bookingsRepo.create({
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        ticketPriceCents: 1000,
        totalPriceCents: 2000,
        status: 'CONFIRMED'
      });

      const updated = await bookingsRepo.update(booking.id, { tickets: 3 });
      expect(updated.tickets).toBe(3);

      const cancelled = await bookingsRepo.cancelBooking(booking.id, user.id);
      expect(cancelled.status).toBe('CANCELLED');

      // Second cancel hits P2025 and returns null
      expect(await bookingsRepo.cancelBooking(booking.id, user.id)).toBeNull();
    });
  });

  describe('HTTP auth, RBAC, search filters, and 4xx edge cases', () => {
    test('enforces 401 without token and 403 for non-admin event mutations', async () => {
      const noTokenRes = await request(app).get('/api/events').expect(401);
      expect(noTokenRes.body.error.code).toBe('UNAUTHORIZED');
      const badTokenRes = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer bad-token')
        .expect(401);
      expect(badTokenRes.body.error.code).toBe('UNAUTHORIZED');

      const regularUser = await createUser({ email: 'reg@test.com', role: 'USER' });
      const userToken = generateToken(regularUser);

      const forbiddenRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          code: 'NOADM',
          name: 'Blocked',
          venue: 'Hall',
          category: 'CONCERT',
          startsAt: new Date(Date.now() + 86400000).toISOString(),
          price: 10,
          totalSeats: 10
        })
        .expect(403);
      expect(forbiddenRes.body.error.code).toBe('FORBIDDEN');
    });

    test('handles duplicate event codes, deleting booked events (409), search filters, and booking errors', async () => {
      const admin = await createUser({ email: 'adm@test.com', role: 'ADMIN' });
      const user = await createUser({ email: 'usr@test.com', role: 'USER' });
      const adminToken = generateToken(admin);
      const userToken = generateToken(user);

      const future1 = new Date('2027-08-15T19:00:00Z').toISOString();
      const future2 = new Date('2027-09-15T19:00:00Z').toISOString();

      const res1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'FLT001',
          name: 'Summer Jazz Fest',
          venue: 'Blue Hall',
          category: 'CONCERT',
          startsAt: future1,
          price: 60,
          totalSeats: 50
        })
        .expect(201);

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'FLT002',
          name: 'Tech Expo',
          venue: 'Expo Center',
          category: 'CONFERENCE',
          startsAt: future2,
          price: 150,
          totalSeats: 100
        })
        .expect(201);

      // Duplicate code on create -> 409
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'flt001',
          name: 'Duplicate',
          venue: 'Hall',
          category: 'CONCERT',
          startsAt: future1,
          price: 10,
          totalSeats: 10
        })
        .expect(409);

      // Search with date-only YYYY-MM-DD and price filters
      const searchRes = await request(app)
        .get('/api/events/search')
        .query({
          q: 'Jazz',
          venue: 'Blue',
          category: 'CONCERT',
          dateFrom: '2027-08-01',
          dateTo: '2027-08-31',
          minPrice: '50',
          maxPrice: '100'
        })
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      expect(searchRes.body.data).toHaveLength(1);

      // Default list endpoints without query params
      await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`).expect(200);
      await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${userToken}`).expect(200);

      // Book event -> 201
      const bookRes = await request(app)
        .post(`/api/events/${res1.body.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 })
        .expect(201);

      // Deleting event with confirmed booking -> 409
      await request(app)
        .delete(`/api/events/${res1.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(409);

      // Other user cannot cancel booking -> 403
      await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);

      // Non-existent event book -> 404, non-existent booking cancel -> 404
      const missingUuid = '00000000-0000-4000-8000-000000000000';
      await request(app)
        .post(`/api/events/${missingUuid}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 })
        .expect(404);
      await request(app)
        .post(`/api/bookings/${missingUuid}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });
  });
});
