const { getTestDb, truncateTables, closeTestDb } = require('../setup/testDb');

describe('Database Constraints', () => {
  let db;

  beforeAll(async () => {
    db = getTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  beforeEach(async () => {
    await truncateTables();
  });

  test('should reject duplicate email', async () => {
    await db.user.create({
      data: {
        name: 'User 1',
        email: 'duplicate@example.com',
        passwordHash: 'hashedpassword',
        role: 'USER'
      }
    });

    await expect(
      db.user.create({
        data: {
          name: 'User 2',
          email: 'duplicate@example.com',
          passwordHash: 'hashedpassword',
          role: 'USER'
        }
      })
    ).rejects.toThrow();
  });

  test('should reject duplicate event code', async () => {
    await db.event.create({
      data: {
        code: 'DUPLICATE',
        name: 'Event 1',
        venue: 'Venue 1',
        category: 'CONCERT',
        startsAt: new Date('2025-06-15T20:00:00Z'),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      }
    });

    await expect(
      db.event.create({
        data: {
          code: 'DUPLICATE',
          name: 'Event 2',
          venue: 'Venue 2',
          category: 'CONCERT',
          startsAt: new Date('2025-07-15T20:00:00Z'),
          priceCents: 6000,
          totalSeats: 100,
          seatsAvailable: 100
        }
      })
    ).rejects.toThrow();
  });

  test('should reject negative seats_available', async () => {
    await expect(
      db.event.create({
        data: {
          code: 'NEG001',
          name: 'Negative Seats Event',
          venue: 'Venue',
          category: 'CONCERT',
          startsAt: new Date('2025-06-15T20:00:00Z'),
          priceCents: 5000,
          totalSeats: 100,
          seatsAvailable: -1
        }
      })
    ).rejects.toThrow();
  });

  test('should insert user, event and booking successfully', async () => {
    const user = await db.user.create({
      data: {
        name: 'Test User',
        email: 'test@example.com',
        passwordHash: 'hashedpassword',
        role: 'USER'
      }
    });

    const event = await db.event.create({
      data: {
        code: 'TEST001',
        name: 'Test Event',
        venue: 'Test Venue',
        category: 'CONCERT',
        startsAt: new Date('2025-06-15T20:00:00Z'),
        priceCents: 5000,
        totalSeats: 100,
        seatsAvailable: 100
      }
    });

    const booking = await db.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        ticketPriceCents: 5000,
        totalPriceCents: 10000,
        status: 'CONFIRMED'
      }
    });

    expect(user.id).toBeDefined();
    expect(event.id).toBeDefined();
    expect(booking.id).toBeDefined();
    expect(booking.userId).toBe(user.id);
    expect(booking.eventId).toBe(event.id);
    expect(booking.tickets).toBe(2);
    expect(booking.totalPriceCents).toBe(10000);
  });
});