const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../src/utils/password');
const env = require('../src/config/env');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin user
  const adminPassword = await hashPassword(env.adminPassword);
  const admin = await prisma.user.upsert({
    where: { email: env.adminEmail },
    update: {},
    create: {
      name: env.adminName,
      email: env.adminEmail,
      passwordHash: adminPassword,
      role: 'ADMIN'
    }
  });
  console.log('Admin user created:', admin.email);

  // Create sample events
  const events = [
    {
      code: 'CON001',
      name: 'Rock Concert 2027',
      venue: 'Madison Square Garden',
      category: 'CONCERT',
      startsAt: new Date('2027-06-15T20:00:00Z'),
      priceCents: 9999,
      totalSeats: 500,
      seatsAvailable: 500
    },
    {
      code: 'CON002',
      name: 'Jazz Night',
      venue: 'Blue Note Jazz Club',
      category: 'CONCERT',
      startsAt: new Date('2027-07-20T19:30:00Z'),
      priceCents: 4999,
      totalSeats: 100,
      seatsAvailable: 100
    },
    {
      code: 'CONF001',
      name: 'Tech Conference 2027',
      venue: 'Convention Center',
      category: 'CONFERENCE',
      startsAt: new Date('2027-08-10T09:00:00Z'),
      priceCents: 29999,
      totalSeats: 300,
      seatsAvailable: 300
    },
    {
      code: 'CONF002',
      name: 'AI Summit',
      venue: 'Tech Hub',
      category: 'CONFERENCE',
      startsAt: new Date('2027-09-05T10:00:00Z'),
      priceCents: 19999,
      totalSeats: 200,
      seatsAvailable: 200
    },
    {
      code: 'SPT001',
      name: 'Football Championship',
      venue: 'National Stadium',
      category: 'SPORTS',
      startsAt: new Date('2027-10-12T15:00:00Z'),
      priceCents: 14999,
      totalSeats: 1000,
      seatsAvailable: 1000
    },
    {
      code: 'SPT002',
      name: 'Basketball Finals',
      venue: 'Indoor Arena',
      category: 'SPORTS',
      startsAt: new Date('2027-11-03T18:00:00Z'),
      priceCents: 12999,
      totalSeats: 800,
      seatsAvailable: 800
    },
    {
      code: 'THR001',
      name: 'Hamlet',
      venue: 'Royal Theatre',
      category: 'THEATRE',
      startsAt: new Date('2027-12-01T19:00:00Z'),
      priceCents: 7999,
      totalSeats: 200,
      seatsAvailable: 200
    },
    {
      code: 'THR002',
      name: 'The Phantom of the Opera',
      venue: 'Grand Opera House',
      category: 'THEATRE',
      startsAt: new Date('2027-12-15T20:00:00Z'),
      priceCents: 15999,
      totalSeats: 500,
      seatsAvailable: 500
    },
    // Past events for testing
    {
      code: 'PAST001',
      name: 'Past Concert',
      venue: 'Old Venue',
      category: 'CONCERT',
      startsAt: new Date('2024-01-15T20:00:00Z'),
      priceCents: 5000,
      totalSeats: 100,
      seatsAvailable: 0
    },
    {
      code: 'PAST002',
      name: 'Past Conference',
      venue: 'Old Center',
      category: 'CONFERENCE',
      startsAt: new Date('2024-06-10T09:00:00Z'),
      priceCents: 10000,
      totalSeats: 50,
      seatsAvailable: 10
    }
  ];

  for (const eventData of events) {
    await prisma.event.upsert({
      where: { code: eventData.code },
      update: {
        name: eventData.name,
        startsAt: eventData.startsAt
      },
      create: eventData
    });
  }
  console.log('Sample events created:', events.length);

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });