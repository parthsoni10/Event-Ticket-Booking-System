const request = require('supertest');
const { createApp } = require('../../src/app');
const { truncateTables, closeTestDb, getTestDb } = require('../setup/testDb');
const { createUser, createEvent } = require('../setup/factories');
const { generateToken } = require('../../src/utils/jwt');

/**
 * Real-database concurrency tests: these prove seats can never be oversold
 * and that cancelling twice returns seats only once.
 */
describe('Bookings concurrency (real PostgreSQL)', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  test('20 simultaneous bookings for 5 seats never oversell', async () => {
    const event = await createEvent({ totalSeats: 5 });
    const users = await Promise.all(
      Array.from({ length: 20 }, (_, i) => createUser({ email: `racer${i}@test.com` }))
    );

    const responses = await Promise.all(
      users.map((user) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${generateToken(user)}`)
          .send({ tickets: 1 })
      )
    );

    const created = responses.filter((r) => r.status === 201).length;
    const rejected = responses.filter((r) => r.status === 409).length;
    expect(created).toBe(5);
    expect(rejected).toBe(15);

    const db = getTestDb();
    const stored = await db.event.findUnique({ where: { id: event.id } });
    expect(stored.seatsAvailable).toBe(0);
    expect(await db.booking.count({ where: { eventId: event.id, status: 'CONFIRMED' } })).toBe(5);
  });

  test('cancelling the same booking twice at once returns seats only once', async () => {
    const event = await createEvent({ totalSeats: 10 });
    const user = await createUser({ email: 'canceller@test.com' });
    const token = generateToken(user);

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 3 })
      .expect(201);

    const responses = await Promise.all(
      [1, 2].map(() =>
        request(app)
          .post(`/api/bookings/${bookRes.body.id}/cancel`)
          .set('Authorization', `Bearer ${token}`)
      )
    );

    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    const stored = await getTestDb().event.findUnique({ where: { id: event.id } });
    expect(stored.seatsAvailable).toBe(10);
  });
});
