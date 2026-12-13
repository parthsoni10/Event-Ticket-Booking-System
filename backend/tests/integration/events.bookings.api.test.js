const request = require('supertest');
const { createApp } = require('../../src/app');
const { truncateTables, closeTestDb } = require('../setup/testDb');
const { createUser } = require('../setup/factories');
const { generateToken } = require('../../src/utils/jwt');

describe('Events & Bookings API Integration', () => {
  let app;
  let adminToken;
  let userToken;
  let user;

  beforeAll(() => {
    app = createApp();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  beforeEach(async () => {
    await truncateTables();
    const admin = await createUser({
      name: 'Admin User',
      email: 'admin@test.com',
      role: 'ADMIN'
    });
    user = await createUser({
      name: 'Regular User',
      email: 'user@test.com',
      role: 'USER'
    });
    adminToken = generateToken(admin);
    userToken = generateToken(user);
  });

  test('admin can create, list, edit, add seats, and delete an event, and user sees it in search', async () => {
    const futureDate = new Date(Date.now() + 7 * 86400000).toISOString();

    // Create event as admin
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'LIVE100',
        name: 'Symphony Night',
        venue: 'Grand Hall',
        category: 'CONCERT',
        startsAt: futureDate,
        price: 75.5,
        totalSeats: 100
      })
      .expect(201);

    const eventId = createRes.body.id;
    expect(createRes.body.code).toBe('LIVE100');
    expect(createRes.body.price).toBe(75.5);

    // Search with empty filter query params (matching frontend EventsPage default params)
    const searchRes = await request(app)
      .get('/api/events/search')
      .query({
        q: '',
        venue: '',
        category: '',
        dateFrom: '',
        dateTo: '',
        minPrice: '',
        maxPrice: '',
        page: 1,
        limit: 10
      })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].id).toBe(eventId);

    // Get event by ID
    const getRes = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(getRes.body.name).toBe('Symphony Night');

    // Update event as admin
    const updateRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Symphony Night Deluxe',
        venue: 'Royal Grand Hall',
        price: 89.99
      })
      .expect(200);
    expect(updateRes.body.name).toBe('Symphony Night Deluxe');
    expect(updateRes.body.price).toBe(89.99);

    // Add seats as admin
    const addSeatsRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 25 })
      .expect(200);
    expect(addSeatsRes.body.totalSeats).toBe(125);
    expect(addSeatsRes.body.seatsAvailable).toBe(125);

    // Delete event as admin
    await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);

    // Verify deleted
    await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(404);
  });

  test('admin can list past events with includePast=true', async () => {
    const pastDate = new Date(Date.now() - 7 * 86400000).toISOString();
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'OLD001',
        name: 'Past Event',
        venue: 'Old Hall',
        category: 'THEATRE',
        startsAt: pastDate,
        price: 20,
        totalSeats: 50
      })
      .expect(201);

    const upcomingOnly = await request(app)
      .get('/api/events?page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(upcomingOnly.body.data).toHaveLength(0);

    const allEvents = await request(app)
      .get('/api/events?page=1&limit=10&includePast=true')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(allEvents.body.data).toHaveLength(1);

    const searchUpcomingOnly = await request(app)
      .get('/api/events/search?includePast=false')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(searchUpcomingOnly.body.data).toHaveLength(0);
  });

  test('user can book tickets, view GET /api/bookings/me, and cancel booking', async () => {
    const futureDate = new Date(Date.now() + 7 * 86400000).toISOString();

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'BOOK01',
        name: 'Tech Summit',
        venue: 'Expo Center',
        category: 'CONFERENCE',
        startsAt: futureDate,
        price: 50,
        totalSeats: 10
      })
      .expect(201);

    const eventId = createRes.body.id;

    // Book 3 tickets
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 })
      .expect(201);

    expect(bookRes.body.tickets).toBe(3);
    expect(bookRes.body.totalPriceCents).toBe(15000);
    expect(bookRes.body.status).toBe('CONFIRMED');
    const bookingId = bookRes.body.id;

    // Verify seats decremented
    const eventAfterBook = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(eventAfterBook.body.seatsAvailable).toBe(7);

    // Get my bookings
    const myBookingsRes = await request(app)
      .get('/api/bookings/me?page=1&limit=10')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(myBookingsRes.body.data).toHaveLength(1);
    expect(myBookingsRes.body.data[0].id).toBe(bookingId);
    expect(myBookingsRes.body.data[0].event.name).toBe('Tech Summit');
    expect(myBookingsRes.body.pagination.total).toBe(1);

    // Cancel booking
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(cancelRes.body.status).toBe('CANCELLED');

    // Verify seats returned
    const eventAfterCancel = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(eventAfterCancel.body.seatsAvailable).toBe(10);
  });
});
